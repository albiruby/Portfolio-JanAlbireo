"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import {
  FlowerTulip,
  Hammer,
  Leaf,
  Minus,
  Moon,
  Pause,
  PersonSimpleWalk,
  Play,
  Plus,
  Snowflake,
  SpeakerHigh,
  SpeakerSlash,
  Sun,
  X,
  type Icon,
} from "@phosphor-icons/react";
import { useReducedMotion } from "@/lib/motion";
import { NO_WEBGL, SceneGuard } from "../three/SceneGuard";
import { useInView, useWebGL } from "../three/useInView";
import type { Look, Place, Report, Season, VillageEngine } from "../three/village/engine";
import { setAmbience, startAmbience, stopAmbience } from "../three/village/sound";

const VillageScene = dynamic(() => import("../three/village/VillageScene"), { ssr: false });

const RENDER = "/work/shots/four-seasons-village-1.webp";
const SEASONS: { id: Season; label: string; icon: Icon }[] = [
  { id: "spring", label: "Spring", icon: FlowerTulip },
  { id: "summer", label: "Summer", icon: Sun },
  { id: "autumn", label: "Autumn", icon: Leaf },
  { id: "winter", label: "Winter", icon: Snowflake },
];
const PLACES: { id: Place; label: string }[] = [
  { id: "village", label: "Village" },
  { id: "plaza", label: "Plaza" },
  { id: "terraces", label: "Flowers" },
  { id: "lake", label: "Lake" },
  { id: "mill", label: "Mill" },
  { id: "ice", label: "Ice" },
];
const LOOKS: { id: Look; label: string }[] = [
  { id: "colour", label: "Colour" },
  { id: "clay", label: "Clay" },
  { id: "dots", label: "Halftone" },
  { id: "type", label: "ASCII" },
  { id: "pixels", label: "Pixels" },
];

/** What the year is doing: as built, turned by hand, one season everywhere, or running. */
type Year = "built" | "turned" | "play" | Season;

/** Techniques from the Blender file that the page can point the camera at. */
const SHOWS: { title: string; text: string; place: Place; hour: number; season?: Season }[] = [
  { title: "Interior mapping", text: "No room behind a window is modelled. The shader follows your line of sight into a box and paints its walls.", place: "window", hour: 0.66 },
  { title: "Flow map", text: "Every point of the river stores which way the water runs, so the ripples pass the mill wheel in the right direction.", place: "mill", hour: 0 },
  { title: "Caustics", text: "Two nets of light drift over the lake bed and cross where the water is shallow.", place: "lake", hour: 0 },
  { title: "Bioluminescence", text: "Plankton in the shallows lights up once the sun is gone.", place: "lake", hour: 1, season: "summer" },
  { title: "Texture splatting", text: "Four painted grounds are mixed by season, with snow and dry leaves creeping into each other.", place: "plaza", hour: 0 },
  { title: "Particles", text: "Petals, fireflies, leaves or snow: the season a speck floats in decides what it is.", place: "terraces", hour: 0.35 },
];

const START: Report = { weights: [1, 0, 0, 0], night: 0, water: 0, walking: false };
const round = "grid size-10 shrink-0 place-items-center rounded-full border border-line bg-raised transition-colors hover:border-fg/60 active:scale-[0.96]";
const chip = (on: boolean) => `whitespace-nowrap rounded-full px-3 py-1.5 text-sm transition-colors ${on ? "bg-fg text-bg" : "text-muted hover:text-fg"}`;
const group = "flex w-max rounded-full border border-line p-1";

/** The year as a disc, seen from above like the village. Dragging it carries the seasons round the fountain. */
function YearDial({ onTurn, reset, small = false }: { onTurn: (turn: number) => void; reset: number; small?: boolean }) {
  const disc = useRef<HTMLDivElement>(null);
  const turn = useRef(0);
  const grip = useRef<number | null>(null);

  const show = useCallback((v: number) => {
    turn.current = v;
    const el = disc.current;
    if (!el) return;
    const deg = Math.round((((v * 180) / Math.PI) % 360 + 360) % 360);
    el.style.setProperty("--turn", `${v}rad`);
    el.setAttribute("aria-valuenow", String(deg));
    el.setAttribute("aria-valuetext", deg ? `Turned ${deg} degrees` : "As built");
  }, []);
  useEffect(() => show(0), [reset, show]);

  const angle = (e: ReactPointerEvent) => {
    const r = disc.current!.getBoundingClientRect();
    return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2);
  };
  const set = (v: number) => {
    show(v);
    onTurn(v);
  };
  return (
    <div
      ref={disc}
      role="slider"
      tabIndex={0}
      aria-label="Turn the seasons around the fountain"
      aria-valuemin={0}
      aria-valuemax={359}
      aria-valuenow={0}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        grip.current = angle(e) - turn.current;
      }}
      onPointerMove={(e) => {
        if (grip.current === null) return;
        let d = angle(e) - grip.current - turn.current;
        d -= Math.round(d / (Math.PI * 2)) * Math.PI * 2;
        set(turn.current + d);
      }}
      onPointerUp={() => (grip.current = null)}
      onPointerCancel={() => (grip.current = null)}
      onKeyDown={(e) => {
        const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
        if (!by) return;
        e.preventDefault();
        e.stopPropagation();
        set(turn.current + (by * Math.PI) / 12);
      }}
      className={`relative shrink-0 cursor-grab touch-none select-none rounded-full active:cursor-grabbing ${small ? "size-20" : "size-24"}`}
    >
      <div
        className="absolute inset-0 rounded-full border border-line"
        style={{ transform: "rotate(var(--turn, 0rad))", background: "conic-gradient(#7fab4c 0 90deg, #dd8136 0 180deg, #e9f0f5 0 270deg, #f2b8c8 0)" }}
      >
        {[1, 2, 3, 0].map((s, i) => {
          const Glyph = SEASONS[s].icon;
          const a = ((i + 0.5) * Math.PI) / 2;
          return (
            <Glyph
              key={s}
              size={small ? 15 : 18}
              weight="fill"
              color="#14201c"
              aria-hidden
              className="absolute"
              style={{ left: `${50 + Math.sin(a) * 31}%`, top: `${50 - Math.cos(a) * 31}%`, transform: "translate(-50%, -50%) rotate(calc(-1 * var(--turn, 0rad)))" }}
            />
          );
        })}
      </div>
      <div aria-hidden className="absolute inset-[38%] rounded-full border border-line bg-raised" />
    </div>
  );
}

/** A thumb pad for walking on a touch screen. */
function Stick({ onPush }: { onPush: (x: number, y: number) => void }) {
  const knob = useRef<HTMLDivElement>(null);
  const move = (e: ReactPointerEvent<HTMLDivElement>, end = false) => {
    const r = e.currentTarget.getBoundingClientRect();
    let x = end ? 0 : ((e.clientX - r.left) / r.width) * 2 - 1;
    let y = end ? 0 : ((e.clientY - r.top) / r.height) * 2 - 1;
    const l = Math.max(1, Math.hypot(x, y));
    x /= l;
    y /= l;
    if (knob.current) knob.current.style.transform = `translate(${x * 34}px, ${y * 34}px)`;
    onPush(x, y);
  };
  return (
    <div
      aria-hidden
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        move(e);
      }}
      onPointerMove={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && move(e)}
      onPointerUp={(e) => move(e, true)}
      onPointerCancel={(e) => move(e, true)}
      className="absolute bottom-28 left-5 grid size-28 touch-none place-items-center rounded-full border border-line bg-bg/60 pointer-fine:hidden"
    >
      <div ref={knob} className="size-12 rounded-full bg-fg" />
    </div>
  );
}

/**
 * The Four Seasons Village, brought over from Blender. The page is the stage with its controls; the
 * engine behind the canvas does all drawing and reads nothing from React per frame.
 */
export function Village() {
  const stage = useRef<HTMLDivElement>(null);
  const hold = useRef<{ x: number; y: number; far: number } | null>(null);
  const fingers = useRef(new Map<number, { x: number; y: number }>());
  const hourInput = useRef<HTMLInputElement>(null);
  const wipe = useRef<HTMLDivElement>(null);
  const heard = useRef<Report>(START);
  const progress = useRef<HTMLSpanElement>(null);
  const title = useRef<HTMLDivElement>(null);
  const [engine, setEngine] = useState<VillageEngine | null>(null);
  const [year, setYear] = useState<Year>("built");
  const [spot, setSpot] = useState<Place | null>("village");
  const [look, setLook] = useState<Look>("colour");
  const [night, setNight] = useState(false);
  const [walking, setWalking] = useState(false);
  const [comparing, setComparing] = useState(false);
  const [sound, setSound] = useState(false);
  const [resets, setResets] = useState(0);
  // The title belongs to the view of the whole village. Closer by, or in the visitor's own hands, it makes room.
  const titled = spot === "village" && !walking;
  const inView = useInView(stage, "0px");
  const gl = useWebGL();
  const reduce = useReducedMotion();

  const onReady = useCallback((e: VillageEngine | null) => {
    setEngine(e);
    // Handy in the console, and what scripts/scene-stills.mjs waits for.
    (window as unknown as { village?: VillageEngine | null }).village = e;
    if (!e) return;
    // A new village starts from the beginning, so the controls do too. /village#winter opens in winter.
    const season = SEASONS.find((s) => `#${s.id}` === window.location.hash)?.id;
    setYear(season ?? "built");
    setSpot("village");
    setLook("colour");
    setNight(false);
    setComparing(false);
    setResets((n) => n + 1);
    if (hourInput.current) hourInput.current.value = "0";
    e.build();
    if (season) e.season(season);
  }, []);
  const onWalk = useCallback((w: boolean) => {
    setWalking(w);
    setSpot(null);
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

  // Keep the village clear of the title and the controls that lie over the stage on wide screens.
  useEffect(() => {
    if (!engine) return;
    const fit = () => {
      const wide = window.innerWidth >= 1024;
      engine.setPadding(wide && titled ? Math.min(400, window.innerWidth * 0.27) : 0, wide && titled ? 24 : 0, wide ? 84 : 12, wide ? 172 : 12);
      title.current?.parentElement?.style.setProperty("--lift", `${-title.current.offsetHeight}px`);
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [engine, titled]);

  // Walking takes the whole window, the keyboard and the scroll.
  useEffect(() => {
    if (!walking || !engine) return;
    const back = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const down = (e: KeyboardEvent) => {
      if (e.key === "Escape") return engine.leave();
      if (e.target instanceof HTMLInputElement || (e.target as HTMLElement).role === "slider") return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.code.startsWith("Arrow") || e.code === "Space") e.preventDefault();
      engine.key(e.code, true);
    };
    const up = (e: KeyboardEvent) => engine.key(e.code, false);
    const root = document.documentElement;
    root.style.overflow = "hidden";
    stage.current?.focus({ preventScroll: true });
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      root.style.overflow = "";
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      back?.focus({ preventScroll: true });
    };
  }, [walking, engine]);

  const setHour = (v: number) => {
    engine?.setHour(v);
    setNight(v > 0.52);
    if (hourInput.current) hourInput.current.value = String(Math.round(v * 100));
  };
  const pickYear = (y: Year) => {
    setYear(y);
    if (y === "built") {
      setResets((n) => n + 1);
      engine?.wheel(0, true);
    } else if (y === "play") engine?.play(true);
    else if (y !== "turned") engine?.season(y);
  };
  const pickLook = (l: Look) => {
    setLook(l);
    engine?.setLook(l);
  };
  const go = (p: Place) => {
    setComparing(false);
    setSpot(p);
    engine?.go(p);
  };
  const compare = () => {
    pickYear("built");
    pickLook("colour");
    setHour(0);
    setSpot(null);
    setComparing(true);
    engine?.go("render");
  };
  const zoom = (by: number) => {
    setSpot(null);
    engine?.zoom(by);
  };
  const slide = (v: number) => wipe.current?.style.setProperty("--wipe", `${v}%`);
  const show = (s: (typeof SHOWS)[number]) => {
    pickLook("colour");
    pickYear(s.season ?? "built");
    setHour(s.hour);
    go(s.place);
    stage.current?.parentElement?.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
  };
  const toggleSound = () => setSound(!sound);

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
    if (spot && !walking) setSpot(null);
    hold.current = { x: e.clientX, y: e.clientY, far: 0 };
  };
  const onUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    fingers.current.delete(e.pointerId);
    if (!fingers.current.size) hold.current = null;
  };

  const years = (icons: boolean) => (
    <div role="group" aria-label="Season" className={group}>
      <button type="button" aria-pressed={year === "built"} onClick={() => pickYear("built")} className={chip(year === "built")}>
        All four
      </button>
      {SEASONS.map(({ id, label, icon: Glyph }) => (
        <button key={id} type="button" aria-pressed={year === id} aria-label={label} onClick={() => pickYear(id)} className={`${chip(year === id)} flex items-center gap-1.5`}>
          <Glyph size={16} aria-hidden />
          <span className={icons ? "hidden" : "lg:hidden xl:inline"}>{label}</span>
        </button>
      ))}
      <button type="button" aria-pressed={year === "play"} aria-label="Play the year" onClick={() => pickYear(year === "play" ? "built" : "play")} className={chip(year === "play")}>
        {year === "play" ? <Pause size={16} weight="fill" aria-hidden /> : <Play size={16} weight="fill" aria-hidden />}
      </button>
    </div>
  );
  const hours = (
    <label className="flex items-center gap-3 text-muted">
      <Sun size={18} aria-hidden />
      <span className="sr-only">Time of day</span>
      <input
        ref={hourInput}
        type="range"
        min={0}
        max={100}
        defaultValue={night ? 100 : 0}
        aria-valuetext={night ? "Night" : "Day"}
        onInput={(e) => {
          const v = Number(e.currentTarget.value) / 100;
          engine?.setHour(v);
          setNight(v > 0.52);
        }}
        className="h-8 w-full min-w-28 cursor-pointer accent-[var(--gold)]"
      />
      <Moon size={18} aria-hidden />
    </label>
  );

  return (
    <main data-theme="village" data-night={night} className="pb-24">
      <div id="top" className="relative lg:h-[100dvh] lg:min-h-[700px]">
        <div aria-hidden className="village-top pointer-events-none absolute inset-x-0 top-0 z-[2] h-32 max-lg:hidden" />
        <div aria-hidden className={`village-mist pointer-events-none absolute inset-0 z-[1] transition-opacity duration-700 max-lg:hidden ${titled ? "" : "opacity-0"}`} />
        <header className="pointer-events-none relative z-10 px-5 pt-24 md:px-10 lg:absolute lg:left-[max(0px,calc(50%-700px))] lg:top-0 lg:max-w-[460px]">
          <div ref={title} className={`transition-opacity duration-700 ${titled ? "" : "lg:opacity-0"}`}>
            <h1 className="font-display text-[clamp(2.5rem,3.6vw,3.4rem)] leading-[0.95]">
              Four Seasons <span className="block">Village</span>
            </h1>
            <p className="mt-4 max-w-[34ch] text-lg leading-snug lg:max-w-[24ch]">My Blender village, live in your browser. Turn the year around the fountain, then walk in.</p>
          </div>
          {gl !== false && (
            <div className={`pointer-events-auto mt-6 flex flex-wrap gap-3 transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${titled ? "" : "lg:translate-y-[var(--lift)]"}`}>
              <button
                type="button"
                disabled={!engine}
                onClick={() => {
                  setComparing(false);
                  engine?.walk();
                }}
                className="flex items-center gap-2 rounded-full bg-fg px-5 py-2.5 text-sm font-medium text-bg transition-opacity active:scale-[0.98] disabled:opacity-50"
              >
                <PersonSimpleWalk size={18} aria-hidden /> Walk in
              </button>
              <button
                type="button"
                disabled={!engine}
                onClick={comparing ? () => go("village") : compare}
                className="rounded-full border border-fg/50 bg-bg/90 px-5 py-2.5 text-sm font-medium transition-opacity hover:border-fg active:scale-[0.98] disabled:opacity-50"
              >
                {comparing ? "Close comparison" : "Compare with the render"}
              </button>
            </div>
          )}
        </header>

        <div className="relative mt-6 h-[52dvh] lg:absolute lg:inset-0 lg:mt-0 lg:h-auto">
          <div
            ref={stage}
            data-no-halo
            data-lenis-prevent={walking || undefined}
            tabIndex={-1}
            role={walking ? "application" : undefined}
            aria-label={walking ? "Walking through the village. Move with W A S D, look with the arrow keys or by dragging, Escape to leave." : undefined}
            className={`select-none bg-bg outline-none ${walking ? "fixed inset-0 z-[60]" : "absolute inset-0 overflow-hidden"}`}
          >
            <div
              onPointerDown={onDown}
              onPointerMove={onMove}
              onPointerUp={onUp}
              onPointerCancel={onUp}
              onDoubleClick={(e) => {
                if (walking || comparing) return;
                const r = e.currentTarget.getBoundingClientRect();
                const at = engine?.pick((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
                if (at) engine?.walk(at);
              }}
              className={`absolute inset-0 cursor-grab active:cursor-grabbing ${walking ? "touch-none" : "touch-pan-y"}`}
            >
              {gl && (
                <SceneGuard>
                  <VillageScene active={inView || walking} reduce={reduce} onLoad={onLoad} onReady={onReady} onReport={onReport} onWalk={onWalk} />
                </SceneGuard>
              )}
              {gl === false && <Image src={RENDER} alt="The village seen from above: spring, summer, autumn and winter around one fountain" fill priority sizes="100vw" className="object-cover" />}
            </div>

            {gl && !engine && (
              <p className="pointer-events-none absolute inset-0 grid place-items-center text-muted" role="status">
                <span>
                  Unpacking the village <span ref={progress} className="font-mono" />
                </span>
              </p>
            )}

            {comparing && (
              <div ref={wipe} className="village-wipe absolute inset-0 [--wipe:50%]">
                <Image src={RENDER} alt="The same view rendered in Blender" fill sizes="100vw" className="object-cover [clip-path:inset(0_calc(100%-var(--wipe))_0_0)]" />
                <div aria-hidden className="absolute inset-y-0 left-[var(--wipe)] w-0.5 -translate-x-1/2 bg-white" />
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={0.1}
                  defaultValue={50}
                  aria-label="Slide between the Blender render on the left and the live version on the right"
                  onInput={(e) => slide(Number(e.currentTarget.value))}
                  className="village-slide absolute inset-0 size-full cursor-ew-resize touch-pan-y appearance-none bg-transparent"
                />
              </div>
            )}

            {walking && (
              <>
                <Stick onPush={(x, y) => engine?.push(x, y)} />
                <button type="button" onClick={() => engine?.leave()} className="absolute left-5 top-5 flex items-center gap-2 rounded-full bg-fg px-5 py-2.5 text-sm font-medium text-bg">
                  <X size={16} aria-hidden /> Leave
                </button>
                <p className="pointer-events-none absolute right-5 top-5 rounded-2xl bg-bg/80 px-4 py-2.5 text-sm pointer-coarse:hidden">W A S D to walk, drag to look, Shift to run</p>
                <div className="absolute inset-x-0 bottom-5 flex justify-center px-4">
                  <div className="flex max-w-full items-center gap-4 rounded-3xl border border-line bg-bg/90 p-2 pr-4">
                    {years(true)}
                    <div className="w-44 max-sm:hidden">{hours}</div>
                    <button type="button" aria-label="Village sound" aria-pressed={sound} onClick={toggleSound} className={`${round} max-sm:hidden`}>
                      {sound ? <SpeakerHigh size={18} /> : <SpeakerSlash size={18} />}
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {gl && !walking && (
          <div inert={!engine} className={`relative z-10 mt-5 px-5 transition-opacity duration-500 md:px-10 lg:absolute lg:inset-x-0 lg:bottom-6 lg:mt-0 ${engine ? "" : "opacity-60"}`}>
            <div className="mx-auto grid max-w-[1320px] items-center gap-x-8 gap-y-3 lg:grid-cols-[auto_1fr_auto] lg:rounded-3xl lg:border lg:border-line lg:bg-bg/90 lg:p-4 lg:pr-5">
              <div className="flex items-center gap-5 lg:row-span-2">
                <YearDial
                  reset={resets}
                  onTurn={(t) => {
                    setYear("turned");
                    engine?.wheel(t);
                  }}
                />
                <p className="max-w-[24ch] text-sm text-muted lg:hidden">Turn the disc to carry the seasons round the fountain.</p>
              </div>
              <div className="-mx-5 overflow-x-auto px-5 [scrollbar-width:none] lg:mx-0 lg:px-0">{years(false)}</div>
              <div className="-mx-5 overflow-x-auto px-5 [scrollbar-width:none] lg:mx-0 lg:px-0">
                <div role="group" aria-label="Fly to" className={`${group} lg:ml-auto`}>
                  {PLACES.map((p) => (
                    <button key={p.id} type="button" aria-pressed={spot === p.id} onClick={() => go(p.id)} className={chip(spot === p.id)}>
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="lg:max-w-[340px]">{hours}</div>
              <div className="flex flex-wrap items-center gap-2 lg:flex-nowrap lg:justify-end">
                <div role="group" aria-label="Look" className={group}>
                  {LOOKS.map((l) => (
                    <button key={l.id} type="button" aria-pressed={look === l.id} onClick={() => pickLook(l.id)} className={chip(look === l.id)}>
                      {l.label}
                    </button>
                  ))}
                </div>
                <button type="button" aria-label="Zoom out" onClick={() => zoom(1.25)} className={round}>
                  <Minus size={18} />
                </button>
                <button type="button" aria-label="Zoom in" onClick={() => zoom(0.8)} className={round}>
                  <Plus size={18} />
                </button>
                {!reduce && (
                  <button type="button" aria-label="Build the village again" onClick={() => {
                      setComparing(false);
                      setSpot("village");
                      engine?.build();
                    }} className={round}>
                    <Hammer size={18} />
                  </button>
                )}
                <button type="button" aria-label="Village sound" aria-pressed={sound} onClick={toggleSound} className={round}>
                  {sound ? <SpeakerHigh size={18} /> : <SpeakerSlash size={18} />}
                </button>
              </div>
            </div>
          </div>
        )}
        {gl === false && <p className="relative z-10 mt-4 px-5 text-sm text-muted md:px-10">{NO_WEBGL}</p>}
      </div>

      <section className="mx-auto mt-24 max-w-[1400px] px-5 md:px-10">
        <h2 className="max-w-[16ch] font-display text-[clamp(2.2rem,5vw,4rem)] leading-[1]">Built by one Python script</h2>
        <p className="mt-6 max-w-[58ch] text-lg leading-relaxed text-muted">
          A script of 2,545 lines raises all of it in Blender: the land, 28 cottages, 390 trees, six bridges, two lakes and the light. There is no image texture in the file. For this page I packed the scene into 1.7 MB and rewrote its
          materials as shaders, so the seasons can move.
        </p>
        <div className="mt-12 grid gap-4 md:grid-cols-[1.02fr_1fr]">
          <figure>
            <Image src="/work/shots/four-seasons-village-2.webp" alt="Rendered straight from above: a round plaza with roads into four seasons" width={1600} height={1600} sizes="(max-width: 768px) 92vw, 680px" className="w-full rounded-2xl" />
            <figcaption className="mt-3 text-sm text-muted">Straight from above, rendered in Cycles.</figcaption>
          </figure>
          <div className="grid content-between gap-4">
            <figure>
              <Image src="/work/shots/four-seasons-village-4.webp" alt="The south edge of the slab, from snowy cottages on the left to autumn fields on the right" width={1344} height={756} sizes="(max-width: 768px) 92vw, 640px" className="w-full rounded-2xl" />
              <figcaption className="mt-3 text-sm text-muted">Winter meets autumn along the south edge.</figcaption>
            </figure>
            <figure>
              <Image src="/work/shots/four-seasons-village-5.webp" alt="The north edge of the slab, with the summer lake and spring cherry trees" width={1344} height={756} sizes="(max-width: 768px) 92vw, 640px" className="w-full rounded-2xl" />
              <figcaption className="mt-3 text-sm text-muted">Summer and spring from the north.</figcaption>
            </figure>
          </div>
        </div>
      </section>

      <section className="mx-auto mt-28 max-w-[1400px] px-5 md:px-10">
        <h2 className="font-display text-[clamp(2.2rem,5vw,4rem)] leading-[1]">See the tricks in place</h2>
        <p className="mt-6 max-w-[58ch] text-lg leading-relaxed text-muted">The Blender file holds 22 rendering techniques. Pick one of these and the camera flies to it.</p>
        <ul className="mt-10 grid gap-x-10 gap-y-3 md:grid-cols-2">
          {SHOWS.map((s) => (
            <li key={s.title}>
              <button type="button" disabled={!engine} onClick={() => show(s)} className="group h-full w-full rounded-2xl border border-line bg-raised p-5 text-left transition-colors enabled:hover:border-fg/60 md:p-6">
                <span className="block text-xl font-medium group-enabled:group-hover:text-gold">{s.title}</span>
                <span className="mt-2 block max-w-[52ch] leading-relaxed text-muted">{s.text}</span>
              </button>
            </li>
          ))}
        </ul>
        <figure className="mt-20">
          <Image src="/work/shots/four-seasons-village-3.webp" alt="All the parts laid out: houses, trees, bridges, boats, the mill and the fountain" width={2000} height={1125} sizes="(max-width: 1400px) 92vw, 1320px" className="w-full rounded-2xl" />
          <figcaption className="mt-3 text-sm text-muted">The parts the script puts together.</figcaption>
        </figure>
      </section>
    </main>
  );
}
