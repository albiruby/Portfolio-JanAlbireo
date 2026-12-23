"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Camera, DownloadSimple, Stop, UploadSimple } from "@phosphor-icons/react";
import { PROJECTS } from "@/data/projects";
import { dropPlate, framePlate, hexToRgb, loadPlate, loopInView, print, type Plate, type PrintMode, type PrintOptions } from "@/lib/print";
import { useWebGL } from "../three/useInView";

const MODES: { id: PrintMode; label: string }[] = [
  { id: "dots", label: "Halftone" },
  { id: "bitmap", label: "Bayer" },
  { id: "bars", label: "Bars" },
  { id: "lines", label: "Lines" },
  { id: "shapes", label: "Shapes" },
  { id: "ascii", label: "ASCII" },
];

const INKS = [
  { name: "Signal", ink: "#ff5fa8", paper: "#0c0c0e", accent: "#f2f0f4" },
  { name: "Night", ink: "#e9b44c", paper: "#07080b", accent: "#5b8cff" },
  { name: "Blueprint", ink: "#e8eef9", paper: "#0b2350", accent: "#e9b44c" },
  { name: "Riso", ink: "#e8e6e0", paper: "#2f55b5", accent: "#e9a400" },
  { name: "Phosphor", ink: "#ffcf73", paper: "#050706", accent: "#7fb3ff" },
];

const START = { mode: "dots" as PrintMode, cell: 8, brightness: 0, contrast: 1.2, colour: 0, invert: false, warm: false };
const LONG_SIDE = 1600;
/** The camera prints about thirty times a second, so it works on a smaller sheet. */
const LIVE_SIDE = 960;

const options = (s: typeof START, inks: (typeof INKS)[number], scale = 1): PrintOptions => ({
  mode: s.mode,
  cell: Math.max(2, Math.round(s.cell * scale)),
  brightness: s.brightness,
  contrast: s.contrast,
  hue: s.colour,
  invert: s.invert,
  warm: s.warm ? 1 : 0,
  ink: hexToRgb(inks.ink),
  paper: hexToRgb(inks.paper),
  accent: hexToRgb(inks.accent),
});

function cameraError(e: unknown) {
  const name = e instanceof Error ? e.name : "";
  if (name === "NotAllowedError") return "The camera is blocked for this site. You can allow it in the address bar, or use a picture.";
  if (name === "NotFoundError") return "No camera was found on this device.";
  return "The camera did not start. Another app may be using it.";
}

function Slider({ label, value, min, max, step, onChange }: { label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="flex justify-between text-sm">
        {label} <span className="font-mono text-xs tabular-nums text-muted">{value}</span>
      </label>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-2 w-full accent-[var(--gold)]"
      />
    </div>
  );
}

/** Print any project, your own picture or the live camera, and save the result. Everything happens in the browser. */
export function DitherLab() {
  if (useWebGL() === false)
    return (
      <p className="max-w-[52ch] rounded-md border border-line bg-raised p-5 text-muted">
        This tool needs WebGL2, which is not available in this browser right now. The other tools on this page work without it.
      </p>
    );
  return <Printer />;
}

function Printer() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [source, setSource] = useState(PROJECTS.find((p) => p.slug === "paradise-after-dark")!.cover);
  const [own, setOwn] = useState<{ url: string; name: string } | null>(null);
  const [plate, setPlate] = useState<Plate | null>(null);
  const [error, setError] = useState("");
  const [s, setS] = useState(START);
  const [inks, setInks] = useState(INKS[0]);
  const set = (patch: Partial<typeof START>) => setS((old) => ({ ...old, ...patch }));
  const [camera, setCamera] = useState<"off" | "asking" | "on">("off");
  const [cameraNote, setCameraNote] = useState("");
  const stream = useRef<MediaStream | null>(null);
  const request = useRef(0);
  const look = useRef({ s, inks });
  const live = camera === "on";
  const fileId = useId();
  const sourceId = useId();

  useEffect(() => {
    let alive = true;
    loadPlate(source).then(
      (p) => {
        if (!alive) return;
        setPlate(p);
        setError("");
      },
      () => alive && setError("This image could not be opened. Try a JPG, PNG or WebP file."),
    );
    return () => {
      alive = false;
    };
  }, [source]);

  // Free the visitor's picture once it is replaced.
  useEffect(() => () => void (own && URL.revokeObjectURL(own.url)), [own]);

  useEffect(() => {
    const c = canvas.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx || !plate || live) return;
    const k = LONG_SIDE / Math.max(plate.w, plate.h);
    c.width = Math.round(plate.w * k);
    c.height = Math.round(plate.h * k);
    print(ctx, plate, options(s, inks));
  }, [plate, s, inks, live]);

  useEffect(() => {
    look.current = { s, inks };
  }, [s, inks]);

  const stopCamera = useCallback(() => {
    request.current++;
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    setCamera("off");
  }, []);
  // Leaving the page always turns the camera off.
  useEffect(() => stopCamera, [stopCamera]);

  const startCamera = async () => {
    const turn = ++request.current;
    setCameraNote("");
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraNote("This browser does not offer a camera here.");
      return;
    }
    setCamera("asking");
    try {
      const got = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: "user", frameRate: { ideal: 30 } },
      });
      // Stopped, or the page was left, while the browser was still asking.
      if (turn !== request.current) {
        got.getTracks().forEach((t) => t.stop());
        return;
      }
      got.getVideoTracks()[0].addEventListener("ended", stopCamera);
      stream.current = got;
      setCamera("on");
    } catch (e) {
      if (turn !== request.current) return;
      setCamera("off");
      setCameraNote(cameraError(e));
    }
  };

  useEffect(() => {
    const c = canvas.current;
    const ctx = c?.getContext("2d");
    const frame = document.createElement("canvas");
    const pen = frame.getContext("2d");
    if (!live || !stream.current || !c || !ctx || !pen) return;
    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.srcObject = stream.current;
    video.play().catch(() => {});
    let last: Plate | null = null;
    const stop = loopInView(
      c,
      () => {
        const { videoWidth: w, videoHeight: h } = video;
        if (video.readyState < 2 || !w) return;
        const fit = Math.min(1, 640 / Math.max(w, h));
        const fw = Math.round(w * fit);
        const fh = Math.round(h * fit);
        if (frame.width !== fw || frame.height !== fh) {
          frame.width = fw;
          frame.height = fh;
          const k = LIVE_SIDE / Math.max(fw, fh);
          c.width = Math.round(fw * k);
          c.height = Math.round(fh * k);
        }
        // Mirrored, the way people expect to see themselves.
        pen.setTransform(-1, 0, 0, 1, fw, 0);
        pen.drawImage(video, 0, 0, fw, fh);
        last = framePlate(frame, last);
        if (last) print(ctx, last, options(look.current.s, look.current.inks, LIVE_SIDE / LONG_SIDE));
      },
      30,
    );
    return () => {
      stop();
      video.srcObject = null;
      dropPlate(last);
    };
  }, [live]);

  const save = () =>
    canvas.current?.toBlob((blob) => {
      if (!blob) return;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `albireo-${s.mode}.png`;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }, "image/png");

  const colour = (key: "ink" | "paper" | "accent", label: string) => (
    <label className="flex items-center gap-2 text-sm">
      <input
        type="color"
        value={inks[key]}
        onChange={(e) => setInks({ ...inks, name: "", [key]: e.target.value })}
        className="size-9 cursor-pointer rounded border border-line bg-transparent p-0.5"
      />
      {label}
    </label>
  );

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div className="grid min-h-[280px] place-items-center self-start rounded-md border border-line bg-raised p-3 md:p-5 lg:sticky lg:top-24">
        {error && !live ? (
          <p role="alert" className="max-w-[36ch] text-center">
            {error}
          </p>
        ) : (
          <canvas ref={canvas} role="img" aria-label={`${live ? "Live camera" : "Image"} printed as ${s.mode}`} className="max-h-[72vh] w-auto max-w-full" />
        )}
      </div>

      <div className="space-y-7">
        <div>
          <label htmlFor={sourceId} className="text-sm">
            Picture
          </label>
          <select
            id={sourceId}
            value={source}
            onChange={(e) => {
              stopCamera();
              setSource(e.target.value);
            }}
            className="mt-2 w-full rounded-md border border-line bg-raised px-3 py-2.5 text-sm text-fg"
          >
            {own && <option value={own.url}>{own.name}</option>}
            {PROJECTS.map((p) => (
              <option key={p.slug} value={p.cover}>
                {p.title}
              </option>
            ))}
          </select>
          <label
            htmlFor={fileId}
            className="mt-2 flex cursor-pointer items-center justify-center gap-2 rounded-md border border-line px-3 py-2.5 text-sm transition-colors focus-within:border-gold hover:border-fg/40"
          >
            <UploadSimple size={16} /> Use your own
            <input
              id={fileId}
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                stopCamera();
                const url = URL.createObjectURL(f);
                setOwn({ url, name: f.name });
                setSource(url);
              }}
            />
          </label>
          <button
            type="button"
            onClick={camera === "off" ? startCamera : stopCamera}
            className={`mt-2 flex w-full items-center justify-center gap-2 rounded-md border px-3 py-2.5 text-sm transition-colors active:scale-[0.98] ${
              live ? "border-gold bg-gold text-bg" : "border-line hover:border-fg/40"
            }`}
          >
            {camera === "off" ? <Camera size={16} /> : <Stop size={16} weight="fill" />}
            {camera === "off" ? "Use your camera" : live ? "Stop camera" : "Cancel"}
          </button>
          <p role="status" className="mt-2 text-xs leading-relaxed text-muted">
            {cameraNote || (camera === "asking" ? "Waiting for your permission." : "Pictures and camera stay on this device.")}
          </p>
        </div>

        <fieldset>
          <legend className="text-sm">Style</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                aria-pressed={s.mode === m.id}
                onClick={() => set({ mode: m.id })}
                className={`rounded-md border px-3 py-2 text-sm transition-colors ${
                  s.mode === m.id ? "border-gold bg-gold text-bg" : "border-line hover:border-fg/40"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </fieldset>

        <div className="space-y-5">
          <Slider label="Cell size" value={s.cell} min={3} max={32} step={1} onChange={(cell) => set({ cell })} />
          <Slider label="Brightness" value={s.brightness} min={-0.5} max={0.5} step={0.01} onChange={(brightness) => set({ brightness })} />
          <Slider label="Contrast" value={s.contrast} min={0.4} max={3} step={0.05} onChange={(contrast) => set({ contrast })} />
          <Slider label="Photo colour" value={s.colour} min={0} max={1} step={0.05} onChange={(colour) => set({ colour })} />
        </div>

        <fieldset>
          <legend className="text-sm">Inks</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {INKS.map((k) => (
              <button
                key={k.name}
                type="button"
                aria-label={`${k.name} inks`}
                aria-pressed={inks.name === k.name}
                onClick={() => setInks(k)}
                className={`size-10 rounded-md border-2 ${inks.name === k.name ? "border-fg" : "border-line"}`}
                style={{ background: `linear-gradient(135deg, ${k.ink} 50%, ${k.paper} 50%)` }}
              />
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-3">
            {colour("ink", "Ink")}
            {colour("paper", "Paper")}
            {colour("accent", "Warm")}
          </div>
        </fieldset>

        <div className="space-y-3 text-sm">
          <label className="flex items-center gap-3">
            <input type="checkbox" checked={s.warm} onChange={(e) => set({ warm: e.target.checked })} className="size-4 accent-[var(--gold)]" />
            Print warm light in its own ink
          </label>
          <label className="flex items-center gap-3">
            <input type="checkbox" checked={s.invert} onChange={(e) => set({ invert: e.target.checked })} className="size-4 accent-[var(--gold)]" />
            Swap light and dark
          </label>
        </div>

        <button
          type="button"
          onClick={save}
          disabled={!plate && !live}
          className="flex w-full items-center justify-center gap-2 rounded-md bg-gold px-4 py-3 font-medium text-bg active:scale-[0.98] disabled:opacity-40"
        >
          <DownloadSimple size={18} /> Save PNG
        </button>
      </div>
    </div>
  );
}
