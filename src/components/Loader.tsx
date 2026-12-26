"use client";

import { useEffect, useRef, useState } from "react";
import { PROJECTS } from "@/data/projects";
import { DIVE, intro } from "@/lib/intro";
import { useReducedMotion } from "@/lib/motion";
import { DotStage } from "./fx/DotStage";
import { STAGE, startIntro, type IntroMessage } from "./fx/introGl";
import { buildShapes } from "./fx/introShapes";
import { useWorld } from "./World";

/** What the dots show, and the words with it. The order is that of FIGURES in DotStage. */
const LINES = ["Thanks for stopping by.", "I build websites.", "I design watch faces.", "I model 3D worlds.", "I make games.", "I\u2019m Jan Albireo."];
const NAMED = LINES.length - 1;
/** Milliseconds for the greeting and the four crafts together, even when everything is cached. */
const CRAFTS = 5600;
/** The name stays up this long, and then takes this long to fall together. */
const NAME = 1500;
const FALL = 1500;
/** The clock waits this long at most for the first picture of the dots. */
const FIRST = 1500;
/** Never hold the page hostage on a slow network. */
const PATIENCE = 9000;
const SHARE = 100 / NAMED;
const DOTS = { small: 11000, large: 26000 };

const inkOf = (el: Element) => {
  const css = getComputedStyle(el);
  const [fg, gold, blue, bg] = ["--fg", "--gold", "--blue", "--bg"].map((v) => css.getPropertyValue(v).trim());
  return { fg, gold, blue, bg };
};

/** Puts the dots on a canvas inside `box`, drawn in a worker if the browser can do that. */
function stage(box: HTMLElement, onReady: () => void) {
  const canvas = document.createElement("canvas");
  canvas.className = "absolute inset-0 h-full w-full";
  box.append(canvas);
  let send: (m: IntroMessage, move?: Transferable[]) => void;
  let worker: Worker | undefined;
  if ("transferControlToOffscreen" in canvas && typeof Worker !== "undefined") {
    worker = new Worker(new URL("./fx/intro.worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = onReady;
    const off = canvas.transferControlToOffscreen();
    worker.postMessage(off, [off]);
    send = (m, move = []) => worker!.postMessage(m, move);
  } else {
    send = startIntro(canvas, onReady);
  }

  let gone = false;
  const measure = () => {
    const { clientWidth: width, clientHeight: height } = box;
    send({ type: "size", width, height, dpr: Math.min(window.devicePixelRatio || 1, 1.5) });
  };
  const build = () => {
    if (gone || !box.clientWidth) return;
    const { clientWidth: w, clientHeight: h } = box;
    const { bg, ...ink } = inkOf(box);
    const wide = w / Math.min(w / STAGE.wide, h / STAGE.tall);
    const shapes = buildShapes(w < 768 ? DOTS.small : DOTS.large, wide, ink, getComputedStyle(box).fontFamily);
    const paper = [1, 3, 5].map((i) => parseInt(bg.slice(i, i + 2), 16) / 255) as [number, number, number];
    send(
      { type: "shapes", shapes, paper },
      shapes.flatMap((s) => [s.at.buffer, s.ink.buffer]),
    );
  };
  measure();
  build();
  // The name is set in a web font, so the shapes are made again once that font is in.
  if (document.fonts.status !== "loaded") void document.fonts.ready.then(build);
  const ro = new ResizeObserver(measure);
  ro.observe(box);
  const onMove = (e: PointerEvent) => send({ type: "pointer", x: (e.clientX / window.innerWidth) * 2 - 1, y: (e.clientY / window.innerHeight) * 2 - 1 });
  window.addEventListener("pointermove", onMove, { passive: true });
  return {
    send,
    end() {
      gone = true;
      ro.disconnect();
      window.removeEventListener("pointermove", onMove);
      send({ type: "stop" });
      if (worker) window.setTimeout(() => worker.terminate(), 200);
      canvas.remove();
    },
  };
}

/**
 * The opening. While the pictures and the 3D scene load, dots build a greeting, the four crafts and the name. Then they
 * fall into the two stars of Albireo, and the crash opens the page. The counter never runs ahead of what has
 * really loaded. The button and the Escape key skip to the end.
 */
export function Loader() {
  const reduce = useReducedMotion();
  const travels = useWorld();
  const box = useRef<HTMLDivElement>(null);
  const welcome = useRef<HTMLDivElement>(null);
  const words = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLParagraphElement>(null);
  const count = useRef<HTMLParagraphElement>(null);
  const skipper = useRef<HTMLButtonElement>(null);
  const [figure, setFigure] = useState(0);
  /** `cover` hides the page, `open` shows the islands coming closer, `landed` shows the words of the page. */
  const [phase, setPhase] = useState<"cover" | "open" | "landed" | "gone">(() => (typeof document !== "undefined" && document.documentElement.dataset.ready ? "gone" : "cover"));

  useEffect(() => {
    if (travels === null || !box.current || document.documentElement.dataset.ready) return;
    const timers: number[] = [];
    const later = (fn: () => void, ms: number) => timers.push(window.setTimeout(fn, ms));
    const land = () => {
      if (document.documentElement.dataset.ready) return;
      document.documentElement.dataset.ready = "1";
      window.dispatchEvent(new Event("albireo:ready"));
      setPhase("landed");
      later(() => setPhase("gone"), reduce ? 0 : travels ? 350 : 1100);
    };
    if (reduce) {
      later(land, 0);
      return () => timers.forEach(clearTimeout);
    }

    const show = travels ? stage(box.current, () => begin()) : null;
    intro.covered = travels;
    intro.warm = false;

    let loaded = 0;
    let raf = 0;
    /** Time that was really shown. A busy moment does not eat a figure. */
    let ms = 0;
    let last = 0;
    let begun = false;
    const from = performance.now();
    let shown = 0;
    let craft = -1;
    let hurry = false;
    let step: "crafts" | "name" | "fall" | "open" = "crafts";
    PROJECTS.forEach((p) => {
      const img = new Image();
      img.onload = img.onerror = () => loaded++;
      img.src = p.thumb;
    });

    const open = () => {
      if (step === "open") return;
      step = "open";
      if (!show) return land();
      intro.covered = false;
      show.send({ type: "crash" });
      setPhase("open");
      // A link into the middle of the page goes straight there.
      if (!intro.open || window.scrollY > window.innerHeight * 0.4) return land();
      intro.open(land);
      if (hurry) return intro.hurry?.();
      // The welcome comes out of the crash, stands still for a moment and passes the viewer on both sides.
      welcome.current?.animate(
        [
          { transform: "scale(0.02)", opacity: 0, easing: "cubic-bezier(0.1, 0.8, 0.2, 1)" },
          { transform: "scale(0.86)", opacity: 1, offset: 0.36 },
          { transform: "scale(1)", opacity: 1, offset: 0.76, easing: "cubic-bezier(0.7, 0, 0.9, 0.5)" },
          { transform: "scale(3.2)", opacity: 0 },
        ],
        { duration: DIVE.seconds * DIVE.landing * 1000 - 200, delay: 180, fill: "both" },
      );
    };
    const fall = () => {
      if (step === "fall" || step === "open") return;
      step = "fall";
      if (!show) return open();
      words.current?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, fill: "forwards" });
      const ms = hurry ? 320 : FALL;
      show.send({ type: "collapse", seconds: ms / 1000 });
      later(open, ms);
    };
    const swap = (i: number) => {
      if (!title.current) return;
      title.current.textContent = LINES[i];
      title.current.animate(
        [
          { transform: "translateY(60%)", opacity: 0 },
          { transform: "none", opacity: 1 },
        ],
        { duration: 260, easing: "cubic-bezier(0.16, 1, 0.3, 1)" },
      );
    };

    const tick = (now: number) => {
      ms += Math.min(now - (last || now), 50);
      last = now;
      // The 3D scene counts for a quarter of the way.
      const target = (loaded / PROJECTS.length) * (travels ? 75 : 100) + (travels && intro.warm ? 25 : 0);
      const late = now - from > PATIENCE;
      shown = Math.max(shown, Math.min(late ? 100 : target, (ms / CRAFTS) * 100));
      if (count.current) count.current.textContent = String(Math.floor(shown)).padStart(3, "0");
      const now_ = Math.min(NAMED, Math.floor(shown / SHARE + 1e-6));
      if (now_ !== craft) {
        craft = now_;
        swap(craft);
        setFigure(craft);
        show?.send({ type: "figure", index: craft + 1 });
      }
      if (craft === NAMED) {
        step = "name";
        return later(fall, show ? NAME : 900);
      }
      raf = requestAnimationFrame(tick);
    };
    function begin() {
      if (begun || step !== "crafts") return;
      begun = true;
      raf = requestAnimationFrame(tick);
    }
    if (show) later(begin, FIRST);
    else begin();

    const skip = () => {
      hurry = true;
      cancelAnimationFrame(raf);
      if (step === "open") intro.hurry?.();
      else if (step === "fall") open();
      else fall();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") skip();
    };
    const button = skipper.current;
    button?.addEventListener("click", skip);
    window.addEventListener("keydown", onKey);
    return () => {
      button?.removeEventListener("click", skip);
      window.removeEventListener("keydown", onKey);
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
      intro.covered = false;
      show?.end();
    };
  }, [reduce, travels]);

  if (phase === "gone") return null;
  const away = phase === "landed";

  return (
    <div
      ref={box}
      data-opening=""
      data-intro={away ? undefined : ""}
      data-lenis-prevent=""
      className={`fixed inset-0 z-50 overflow-hidden ${away ? "pointer-events-none" : ""}`}
      style={{
        background: phase === "cover" || travels === false ? "var(--bg)" : "transparent",
        clipPath: away && travels === false ? "inset(0 0 100% 0)" : "inset(0 0 0% 0)",
        transition: "clip-path 1s cubic-bezier(0.7, 0, 0.16, 1)",
      }}
    >
      <p role="status" className="sr-only">
        {away ? "Loaded" : "Loading"}
      </p>
      {travels === false && !reduce && <DotStage figure={figure} className="absolute inset-0" />}
      {travels && (
        <div ref={welcome} aria-hidden className="pointer-events-none absolute inset-0 text-center font-display leading-none opacity-0">
          <p className="absolute inset-x-0 bottom-[63%] text-[clamp(4.6rem,17vw,17rem)]">Welcome</p>
          <p className="absolute inset-x-0 top-[67%] text-[clamp(2.2rem,7vw,7rem)]">to my world</p>
        </div>
      )}
      {phase === "cover" && (
        <>
          <button ref={skipper} type="button" className="absolute right-5 top-5 z-10 rounded-full border border-line bg-bg px-4 py-2 text-sm text-fg transition-colors hover:border-fg/40 md:right-10 md:top-8">
            Skip intro
          </button>
          <div ref={words} aria-hidden className="absolute inset-x-5 bottom-6 z-10 flex items-end justify-between gap-6 overflow-hidden font-display text-[clamp(1.9rem,5vw,4.5rem)] leading-[1.05] md:inset-x-10 md:bottom-10">
            <p ref={title} className="max-w-[16ch] md:max-w-none" />
            <p ref={count} className="tabular-nums text-gold">
              000
            </p>
          </div>
        </>
      )}
    </div>
  );
}
