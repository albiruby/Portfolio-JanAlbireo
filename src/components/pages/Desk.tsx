"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Browser,
  DeviceMobile,
  GameController,
  House,
  Island,
  Lamp,
  Minus,
  Plus,
  Printer,
  UserSquare,
  Watch,
  Waveform,
  X,
  type Icon,
} from "@phosphor-icons/react";
import { CRAFT, DISCIPLINES, PROFILE, byDiscipline, inSentence, projectPath, type Discipline } from "@/data/projects";
import { useReducedMotion } from "@/lib/motion";
import type { PrintMode } from "@/lib/print";
import { PrintImage } from "../fx/PrintImage";
import { NO_WEBGL, SceneGuard, StageStill } from "../three/SceneGuard";
import { useInView, useWebGL } from "../three/useInView";
import type { DeskItem, DeskThing, DeskView } from "../three/DeskScene";
import { LoopMaker } from "./LoopMaker";

const DeskScene = dynamic(() => import("../three/DeskScene"), { ssr: false });

const ITEMS: { id: DeskItem; label: string; title: string; icon: Icon; craft?: Discipline }[] = [
  { id: "websites", label: "Screen", title: "Websites", icon: Browser, craft: "web" },
  { id: "watch", label: "Watch", title: "Watch faces", icon: Watch, craft: "watch" },
  { id: "worlds", label: "Glass island", title: "3D worlds", icon: Island, craft: "3d" },
  { id: "games", label: "Handheld", title: "Games", icon: GameController, craft: "game" },
  { id: "loop", label: "Drum pads", title: "Loop maker", icon: Waveform },
  { id: "print", label: "Printer", title: "Print a picture", icon: Printer },
  { id: "about", label: "Portrait", title: "About me", icon: UserSquare },
  { id: "contact", label: "Phone", title: "Got an idea?", icon: DeviceMobile },
];

const openLink = "mt-6 inline-flex items-center gap-2 rounded-full bg-fg px-5 py-2.5 text-sm font-medium text-bg active:scale-[0.98]";

function CraftPanel({ craft }: { craft: Discipline }) {
  const info = DISCIPLINES.find((d) => d.id === craft)!;
  return (
    <>
      <p className="text-muted">{info.blurb}</p>
      <ul className="mt-5 grid grid-cols-2 gap-x-4 gap-y-5">
        {byDiscipline(craft)
          .slice(0, 6)
          .map((p) => (
            <li key={p.slug}>
              <Link href={projectPath(p.slug)} className="group block">
                <span className="relative block aspect-[4/3] overflow-hidden rounded-lg border border-line">
                  <Image src={p.card} alt="" fill sizes="200px" className="object-cover transition-transform duration-500 group-hover:scale-105" />
                </span>
                <span className="mt-2 block text-sm leading-snug group-hover:underline">{p.title}</span>
              </Link>
            </li>
          ))}
      </ul>
      <Link href={CRAFT[craft].path} className={openLink}>
        All {inSentence(info.label)} <ArrowRight size={14} />
      </Link>
    </>
  );
}

const PRINTS: { id: PrintMode; label: string }[] = [
  { id: "lines", label: "Lines" },
  { id: "dots", label: "Dots" },
  { id: "bitmap", label: "Bitmap" },
];
const STILLS = ["desk-day", "desk-night"];
const PAPER = { "--print-paper": "#f3f1ea", "--print-ink": "#14203a", "--print-accent": "#e2603a" } as React.CSSProperties;

function PrintPanel() {
  const gl = useWebGL();
  const [mode, setMode] = useState<PrintMode>("lines");
  return (
    <>
      <div className="relative aspect-[4/3] overflow-hidden rounded-lg border border-line" style={PAPER}>
        <PrintImage src="/work/tropico-card.webp" alt="Tropico, printed in one ink" mode={mode} invert cell={mode === "bitmap" ? 2 : 5} sizes="420px" />
      </div>
      {gl !== false && (
        <div role="group" aria-label="Print style" className="mt-4 flex w-fit rounded-full border border-line p-1 text-sm">
          {PRINTS.map((m) => (
            <button
              key={m.id}
              type="button"
              aria-pressed={mode === m.id}
              onClick={() => setMode(m.id)}
              className={`rounded-full px-4 py-1.5 transition-colors ${mode === m.id ? "bg-fg text-bg" : "text-muted hover:text-fg"}`}
            >
              {m.label}
            </button>
          ))}
        </div>
      )}
      <p className="mt-4 text-muted">
        {gl === false
          ? "Printing needs WebGL2, which is not available in this browser right now. The other tools in the lab work without it."
          : "The lab prints any picture this way, including your own."}
      </p>
      <Link href="/lab" className={openLink}>
        Open the lab <ArrowRight size={14} />
      </Link>
    </>
  );
}

const ELSEWHERE = [
  ["LinkedIn", PROFILE.linkedin],
  ["GitHub", PROFILE.github],
];

function PanelBody({ id, craft }: { id: DeskItem; craft?: Discipline }) {
  if (craft) return <CraftPanel craft={craft} />;
  if (id === "print") return <PrintPanel />;
  if (id === "loop")
    return (
      <>
        <p className="mb-5 text-muted">Click squares to place notes, then press play.</p>
        <LoopMaker />
      </>
    );
  if (id === "about")
    return (
      <>
        <p className="text-muted">I&apos;m {PROFILE.name}. I build websites, Garmin watch faces, Blender worlds and games.</p>
        <p className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm">
          {ELSEWHERE.map(([label, href]) => (
            <a key={label} href={href} target="_blank" rel="noreferrer" className="underline underline-offset-4">
              {label}
            </a>
          ))}
          <Link href={PROFILE.cv} className="underline underline-offset-4">
            CV
          </Link>
        </p>
        <Link href="/about" className={openLink}>
          More about me <ArrowRight size={14} />
        </Link>
      </>
    );
  return (
    <>
      <p className="text-muted">A website, a watch face, a 3D scene or a small game. Tell me what you have in mind.</p>
      <Link href="/#contact" className={openLink}>
        Get in touch <ArrowRight size={14} />
      </Link>
    </>
  );
}

/* Camera settings live outside React: the render loop reads them every frame. */
function setZoom(view: DeskView, zoom: number) {
  view.zoom = Math.min(2.2, Math.max(0.7, zoom));
}
function goHome(view: DeskView) {
  view.zoom = 1;
  view.turn = 0;
}
function makeRoom(view: DeskView, left: number, right: number) {
  view.left = left;
  view.right = right;
}

/**
 * A drawn 3D desk. The room is the frame; everything you read or use opens as a normal panel beside
 * it. Every thing in the room is also a button in the list, for keyboards, touch and no WebGL.
 */
export function Desk() {
  const stage = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const back = useRef<HTMLElement | null>(null);
  const [view] = useState<DeskView>(() => ({ zoom: 1, turn: 0, left: 0, right: 0 }));
  const [open, setOpen] = useState<DeskItem | null>(null);
  const [hot, setHot] = useState<DeskThing | null>(null);
  const [night, setNight] = useState(false);
  const [found, setFound] = useState<ReadonlySet<DeskThing>>(new Set());
  const inView = useInView(stage, "0px");
  const gl = useWebGL();
  const reduce = useReducedMotion();
  const total = ITEMS.length + 1;
  const done = found.size === total;
  const item = ITEMS.find((i) => i.id === open);

  const pick = useCallback((id: DeskThing) => {
    setFound((old) => (old.has(id) ? old : new Set(old).add(id)));
    if (id === "lamp") {
      setNight((n) => !n);
      return;
    }
    back.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setOpen(id);
  }, []);
  const close = useCallback(() => {
    setOpen(null);
    back.current?.focus({ preventScroll: true });
    back.current = null;
  }, []);

  useEffect(() => {
    if (!open) return;
    panel.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close]);

  // Keep the open thing in the part of the stage that the list and the panel leave free.
  useEffect(() => {
    const fit = () => {
      const w = window.innerWidth;
      if (w < 1024) return makeRoom(view, 0, 0);
      const edge = Math.max(40, w / 2 - 660);
      makeRoom(view, edge + (w < 1280 ? 220 : 280), open ? edge + (w < 1280 ? 350 : 430) : 0);
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [open, view]);

  // On a phone the panel covers the list, so bring the stage above it.
  useEffect(() => {
    if (open && window.innerWidth < 1024) stage.current?.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
  }, [open, reduce]);

  const round = "grid size-11 place-items-center rounded-full border border-line bg-bg/85 transition-colors hover:border-fg/60 active:scale-[0.96]";

  return (
    <main data-theme="desk" data-night={night} className="relative pb-16 [--edge:max(2.5rem,calc(50%-660px))] lg:h-[100dvh] lg:min-h-[700px] lg:pb-0">
      <div aria-hidden className="absolute bottom-8 left-[var(--edge)] top-24 z-10 hidden w-[220px] rounded-3xl border border-line bg-raised lg:block xl:w-[280px]" />
      <header id="top" className="relative z-10 px-5 pt-24 md:px-10 lg:absolute lg:left-[var(--edge)] lg:top-24 lg:w-[220px] lg:px-6 lg:pt-6 xl:w-[280px]">
        <h1 className="font-display text-[clamp(2.8rem,5vw,4rem)] leading-[0.95]">Desk</h1>
        <p className="mt-3 max-w-[24ch] leading-snug text-muted">Open things. Some show work, some make noise.</p>
      </header>

      <div ref={stage} data-no-halo className="relative h-[46dvh] scroll-mt-16 select-none lg:absolute lg:inset-0 lg:h-auto">
        {gl && (
          <SceneGuard>
            <DeskScene view={view} open={open} hot={hot} night={night} done={done} active={inView} reduce={reduce} onHover={setHot} onPick={pick} onMiss={close} />
          </SceneGuard>
        )}
        {gl === false && (
          <StageStill names={STILLS} show={STILLS[+night]} alt="A drawn desk with project pictures on the screen, the watch, the handheld and the walls" smallFit="object-contain" />
        )}
      </div>

      <div className="relative z-10 px-5 md:px-10 lg:static lg:px-0">
        {gl !== null && (
          <div
            role="group"
            aria-label="Room controls"
            className={`mb-5 flex justify-center gap-2 lg:absolute lg:bottom-8 lg:z-10 lg:mb-0 ${
              open ? "lg:right-[calc(var(--edge)+366px)] xl:right-[calc(var(--edge)+446px)]" : "lg:right-[var(--edge)]"
            }`}
          >
            <button type="button" aria-label="Lamp" aria-pressed={night} onClick={() => pick("lamp")} className={round}>
              <Lamp size={18} weight={night ? "fill" : "regular"} />
            </button>
            {gl && (
              <>
              <button type="button" aria-label="Zoom out" onClick={() => setZoom(view, view.zoom / 1.25)} className={round}>
                <Minus size={18} />
              </button>
              <button type="button" aria-label="Zoom in" onClick={() => setZoom(view, view.zoom * 1.25)} className={round}>
                <Plus size={18} />
              </button>
              <button
                type="button"
                aria-label="Show the whole room"
                onClick={() => {
                  goHome(view);
                  if (open) close();
                }}
                className={round}
              >
                <House size={18} />
              </button>
              </>
            )}
          </div>
        )}
        <div className="lg:absolute lg:bottom-8 lg:left-[var(--edge)] lg:z-10 lg:w-[220px] lg:px-2 lg:pb-5 xl:w-[280px]">
          <ul className="grid grid-cols-2 gap-2 lg:grid-cols-1 lg:gap-0.5">
            {ITEMS.map(({ id, label, icon: Glyph }) => (
              <li key={id}>
                <button
                  type="button"
                  aria-expanded={open === id}
                  onClick={() => (open === id ? close() : pick(id))}
                  onPointerEnter={(e) => e.pointerType === "mouse" && setHot(id)}
                  onPointerLeave={() => setHot(null)}
                  onFocus={() => setHot(id)}
                  onBlur={() => setHot(null)}
                  className={`flex w-full items-center gap-3 rounded-full border px-4 py-2.5 text-left transition-colors lg:py-1.5 ${
                    open === id ? "border-transparent bg-fg text-bg" : hot === id ? "border-gold text-gold" : "border-line lg:border-transparent"
                  }`}
                >
                  <Glyph size={18} aria-hidden /> {label}
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-3 px-4 text-sm text-muted" aria-live="polite">
            {done ? (gl ? "You opened everything. Look at the plant." : "You opened everything.") : `${found.size} of ${total} opened`}
          </p>
          {gl === false && <p className="mt-2 px-4 text-sm text-muted">{NO_WEBGL}</p>}
        </div>
      </div>

      {item && (
        <div
          ref={panel}
          key={item.id}
          role="dialog"
          aria-labelledby="desk-panel-title"
          tabIndex={-1}
          data-lenis-prevent
          className="desk-panel fixed inset-x-0 bottom-0 z-50 max-h-[calc(54dvh-4rem)] overflow-y-auto overscroll-contain rounded-t-3xl border border-line bg-raised p-6 outline-none lg:absolute lg:inset-x-auto lg:bottom-auto lg:right-[var(--edge)] lg:top-24 lg:z-20 lg:max-h-[calc(100%-8rem)] lg:w-[350px] lg:rounded-3xl xl:w-[430px] xl:p-8"
        >
          <div className="mb-4 flex items-start justify-between gap-4">
            <h2 id="desk-panel-title" className="font-display text-[clamp(1.8rem,3vw,2.4rem)] leading-[1.05]">
              {item.title}
            </h2>
            <button
              type="button"
              aria-label="Close"
              onClick={close}
              className="grid size-10 shrink-0 place-items-center rounded-full border border-line transition-colors hover:border-fg/60"
            >
              <X size={18} />
            </button>
          </div>
          <PanelBody id={item.id} craft={item.craft} />
        </div>
      )}
    </main>
  );
}
