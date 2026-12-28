"use client";

import { useCallback, useEffect, useImperativeHandle, useRef, useState, type PointerEvent as ReactPointerEvent, type Ref } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import { Boat, GithubLogo, Hammer, Minus, Moon, Pause, PersonSimpleWalk, Play, Plus, SpeakerHigh, SpeakerSlash, SunHorizon, X } from "@phosphor-icons/react";
import { getProject } from "@/data/projects";
import { useReducedMotion } from "@/lib/motion";
import { NO_WEBGL, SceneGuard } from "../three/SceneGuard";
import { useInView, useWebGL } from "../three/useInView";
import type { CanalEngine, Look, Mode, Place, Report } from "../three/canal/engine";
import { setAmbience, startAmbience, stopAmbience } from "../three/canal/sound";
import { Stick } from "./Stick";

const CanalScene = dynamic(() => import("../three/canal/CanalScene"), { ssr: false });

const REPO = getProject("golden-hour-canal-town")?.repo;
/** The hour of the Blender file on the evening dial. Kept here so the page does not load the engine for a number. */
const GOLDEN = 0.32;

/** The ten cameras of the Blender file. Each has its render in /work/canal. */
type Still = Exclude<Place, "town">;
const VIEWS: { id: Still; label: string; alt: string }[] = [
  { id: "hero", label: "Overview", alt: "The square, the fountain and the canal seen over the roofs" },
  { id: "plaza", label: "Fountain", alt: "Children and pigeons in front of the fountain" },
  { id: "bakery", label: "Bakery", alt: "The lit window of the bakery" },
  { id: "canal", label: "Bridge", alt: "The canal at the waterline, with a boat under the bridge" },
  { id: "cafe", label: "Cafe", alt: "The cafe terrace under string lights" },
  { id: "market", label: "Market", alt: "Fruit stalls with striped awnings" },
  { id: "steps", label: "Steps", alt: "Light rippling over the canal steps" },
  { id: "roofs", label: "Rooftops", alt: "Clay roofs and chimneys above the square" },
  { id: "quay", label: "Quay", alt: "Cafes along the quay and a cyclist" },
  { id: "sun", label: "Sunward", alt: "The town against the low sun" },
];
const LOOKS: { id: Look; label: string }[] = [
  { id: "colour", label: "Colour" },
  { id: "clay", label: "Clay" },
  { id: "dots", label: "Halftone" },
  { id: "type", label: "ASCII" },
  { id: "pixels", label: "Pixels" },
];

/** What rises when, in seconds of the building film. The numbers come from the log of the build script. */
const FILM: [number, string][] = [
  [0, "An empty file"],
  [1.4, "The canal and its two bridges"],
  [3, "The square and the fountain"],
  [4.2, "90 background houses"],
  [6, "Roof tiles"],
  [7, "Windows and shutters"],
  [8, "868 town trees"],
  [9.4, "Lamps and string lights"],
  [10.4, "117 people"],
  [12, "87,414 instances in all"],
];

const TRICKS: { title: string; text: string; image: string; alt: string; place: Still; hour?: number; wide: string }[] = [
  { title: "Interior mapping", text: "Each lit shop is one flat pane. The shader traces your view into a room that was never modelled.", image: "t-rooms", alt: "Shelves of bread behind the bakery window", place: "bakery", wide: "md:col-span-4" },
  { title: "Caustics", text: "Two webs of light slide over the shallow steps.", image: "t-caustics", alt: "A net of light on the steps under water", place: "steps", wide: "md:col-span-2" },
  { title: "Bioluminescence", text: "Algae under the bridges glow after dark, and brighter around a passing boat.", image: "t-glow", alt: "Blue light in the water under the bridge at night", place: "canal", hour: 1, wide: "md:col-span-2" },
  { title: "Flow map", text: "The canal stores which way its water runs. Ripples follow it past the moored boats and the bridge piers.", image: "t-flow", alt: "Ripples and lamp reflections on the canal", place: "quay", wide: "md:col-span-4" },
  { title: "Tile colour variation", text: "Every roof tile picks its own tint of clay, so the roofs never look stamped.", image: "t-tiles", alt: "Clay roof tiles in many tones", place: "roofs", wide: "md:col-span-3" },
  { title: "Atmospheric haze", text: "Thin air over the town catches the low sun and washes the far hills in gold.", image: "t-haze", alt: "Hills fading into golden haze", place: "sun", wide: "md:col-span-3" },
];

const START: Report = { night: 0, fountain: 0.3, canal: 0.3, mode: "view" };
const hourName = (t: number) => (t < 0.16 ? "Afternoon" : t < 0.48 ? "Golden hour" : t < 0.84 ? "Dusk" : "Night");
const round = "grid size-11 shrink-0 place-items-center rounded-full border border-line bg-raised transition-colors hover:border-fg/60 active:scale-[0.96]";
const primary = "flex items-center gap-2 whitespace-nowrap rounded-full bg-gold px-5 py-2.5 text-sm font-medium text-bg transition-opacity active:scale-[0.98] disabled:opacity-50";
const second = "flex items-center gap-2 whitespace-nowrap rounded-full border border-fg/40 bg-bg/85 px-5 py-2.5 text-sm font-medium transition-colors hover:border-fg active:scale-[0.98] disabled:opacity-50";

type Turn = (t: number) => void;
/** The path of the sun over the town. The handle is the sun, later the moon. */
function EveningDial({ ref, name, onHour }: { ref: Ref<Turn>; name: string; onHour: (t: number) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  // The page moves the handle directly, so a passing evening does not render React every frame.
  useImperativeHandle<Turn, Turn>(
    ref,
    () => (t) => {
      box.current?.style.setProperty("--angle", `${(Math.asin(Math.min(1, Math.max(-1, t * 2 - 1))) * 180) / Math.PI}deg`);
      if (input.current) input.current.value = String(Math.round(t * 100));
    },
    [],
  );
  const Glyph = name === "Night" ? Moon : SunHorizon;
  return (
    <div ref={box} className="relative h-[92px] w-44 shrink-0 rounded-t-full has-focus-visible:outline-2 has-focus-visible:outline-offset-4 has-focus-visible:outline-gold">
      <div aria-hidden className="absolute inset-x-3 bottom-0 top-4 rounded-t-full border-2 border-b-0 border-fg/35" />
      <div aria-hidden className="absolute bottom-0 left-1/2 h-[76px] w-0 origin-bottom [transform:rotate(var(--angle,-21deg))]">
        <span className="absolute -left-4 -top-4 grid size-8 place-items-center rounded-full bg-gold text-bg [transform:rotate(calc(-1*var(--angle,-21deg)))]">
          <Glyph size={18} weight="fill" />
        </span>
      </div>
      <p aria-hidden className="absolute inset-x-0 bottom-1 text-center text-sm">
        {name}
      </p>
      <input
        ref={input}
        type="range"
        min={0}
        max={100}
        defaultValue={GOLDEN * 100}
        aria-label="Time of day"
        aria-valuetext={name}
        onInput={(e) => onHour(Number(e.currentTarget.value) / 100)}
        className="absolute inset-0 size-full cursor-pointer touch-pan-y opacity-0"
      />
    </div>
  );
}

/**
 * The Golden Hour Canal Town, brought over from Blender. The page is the stage with its controls; the
 * engine behind the canvas does all drawing and reads nothing from React per frame.
 */
export function CanalTown() {
  const stage = useRef<HTMLDivElement>(null);
  const hold = useRef<{ x: number; y: number; far: number } | null>(null);
  const fingers = useRef(new Map<number, { x: number; y: number }>());
  const wipe = useRef<HTMLDivElement>(null);
  const progress = useRef<HTMLSpanElement>(null);
  const caption = useRef<HTMLParagraphElement>(null);
  const heard = useRef<Report>(START);
  const now = useRef(GOLDEN);
  const dial = useRef<Turn>(null);
  const dialAboard = useRef<Turn>(null);
  const [engine, setEngine] = useState<CanalEngine | null>(null);
  const [spot, setSpot] = useState<Place>("town");
  const [look, setLook] = useState<Look>("colour");
  const [hour, setHourName] = useState("Golden hour");
  const [mode, setMode] = useState<Mode>("view");
  const [filming, setFilming] = useState(false);
  const [passing, setPassing] = useState(false);
  const [comparing, setComparing] = useState(false);
  const [sound, setSound] = useState(false);
  const inView = useInView(stage, "0px");
  const gl = useWebGL();
  const reduce = useReducedMotion();
  const inside = mode !== "view";
  const titled = spot === "town";

  const onReady = useCallback(
    (e: CanalEngine | null) => {
      setEngine(e);
      // Handy in the console, and what scripts/scene-stills.mjs waits for.
      (window as unknown as { canal?: CanalEngine | null }).canal = e;
      if (!e) return;
      setSpot("town");
      setLook("colour");
      setComparing(false);
      // /canal-town#night opens after dark.
      const t = window.location.hash === "#night" ? 1 : GOLDEN;
      now.current = t;
      e.setHour(t);
      dial.current?.(t);
      setHourName(hourName(t));
      e.build();
      setFilming(!reduce);
    },
    [reduce],
  );
  const onMode = useCallback((m: Mode) => {
    setMode(m);
    if (m === "view") setSpot("town");
  }, []);
  const onLoad = useCallback((v: number) => {
    if (progress.current) progress.current.textContent = `${Math.round(v * 100)}%`;
  }, []);
  const onReport = useCallback((r: Report) => {
    heard.current = r;
    setAmbience(r);
  }, []);
  useEffect(() => {
    if (!sound || !inView) return;
    startAmbience(heard.current);
    return stopAmbience;
  }, [sound, inView]);

  // Says what is being built while the town rises.
  useEffect(() => {
    if (!filming || !engine) return;
    const tell = () => {
      const t = engine.building;
      if (t === null) return setFilming(false);
      const line = FILM.findLast(([from]) => t >= from)![1];
      if (caption.current && caption.current.textContent !== line) caption.current.textContent = line;
    };
    tell();
    const timer = window.setInterval(tell, 120);
    return () => window.clearInterval(timer);
  }, [filming, engine]);

  // Keep the town clear of what lies over the stage.
  useEffect(() => {
    if (!engine) return;
    const fit = () => {
      const wide = window.innerWidth >= 1024;
      const short = !wide && window.matchMedia("(orientation: landscape) and (max-height: 540px)").matches;
      engine.setPadding(short ? Math.min(280, window.innerWidth * 0.32) : 0, 0, wide ? 72 : 0, wide ? 190 : 0);
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [engine]);

  // Walking and rowing take the whole window, the keyboard and the scroll.
  useEffect(() => {
    if (!inside || !engine) return;
    const back = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const down = (e: KeyboardEvent) => {
      if (e.key === "Escape") return engine.leave();
      if (e.target instanceof HTMLInputElement || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target instanceof HTMLButtonElement && e.code === "Space") return;
      if (e.code.startsWith("Arrow") || e.code === "Space") e.preventDefault();
      engine.key(e.code, true);
    };
    const up = (e: KeyboardEvent) => engine.key(e.code, false);
    const root = document.documentElement;
    root.style.overflow = "hidden";
    dialAboard.current?.(now.current);
    stage.current?.focus({ preventScroll: true });
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      root.style.overflow = "";
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      back?.focus({ preventScroll: true });
    };
  }, [inside, engine]);

  const applyHour = useCallback(
    (t: number) => {
      now.current = t;
      engine?.setHour(t);
      dial.current?.(t);
      dialAboard.current?.(t);
      setHourName(hourName(t));
    },
    [engine],
  );
  const setHour = (t: number) => {
    setPassing(false);
    applyHour(t);
  };

  // Half a minute from wherever the sun stands to a night with a moon.
  useEffect(() => {
    if (!passing || !engine || !inView) return;
    let last = performance.now();
    let frame = 0;
    const step = (at: number) => {
      const t = Math.min(1, now.current + Math.min(at - last, 100) / 30000);
      last = at;
      applyHour(t);
      if (t < 1) frame = requestAnimationFrame(step);
      else setPassing(false);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [passing, engine, inView, applyHour]);
  const letPass = () => {
    if (!passing && now.current > 0.97) applyHour(0);
    setComparing(false);
    setPassing(!passing);
  };

  const pickLook = (l: Look) => {
    setLook(l);
    engine?.setLook(l);
    setComparing(false);
  };
  const go = (p: Place) => {
    setComparing(false);
    setSpot(p);
    engine?.go(p);
  };
  const compare = () => {
    pickLook("colour");
    setHour(GOLDEN);
    engine?.go(spot);
    setComparing(true);
  };
  const enter = (how: "walk" | "sail") => {
    setComparing(false);
    engine?.[how]();
  };
  const rebuild = () => {
    go("town");
    engine?.build();
    setFilming(!reduce);
  };
  const toStage = () => document.getElementById("top")?.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
  const show = (t: (typeof TRICKS)[number]) => {
    pickLook("colour");
    setHour(t.hour ?? GOLDEN);
    go(t.place);
    toStage();
  };

  /* Drag to turn, pinch or buttons to zoom, double click to step down there. */
  const gap = () => {
    const [a, b] = [...fingers.current.values()];
    return b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  };
  const onDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!engine || comparing) return;
    fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    hold.current = { x: e.clientX, y: e.clientY, far: gap() };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!hold.current || !engine || !fingers.current.has(e.pointerId)) return;
    fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (fingers.current.size > 1) {
      const far = gap();
      if (hold.current.far && far) engine.zoom(hold.current.far / far);
      hold.current = { x: e.clientX, y: e.clientY, far };
      return;
    }
    engine.turn(e.clientX - hold.current.x, e.clientY - hold.current.y);
    hold.current = { x: e.clientX, y: e.clientY, far: 0 };
  };
  const onUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    fingers.current.delete(e.pointerId);
    if (!fingers.current.size) hold.current = null;
  };

  const soundButton = (
    <button type="button" aria-label="Town sound" aria-pressed={sound} onClick={() => setSound(!sound)} className={round}>
      {sound ? <SpeakerHigh size={18} /> : <SpeakerSlash size={18} />}
    </button>
  );
  const passButton = !reduce && (
    <button type="button" aria-label={passing ? "Stop the evening" : "Let the evening pass"} onClick={letPass} className={round}>
      {passing ? <Pause size={18} weight="fill" /> : <Play size={18} weight="fill" />}
    </button>
  );
  const view = VIEWS.find((v) => v.id === spot);

  return (
    <main data-theme="canal" className="pb-24">
      <div id="top" className="relative lg:h-[100dvh] lg:min-h-[680px]">
        <div aria-hidden className="canal-top pointer-events-none absolute inset-x-0 top-0 z-[2] hidden h-28 lg:block short:block" />
        <div aria-hidden className="canal-foot pointer-events-none absolute inset-x-0 bottom-0 z-[2] hidden h-[290px] lg:block" />
        <div aria-hidden className={`canal-corner pointer-events-none absolute inset-0 z-[2] hidden transition-opacity duration-700 lg:block ${titled ? "" : "opacity-0"}`} />
        <div aria-hidden className={`canal-side pointer-events-none absolute inset-0 z-[2] hidden h-[100dvh] transition-opacity duration-700 short:block ${titled ? "" : "opacity-0"}`} />

        <header className="pointer-events-none relative z-10 px-5 pt-24 md:px-10 lg:absolute lg:bottom-[178px] lg:left-[max(0px,calc(50%-700px))] lg:max-w-[600px] lg:pt-0 short:absolute short:left-0 short:top-0 short:max-w-[360px] short:pt-[4.5rem]">
          <div className={`transition-opacity duration-700 ${titled ? "" : "lg:opacity-0 short:opacity-0"}`}>
            <h1 className="font-display text-[clamp(2.5rem,4.4vw,4.2rem)] leading-[0.95] short:text-[2rem]">
              Golden Hour <span className="block">Canal Town</span>
            </h1>
            <p className="mt-4 max-w-[40ch] text-lg leading-snug short:mt-2 short:text-base">My Blender town, live in your browser. Row through it, walk its streets, and stay until dark.</p>
          </div>
          {gl !== false && (
            <div className="pointer-events-auto mt-6 flex flex-wrap gap-3 short:mt-4">
              <button type="button" disabled={!engine} onClick={() => enter("sail")} className={primary}>
                <Boat size={18} aria-hidden /> Take the boat
              </button>
              <button type="button" disabled={!engine} onClick={() => enter("walk")} className={second}>
                <PersonSimpleWalk size={18} aria-hidden /> Walk in
              </button>
            </div>
          )}
        </header>

        <div className="relative mt-6 h-[54dvh] lg:absolute lg:inset-0 lg:mt-0 lg:h-auto short:mt-0 short:h-[100dvh]">
          <div
            ref={stage}
            data-no-halo
            data-lenis-prevent={inside || undefined}
            tabIndex={-1}
            role={inside ? "application" : undefined}
            aria-label={
              mode === "walk"
                ? "Walking through the town. Move with W A S D, look with the arrow keys or by dragging, Escape to leave."
                : mode === "boat"
                  ? "Rowing along the canal. Hold W to row faster, look by dragging, Escape to leave."
                  : undefined
            }
            className={`select-none bg-bg outline-none ${inside ? "fixed inset-0 z-[60]" : "absolute inset-0 overflow-hidden"}`}
          >
            <div
              onPointerDown={onDown}
              onPointerMove={onMove}
              onPointerUp={onUp}
              onPointerCancel={onUp}
              onDoubleClick={(e) => {
                if (inside || comparing) return;
                const r = e.currentTarget.getBoundingClientRect();
                const at = engine?.pick((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
                if (at) engine?.walk(at);
              }}
              className={`absolute inset-0 cursor-grab active:cursor-grabbing ${inside ? "touch-none" : "touch-pan-y"}`}
            >
              {gl && (
                <SceneGuard>
                  <CanalScene active={inView || inside} reduce={reduce} onLoad={onLoad} onReady={onReady} onReport={onReport} onMode={onMode} />
                </SceneGuard>
              )}
              <Image
                src="/work/canal/hero.webp"
                alt={gl === false ? VIEWS[0].alt : ""}
                fill
                priority
                sizes="100vw"
                className={`pointer-events-none object-cover transition-opacity duration-700 ${gl === false ? "" : engine ? "opacity-0" : "opacity-45"}`}
              />
            </div>

            {gl && !engine && (
              <p className="pointer-events-none absolute inset-x-0 top-1/3 text-center" role="status">
                Carrying the town over <span ref={progress} className="font-mono" />
              </p>
            )}
            {filming && !inside && (
              <p ref={caption} aria-hidden className="pointer-events-none absolute inset-x-5 top-5 z-[3] font-display text-2xl leading-tight lg:left-auto lg:right-[max(2.5rem,calc(50%-660px))] lg:top-24 lg:text-right lg:text-4xl short:left-auto short:top-16 short:text-right" />
            )}

            {comparing && view && (
              <div ref={wipe} className="village-wipe absolute inset-0 [--wipe:50%]">
                <Image src={`/work/canal/${view.id}.webp`} alt={`Rendered in Blender: ${view.alt}`} fill sizes="100vw" className="object-cover [clip-path:inset(0_calc(100%-var(--wipe))_0_0)]" />
                <div aria-hidden className="absolute inset-y-0 left-[var(--wipe)] w-0.5 -translate-x-1/2 bg-fg" />
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={0.1}
                  defaultValue={50}
                  aria-label="Slide between the Blender render on the left and the live town on the right"
                  onInput={(e) => wipe.current?.style.setProperty("--wipe", `${e.currentTarget.value}%`)}
                  className="village-slide absolute inset-0 size-full cursor-ew-resize touch-pan-y appearance-none bg-transparent"
                />
              </div>
            )}

            {inside && (
              <>
                {mode === "walk" && <Stick onPush={(x, y) => engine?.push(x, y)} />}
                <button type="button" onClick={() => engine?.leave()} className={`${primary} absolute left-5 top-5 min-h-11`}>
                  <X size={16} aria-hidden /> Leave
                </button>
                <p className="pointer-events-none absolute right-5 top-5 max-w-[60vw] rounded-2xl bg-bg/85 px-4 py-2.5 text-sm">
                  {mode === "boat" ? (
                    <>
                      <span className="pointer-coarse:hidden">Drag to look around, hold W to row faster</span>
                      <span className="pointer-fine:hidden">Drag to look around</span>
                    </>
                  ) : (
                    <>
                      <span className="pointer-coarse:hidden">W A S D to walk, drag to look, Shift to run</span>
                      <span className="pointer-fine:hidden">Left thumb walks, drag to look</span>
                    </>
                  )}
                </p>
                <div className="absolute bottom-5 right-5 flex items-end gap-3 rounded-3xl bg-bg/85 p-3 pt-1 short:origin-bottom-right short:scale-90">
                  <EveningDial ref={dialAboard} name={hour} onHour={setHour} />
                  <div className="grid gap-2 max-sm:grid-cols-1 sm:flex">
                    {passButton}
                    {soundButton}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {gl && !inside && (
          <div inert={!engine} className={`relative z-10 mx-auto mt-5 max-w-[1400px] px-5 transition-opacity duration-500 md:px-10 lg:absolute lg:inset-x-0 lg:bottom-5 lg:mt-0 lg:pointer-events-none ${engine ? "" : "opacity-60"}`}>
            <div className="pointer-events-auto flex flex-wrap items-end gap-x-5 gap-y-4 lg:ml-auto lg:w-max lg:justify-end lg:rounded-3xl lg:bg-bg/80 lg:p-4 lg:pt-2">
              <EveningDial ref={dial} name={hour} onHour={setHour} />
              <div className="grid grid-cols-2 gap-2 sm:flex">
                {passButton}
                {soundButton}
                <button type="button" aria-label="Zoom out" onClick={() => engine?.zoom(1.25)} className={round}>
                  <Minus size={18} />
                </button>
                <button type="button" aria-label="Zoom in" onClick={() => engine?.zoom(0.8)} className={round}>
                  <Plus size={18} />
                </button>
              </div>
              <div role="group" aria-label="Look" className="flex w-max max-w-full overflow-x-auto rounded-full border border-line p-1 [scrollbar-width:none] lg:hidden xl:flex">
                {LOOKS.map((l) => (
                  <button key={l.id} type="button" aria-pressed={look === l.id} onClick={() => pickLook(l.id)} className={`whitespace-nowrap rounded-full px-3 py-1.5 text-sm transition-colors ${look === l.id ? "bg-fg text-bg" : "text-muted hover:text-fg"}`}>
                    {l.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="pointer-events-auto mt-4 flex items-end gap-3 lg:mt-3">
              <button type="button" aria-pressed={titled} onClick={() => go("town")} className={`min-h-11 shrink-0 rounded-full border px-4 text-sm transition-colors ${titled ? "border-fg bg-fg text-bg" : "border-line bg-bg/85 hover:border-fg/60"}`}>
                Whole town
              </button>
              <div role="group" aria-label="Fly to a camera of the Blender file" className="-mr-5 flex min-w-0 flex-1 snap-x gap-2 overflow-x-auto p-1 pr-5 [scrollbar-width:none] md:-mr-10 lg:mr-0 lg:grid lg:grid-cols-10 lg:overflow-visible lg:p-0">
                {VIEWS.map((v) => (
                  <button key={v.id} type="button" aria-pressed={spot === v.id} onClick={() => go(v.id)} className="group w-28 shrink-0 snap-start text-left lg:w-auto">
                    <Image
                      src={`/work/canal/${v.id}-s.webp`}
                      alt=""
                      width={320}
                      height={180}
                      className={`aspect-video w-full rounded-lg object-cover outline-2 transition-[opacity,outline-color] ${spot === v.id ? "outline-gold" : "opacity-80 outline-transparent group-hover:opacity-100"}`}
                    />
                    <span className={`mt-1.5 block text-xs ${spot === v.id ? "text-gold" : ""}`}>{v.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
        {gl && engine && !inside && view && (
          <button type="button" onClick={comparing ? () => setComparing(false) : compare} className={`${second} relative z-10 mx-5 mt-5 md:mx-10 lg:absolute lg:left-[max(0px,calc(50%-700px))] lg:top-24 lg:mt-0`}>
            {comparing ? "Close comparison" : "Compare with the render"}
          </button>
        )}
        {gl === false && <p className="relative z-10 mt-4 px-5 text-sm text-muted md:px-10 lg:absolute lg:bottom-6">{NO_WEBGL}</p>}
      </div>

      <section className="mx-auto mt-24 max-w-[1400px] px-5 md:px-10">
        <h2 className="max-w-[18ch] font-display text-[clamp(2.2rem,5vw,4rem)] leading-[1]">A town in about a minute</h2>
        <p className="mt-6 max-w-[58ch] text-lg leading-relaxed text-muted">
          Python scripts start from an empty Blender file and raise a canal district in late afternoon light: a square with a tiered fountain, two arched bridges, cafes, a bakery and market stalls, open to green hills.
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          {gl && !reduce && (
            <button
              type="button"
              disabled={!engine}
              onClick={() => {
                rebuild();
                toStage();
              }}
              className={primary}
            >
              <Hammer size={18} aria-hidden /> Watch it build
            </button>
          )}
          {REPO && (
            <a href={REPO} target="_blank" rel="noreferrer" className={second}>
              <GithubLogo size={18} aria-hidden /> Scripts and renders
            </a>
          )}
        </div>
        <dl className="mt-14 grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-4">
          {[
            ["90", "houses behind the square"],
            ["868", "trees in the streets and gardens"],
            ["117", "people out for the evening"],
            ["87,414", "placed copies in the scene"],
          ].map(([n, what]) => (
            <div key={what} className="flex flex-col-reverse">
              <dt className="mt-2 max-w-[18ch] text-muted">{what}</dt>
              <dd className="font-display text-[clamp(2.4rem,5vw,4.4rem)] leading-none text-gold">{n}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="mx-auto mt-28 max-w-[1400px] px-5 md:px-10">
        <h2 className="font-display text-[clamp(2.2rem,5vw,4rem)] leading-[1]">Look closer</h2>
        <p className="mt-6 max-w-[58ch] text-lg leading-relaxed text-muted">The Blender file uses 22 rendering techniques. Pick one of these six and the camera takes you to it.</p>
        <ul className="mt-10 grid gap-4 md:grid-cols-6">
          {TRICKS.map((t) => (
            <li key={t.title} className={t.wide}>
              <button type="button" disabled={!engine} onClick={() => show(t)} className="group flex h-full w-full flex-col overflow-hidden rounded-2xl border border-line bg-raised text-left transition-colors enabled:hover:border-fg/60">
                <span className="relative block h-56 w-full overflow-hidden md:h-72">
                  <Image src={`/work/canal/${t.image}.webp`} alt={t.alt} fill sizes="(max-width: 768px) 92vw, 880px" className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-enabled:group-hover:scale-[1.04] motion-reduce:transition-none" />
                </span>
                <span className="block p-5 md:p-6">
                  <span className="block text-xl font-medium group-enabled:group-hover:text-gold">{t.title}</span>
                  <span className="mt-2 block max-w-[52ch] leading-relaxed text-muted">{t.text}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="mx-auto mt-28 max-w-[1400px] px-5 md:px-10">
        <figure>
          <Image src="/stills/canal-night.webp" alt="The square at night: lit windows, string lights and glowing water under the bridge" width={2160} height={1350} sizes="(max-width: 1400px) 92vw, 1320px" className="aspect-[4/3] w-full rounded-2xl object-cover md:aspect-[2/1]" />
          <figcaption className="mt-3 text-sm text-muted">Night, drawn live by this page.</figcaption>
        </figure>
        <h2 className="mt-12 max-w-[20ch] font-display text-[clamp(2.2rem,5vw,4rem)] leading-[1]">The Blender scene is a still</h2>
        <p className="mt-6 max-w-[62ch] text-lg leading-relaxed text-muted">
          For the web I packed it into 1.9 MB, rewrote its materials as shaders and made it move. The running water, the boat ride, the pigeons that take off when you come close and everything after sunset exist only here.
        </p>
      </section>
    </main>
  );
}
