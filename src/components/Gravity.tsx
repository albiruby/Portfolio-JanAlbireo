"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { ArrowCounterClockwise, ArrowsDownUp, Shuffle } from "@phosphor-icons/react";
import { useReducedMotion } from "@/lib/motion";

const EVENT = "albireo:drop";
const LIMIT = 170;
const STEP = 1000 / 60;
/** Text styles a piece normally inherits from its place on the page. */
const INHERITED = ["color", "font-family", "font-size", "font-weight", "font-style", "font-variation-settings", "letter-spacing", "line-height", "text-align", "text-transform", "white-space"];
const WHOLE = "button, input, select, textarea, label, img, canvas, svg, video, pre, table, fieldset";
const IGNORE = "script, style, noscript, dialog, .grain, [data-gravity], [aria-live]";

type Piece = { node: HTMLElement; x: number; y: number; w: number; h: number };

/** Lets everything on the screen fall. */
export function dropPage() {
  window.dispatchEvent(new Event(EVENT));
}

/** Copies of everything visible, each a loose piece, and the originals they stand in for. */
function takeApart() {
  const { innerWidth: vw, innerHeight: vh } = window;
  const pieces: Piece[] = [];
  const originals = new Set<HTMLElement>();

  const add = (node: HTMLElement, from: Element, r: DOMRect) => {
    const css = getComputedStyle(from);
    for (const name of INHERITED) node.style.setProperty(name, css.getPropertyValue(name));
    Object.assign(node.style, {
      position: "absolute",
      left: `${r.left}px`,
      top: `${r.top}px`,
      width: `${Math.ceil(r.width) + 1}px`,
      height: `${r.height}px`,
      margin: "0",
      maxWidth: "none",
      maxHeight: "none",
      boxSizing: "border-box",
      transform: "none",
      transition: "none",
      animation: "none",
      opacity: css.opacity,
      pointerEvents: "none",
    });
    pieces.push({ node, x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height });
  };
  const seen = (r: DOMRect) => r.width > 3 && r.height > 3 && r.bottom > 0 && r.right > 0 && r.top < vh && r.left < vw;

  const copy = (el: HTMLElement, r: DOMRect) => {
    const node = el.cloneNode(true) as HTMLElement;
    for (const n of [node, ...node.querySelectorAll("[id]")]) n.removeAttribute("id");
    const from = el instanceof HTMLCanvasElement ? [el] : [...el.querySelectorAll("canvas")];
    const to = node instanceof HTMLCanvasElement ? [node] : [...node.querySelectorAll("canvas")];
    from.forEach((c, i) => c.width && c.height && to[i].getContext("2d")?.drawImage(c, 0, 0));
    add(node, el, r);
    originals.add(el);
  };
  const letters = (el: HTMLElement) => {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    while (walker.nextNode()) {
      const text = walker.currentNode as Text;
      [...text.data].forEach((ch, i) => {
        if (!ch.trim()) return;
        range.setStart(text, i);
        range.setEnd(text, i + 1);
        const r = range.getBoundingClientRect();
        if (!seen(r)) return;
        const span = document.createElement("span");
        span.textContent = ch;
        add(span, text.parentElement!, r);
        span.style.lineHeight = `${r.height}px`;
      });
    }
    originals.add(el);
  };
  const walk = (el: HTMLElement) => {
    if (pieces.length >= LIMIT || el.matches(IGNORE)) return;
    const css = getComputedStyle(el);
    if (css.display === "none" || css.visibility === "hidden" || Number(css.opacity) < 0.05) return;
    const r = el.getBoundingClientRect();
    if (css.display !== "contents" && !seen(r) && !el.children.length) return;
    const ownText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim());
    const pictures = el.querySelector("img, canvas, video");
    const big = r.width * r.height > vw * vh * 0.55;
    if (el.matches("h1, h2") || (ownText && parseFloat(css.fontSize) > 44)) {
      if (seen(r)) letters(el);
    } else if (el.matches(WHOLE) || (el.matches("a") && !pictures) || (ownText && !pictures)) {
      // Backdrops stay up: a full-screen scene is the room, not a thing in it.
      if (!seen(r) || big) return;
      copy(el, r);
    } else for (const child of el.children) if (child instanceof HTMLElement || child instanceof SVGElement) walk(child as HTMLElement);
  };
  for (const el of document.body.children) if (el instanceof HTMLElement) walk(el);
  return { pieces, originals: [...originals] };
}

/** Turns the page into loose pieces with real weight. They can be thrown around and put back. */
export function Gravity() {
  const [on, setOn] = useState(false);
  const layer = useRef<HTMLDivElement>(null);
  const room = useRef<HTMLDivElement>(null);
  const control = useRef({ shake: () => {}, flip: () => {}, restore: () => {}, end: () => {} });
  const reduce = useReducedMotion();
  const pathname = usePathname();

  useEffect(() => {
    const start = () => !reduce && setOn(true);
    window.addEventListener(EVENT, start);
    return () => window.removeEventListener(EVENT, start);
  }, [reduce]);

  const end = useCallback(() => setOn(false), []);
  // A new page or a new size has nothing to do with the pieces on the floor.
  useEffect(() => end, [pathname, end]);

  useEffect(() => {
    const box = room.current;
    const wrap = layer.current;
    if (!on || !box || !wrap) return;
    let gone = false;
    let raf = 0;
    let timer = 0;
    const { pieces, originals } = takeApart();
    const before = originals.map((el) => el.style.visibility);
    const back = document.activeElement as HTMLElement | null;
    const rest = [...document.body.children].filter((el): el is HTMLElement => el instanceof HTMLElement && el !== wrap && !el.inert);

    const clear = () => {
      if (gone) return;
      gone = true;
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
      window.removeEventListener("resize", end);
      window.removeEventListener("keydown", key);
      wrap.removeEventListener("wheel", hold);
      originals.forEach((el, i) => (el.style.visibility = before[i]));
      rest.forEach((el) => (el.inert = false));
      box.replaceChildren();
      back?.focus?.({ preventScroll: true });
    };
    const restore = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      for (const p of pieces) Object.assign(p.node.style, { transition: "transform 0.9s cubic-bezier(0.19, 1, 0.22, 1)", transform: "none" });
      timer = window.setTimeout(end, 920);
    };
    const key = (e: KeyboardEvent) => e.key === "Escape" && restore();
    const hold = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();
    };
    control.current.restore = restore;

    box.append(...pieces.map((p) => p.node));
    originals.forEach((el) => (el.style.visibility = "hidden"));
    rest.forEach((el) => (el.inert = true));
    window.addEventListener("resize", end);
    window.addEventListener("keydown", key);
    wrap.addEventListener("wheel", hold, { passive: false });

    import("matter-js").then(({ default: M }) => {
      if (gone) return;
      const { innerWidth: w, innerHeight: h } = window;
      const engine = M.Engine.create({ gravity: { x: 0, y: 1.1 } });
      const wall = (x: number, y: number, ww: number, hh: number) => M.Bodies.rectangle(x, y, ww, hh, { isStatic: true, friction: 0.6 });
      const bodies = pieces.map((p) =>
        M.Bodies.rectangle(p.x, p.y, Math.max(4, p.w), Math.max(4, p.h), { restitution: 0.32, friction: 0.35, frictionAir: 0.008, chamfer: { radius: Math.min(4, p.h / 4, p.w / 4) } }),
      );
      const kick = (force: number) =>
        bodies.forEach((b) => {
          M.Body.setVelocity(b, { x: (Math.random() - 0.5) * force, y: -Math.random() * force * 0.7 * Math.sign(engine.gravity.y) });
          M.Body.setAngularVelocity(b, (Math.random() - 0.5) * force * 0.012);
        });
      M.Composite.add(engine.world, [...bodies, wall(w / 2, h + 100, w * 3, 200), wall(w / 2, -100, w * 3, 200), wall(-100, h / 2, 200, h * 3), wall(w + 100, h / 2, 200, h * 3)]);
      M.Composite.add(engine.world, M.MouseConstraint.create(engine, { mouse: M.Mouse.create(wrap), constraint: { stiffness: 0.15, damping: 0.1 } }));
      kick(5);
      control.current.shake = () => kick(34);
      control.current.flip = () => {
        engine.gravity.y *= -1;
      };
      let last = performance.now();
      let owed = 0;
      const frame = (now: number) => {
        owed = Math.min(owed + now - last, STEP * 3);
        last = now;
        while (owed >= STEP) {
          owed -= STEP;
          M.Engine.update(engine, STEP);
        }
        bodies.forEach((b, i) => {
          pieces[i].node.style.transform = `translate(${b.position.x - pieces[i].x}px, ${b.position.y - pieces[i].y}px) rotate(${b.angle}rad)`;
        });
        raf = requestAnimationFrame(frame);
      };
      if (!timer) raf = requestAnimationFrame(frame);
    }, end);
    return clear;
  }, [on, end]);

  if (!on) return null;
  const button = "inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-line bg-bg px-4 py-2.5 text-sm transition-colors hover:border-fg/50 active:scale-[0.98]";
  return (
    <div ref={layer} data-gravity role="dialog" aria-label="The page has fallen apart" className="fixed inset-0 z-50 cursor-grab touch-none select-none overflow-hidden active:cursor-grabbing">
      <div ref={room} aria-hidden />
      <div className="absolute inset-x-0 top-20 flex flex-wrap justify-center gap-2 px-4">
        <button
          type="button"
          autoFocus
          onClick={() => control.current.restore()}
          className="inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-fg px-5 py-2.5 text-sm font-medium text-bg active:scale-[0.98]"
        >
          <ArrowCounterClockwise size={15} /> Put it back
        </button>
        <button type="button" onClick={() => control.current.shake()} className={button}>
          <Shuffle size={15} /> Shake
        </button>
        <button type="button" onClick={() => control.current.flip()} className={button}>
          <ArrowsDownUp size={15} /> Flip gravity
        </button>
      </div>
    </div>
  );
}
