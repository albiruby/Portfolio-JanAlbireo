"use client";

import { useEffect, useRef, useState } from "react";
import { AppWindow } from "@phosphor-icons/react";
import { useReducedMotion } from "@/lib/motion";
import { hexToRgb, loopInView } from "@/lib/print";

/** Dots sit on a grid fixed to the screen, not to the page, so they line up from window to window. */
const CELL = 13;
const SHADES = 7;
const SPARKS = 240;
const CHANNEL = "albireo:twin";
/** A window that has said nothing for this long is gone. Hidden tabs still get a timer each second. */
const SILENT = 3500;

type Star = { id: string; born: number; x: number; y: number; r: number };
type Hello = Star | { id: string; bye: true };

const hash = (n: number) => {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
};
const SEEDS = Array.from({ length: SPARKS }, (_, i) => ({ start: hash(i), bow: hash(i + 0.31) - 0.5, speed: 0.05 + hash(i + 0.77) * 0.09, size: 1.5 + hash(i + 0.53) * 2.5 }));

/**
 * One star per browser window. Every window draws all of them at their true place on the screen, from
 * the same clock, so the stream between two stars carries on from one window into the next.
 */
export function TwinStars() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [windows, setWindows] = useState(1);
  const [blocked, setBlocked] = useState(false);
  const reduce = useReducedMotion();

  useEffect(() => {
    const c = canvas.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    const css = getComputedStyle(c);
    const gold = hexToRgb(css.getPropertyValue("--gold"));
    const blue = hexToRgb(css.getPropertyValue("--blue"));
    const blend = (k: number) => {
      const at = (i: 0 | 1 | 2) => Math.round((gold[i] + (blue[i] - gold[i]) * k) * 255);
      return `rgb(${at(0)} ${at(1)} ${at(2)})`;
    };
    const inks = Array.from({ length: SHADES }, (_, i) => blend(i / (SHADES - 1)));

    const me: Star = { id: Math.random().toString(36).slice(2), born: Date.now(), x: NaN, y: NaN, r: 100 };
    const peers = new Map<string, { goal: Star; x: number; y: number; heard: number }>();
    const channel = "BroadcastChannel" in window ? new BroadcastChannel(CHANNEL) : null;
    // Where the page starts inside its window. The first pointer event replaces this guess with the exact value.
    let inset: { x: number; y: number } | null = null;
    let pointer: { x: number; y: number; at: number } | null = null;
    const friend = { x: NaN, y: NaN };
    let said = { x: NaN, y: NaN, at: 0 };
    let count = 1;

    const origin = () => {
      const r = c.getBoundingClientRect();
      const side = Math.max(0, (window.outerWidth - window.innerWidth) / 2);
      const off = inset ?? { x: side, y: Math.max(0, window.outerHeight - window.innerHeight - side) };
      return { x: window.screenX + off.x + r.left, y: window.screenY + off.y + r.top, w: r.width, h: r.height };
    };
    const say = () => {
      if (Number.isNaN(me.x)) return;
      said = { x: me.x, y: me.y, at: Date.now() };
      channel?.postMessage(me satisfies Hello);
    };
    const recount = () => {
      if (peers.size + 1 === count) return;
      count = peers.size + 1;
      setWindows(count);
    };
    if (channel)
      channel.onmessage = ({ data }: MessageEvent<Hello>) => {
        if ("bye" in data) peers.delete(data.id);
        else {
          const known = peers.get(data.id);
          if (known) Object.assign(known, { goal: data, heard: Date.now() });
          else {
            peers.set(data.id, { goal: data, x: data.x, y: data.y, heard: Date.now() });
            say();
          }
        }
        recount();
      };
    const beat = window.setInterval(() => {
      if (Date.now() - said.at > 700) say();
      for (const [id, p] of peers) if (Date.now() - p.heard > SILENT) peers.delete(id);
      recount();
    }, 800);

    const move = (e: PointerEvent) => {
      if (e.isTrusted && e.pointerType === "mouse") inset = { x: e.screenX - e.clientX - window.screenX, y: e.screenY - e.clientY - window.screenY };
      const r = c.getBoundingClientRect();
      pointer = { x: e.clientX - r.left, y: e.clientY - r.top, at: performance.now() };
    };
    const bye = () => channel?.postMessage({ id: me.id, bye: true } satisfies Hello);
    c.addEventListener("pointermove", move);
    c.addEventListener("pointerdown", move);
    window.addEventListener("pagehide", bye);

    const stop = loopInView(c, (now) => {
      const o = origin();
      const dpr = Math.min(1.5, window.devicePixelRatio || 1);
      const w = Math.round(o.w * dpr);
      const h = Math.round(o.h * dpr);
      if (!w || !h) return;
      if (c.width !== w) c.width = w;
      if (c.height !== h) c.height = h;
      const time = reduce ? 0 : Date.now() / 1000;

      // Stars trail a little behind their windows, as if they had weight.
      const ease = reduce ? 1 : 0.12;
      const goal = { x: o.x + o.w / 2, y: o.y + o.h * 0.46 };
      me.x = Number.isNaN(me.x) ? goal.x : me.x + (goal.x - me.x) * ease;
      me.y = Number.isNaN(me.y) ? goal.y : me.y + (goal.y - me.y) * ease;
      me.r = Math.max(52, Math.min(150, Math.min(o.w, o.h) * 0.17));
      if (Math.hypot(me.x - said.x, me.y - said.y) > 0.5) say();

      const stars: Star[] = [{ ...me }];
      for (const p of peers.values()) {
        p.x += (p.goal.x - p.x) * 0.5;
        p.y += (p.goal.y - p.y) * 0.5;
        stars.push({ ...p.goal, x: p.x, y: p.y });
      }
      if (peers.size === 0) {
        // Alone, the blue star follows the pointer, or circles when nobody is pointing.
        const pointing = pointer && (reduce || performance.now() - pointer.at < 4000);
        const far = Math.min(o.w, o.h) * 0.34;
        const to = pointing ? { x: o.x + pointer!.x, y: o.y + pointer!.y } : { x: me.x + Math.cos(now * 0.35 - 0.5) * far * 1.25, y: me.y + Math.sin(now * 0.35 - 0.5) * far * 0.8 };
        if (reduce && !pointing) Object.assign(to, { x: me.x + far, y: me.y - far * 0.5 });
        friend.x = Number.isNaN(friend.x) ? to.x : friend.x + (to.x - friend.x) * (reduce ? 1 : 0.07);
        friend.y = Number.isNaN(friend.y) ? to.y : friend.y + (to.y - friend.y) * (reduce ? 1 : 0.07);
        stars.push({ id: "friend", born: Infinity, r: me.r, ...friend });
      }
      // The oldest window is the gold star. Everyone sorts the same way, so everyone agrees.
      stars.sort((a, b) => a.born - b.born || (a.id < b.id ? -1 : 1));
      const lit = stars.map((s, i) => ({ x: s.x - o.x, y: s.y - o.y, r: i % 2 ? s.r * 0.62 : s.r, blue: i % 2 }));

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, o.w, o.h);
      const paths = inks.map(() => new Path2D());
      const x0 = -(((o.x % CELL) + CELL) % CELL);
      const y0 = -(((o.y % CELL) + CELL) % CELL);
      for (let y = y0; y < o.h + CELL; y += CELL) {
        for (let x = x0; x < o.w + CELL; x += CELL) {
          let sum = 0;
          let cold = 0;
          for (const s of lit) {
            const dx = x - s.x;
            const dy = y - s.y;
            const d = Math.hypot(dx, dy);
            if (d > s.r * 4) continue;
            const boil = 0.12 * Math.sin(dx * 0.05 + time * 1.3) * Math.cos(dy * 0.06 - time * 1.1);
            const v = d < s.r ? 0.86 + boil - 0.25 * (d / s.r) ** 4 : 0.6 * Math.exp((s.r - d) / (s.r * 0.5));
            sum += v;
            cold += v * s.blue;
          }
          if (sum < 0.012) continue;
          const size = Math.sqrt(Math.min(1, sum)) * CELL * 0.52;
          const path = paths[Math.round((cold / sum) * (SHADES - 1))];
          path.moveTo(x + size, y);
          path.arc(x, y, size, 0, Math.PI * 2);
        }
      }
      for (let k = 0; k + 1 < lit.length; k++) {
        const a = lit[k];
        const b = lit[k + 1];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy) || 1;
        const bow = Math.min(260, 50 + d * 0.45);
        SEEDS.forEach((s, i) => {
          const run = (s.start + time * s.speed) % 1;
          const p = i % 2 ? run : 1 - run;
          const side = Math.sin(p * Math.PI) * s.bow * bow + Math.sin(p * 9 + time + i) * 5;
          const x = a.x + dx * p - (dy / d) * side;
          const y = a.y + dy * p + (dx / d) * side;
          if (x < -5 || y < -5 || x > o.w + 5 || y > o.h + 5) return;
          paths[Math.round((a.blue + (b.blue - a.blue) * p) * (SHADES - 1))].rect(x - s.size / 2, y - s.size / 2, s.size, s.size);
        });
      }
      paths.forEach((path, i) => {
        ctx.fillStyle = inks[i];
        ctx.fill(path);
      });
    });

    return () => {
      stop();
      bye();
      channel?.close();
      window.clearInterval(beat);
      c.removeEventListener("pointermove", move);
      c.removeEventListener("pointerdown", move);
      window.removeEventListener("pagehide", bye);
    };
  }, [reduce]);

  const open = () => {
    const size = 520;
    const left = Math.round(window.screenX + Math.max(0, window.outerWidth - size - 40));
    const top = Math.round(window.screenY + 140);
    setBlocked(!window.open("/twin", "_blank", `popup,width=${size},height=${size},left=${left},top=${top}`));
  };
  const linked = windows > 1;

  return (
    <section aria-labelledby="twin" data-no-halo className="relative h-dvh min-h-[420px] overflow-hidden">
      <canvas
        ref={canvas}
        role="img"
        aria-label="A gold star and a blue star joined by a stream of light"
        className="absolute inset-0 size-full touch-pan-y"
      />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-bg via-bg/80 to-transparent px-5 pb-8 pt-20 md:px-10 md:pb-12">
        <h1 id="twin" className="font-display text-[clamp(2.2rem,6vw,5rem)] leading-none">
          Twin stars
        </h1>
        <p role="status" className="mt-4 max-w-[46ch] leading-relaxed text-fg/85">
          {linked
            ? `${windows} windows are connected. Drag one across your screen and the light follows.`
            : "Move the blue star around, or give it a window of its own."}
        </p>
        <button
          type="button"
          onClick={open}
          className="pointer-events-auto mt-5 hidden items-center gap-2 rounded-full bg-fg px-5 py-2.5 text-sm font-medium text-bg active:scale-[0.98] pointer-fine:inline-flex"
        >
          <AppWindow size={17} /> {linked ? "Add another window" : "Open a second window"}
        </button>
        {blocked && <p className="mt-3 text-sm text-gold">The browser blocked the window. Open this page in a second window yourself and it will connect.</p>}
      </div>
    </section>
  );
}
