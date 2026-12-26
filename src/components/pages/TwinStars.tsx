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

/** Speed, reach and life of a shock wave, in pixels and seconds. */
const WAVE = { speed: 620, band: 90, life: 2.2 };

/*
 * The constellation of Cygnus. Degrees east and north of Albireo, which marks the beak of the swan, worked
 * out from the right ascension and declination of each star. East is left when you look up at the sky.
 */
const CYGNUS: [east: number, north: number, size: number][] = [
  [0, 0, 0], // Albireo itself, drawn as the gold star
  [5.1, 7.1, 1.5], // Eta
  [10, 12.3, 2.6], // Sadr
  [14, 17.3, 3.4], // Deneb
  [15, 6, 2.4], // Gienah
  [20.7, 2.2, 1.8], // Zeta
  [2.8, 17.1, 2.2], // Fawaris
  [-0.2, 23.7, 1.6], // Iota
  [-2.4, 25.4, 1.5], // Kappa
];
const LINES = [
  [0, 1],
  [1, 2],
  [2, 3],
  [2, 4],
  [4, 5],
  [2, 6],
  [6, 7],
  [7, 8],
];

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
    const fg = css.getPropertyValue("--fg");
    // Dust with real orbits. It belongs to this window, like the shock waves.
    const many = Math.round(Math.min(900, 260 + c.clientWidth * 0.45));
    const dust = Array.from({ length: many }, () => ({ x: NaN, y: 0, vx: 0, vy: 0 }));
    const waves: { x: number; y: number; at: number }[] = [];
    let before = 0;
    const born = performance.now() / 1000;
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
    // A press that stays in place sets off a wave. A swipe only moves the star or scrolls the page.
    let press = { x: 0, y: 0 };
    const down = (e: PointerEvent) => {
      press = { x: e.clientX, y: e.clientY };
      move(e);
    };
    const tap = (e: MouseEvent) => {
      if (reduce || Math.hypot(e.clientX - press.x, e.clientY - press.y) > 12) return;
      const r = c.getBoundingClientRect();
      waves.push({ x: e.clientX - r.left, y: e.clientY - r.top, at: performance.now() / 1000 });
      if (waves.length > 4) waves.shift();
    };
    const bye = () => channel?.postMessage({ id: me.id, bye: true } satisfies Hello);
    c.addEventListener("pointermove", move);
    c.addEventListener("pointerdown", down);
    c.addEventListener("click", tap);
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
      // The faint dots of empty space go straight to the canvas. One path of thousands is much slower.
      ctx.fillStyle = fg;
      ctx.globalAlpha = 0.24;
      const paths = inks.map(() => new Path2D());
      const sky = new Path2D();
      const dt = before ? Math.min(0.033, now - before) : 0;
      before = now;
      while (waves.length && now - waves[0].at > WAVE.life) waves.shift();
      const rings = waves.map((q) => ({ x: q.x, y: q.y, r: (now - q.at) * WAVE.speed, power: 1 - (now - q.at) / WAVE.life }));
      // A touch larger on a phone, where they would vanish.
      const more = o.w < 640 ? 0.25 : 0;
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
          // Space itself: every dot leans toward the stars and rides on the waves.
          let px = x;
          let py = y;
          let lift = 0;
          for (const s of lit) {
            const dx = s.x - x;
            const dy = s.y - y;
            const d = Math.hypot(dx, dy) + 1;
            const bend = Math.min(d * 0.45, (s.r * s.r * 0.34) / d);
            px += (dx / d) * bend;
            py += (dy / d) * bend;
          }
          for (const q of rings) {
            const dx = x - q.x;
            const dy = y - q.y;
            const d = Math.hypot(dx, dy) + 1;
            const edge = 1 - Math.abs(d - q.r) / WAVE.band;
            if (edge <= 0) continue;
            px += (dx / d) * edge * 24 * q.power;
            py += (dy / d) * edge * 24 * q.power;
            lift = Math.max(lift, edge * q.power);
          }
          if (sum < 0.05) {
            const size = 0.75 + lift * 3;
            if (lift > 0.08) paths[Math.round(((x + y * 0.4) / (o.w + o.h * 0.4)) * (SHADES - 1)) % SHADES].rect(px - size / 2, py - size / 2, size, size);
            else ctx.fillRect(px - size / 2, py - size / 2, size + more, size + more);
            continue;
          }
          const size = Math.sqrt(Math.min(1, sum + lift * 0.3)) * CELL * 0.52;
          const path = paths[Math.round((cold / sum) * (SHADES - 1))];
          path.moveTo(px + size, py);
          path.arc(px, py, size, 0, Math.PI * 2);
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
      // The swan, with the gold star of this window as its beak.
      const beak = lit[stars.findIndex((s) => s.id === me.id)];
      // On a wide screen it has turned with the sky, so it reaches past the glow. It is as large as fits.
      const tilt = o.w > o.h ? 0.7 : 0;
      const turned = CYGNUS.map(([east, north]) => [-east * Math.cos(tilt) - north * Math.sin(tilt), -north * Math.cos(tilt) + east * Math.sin(tilt)] as const);
      const degree = Math.max(4, Math.min(...turned.map(([tx, ty]) => Math.min(tx < 0 ? (beak.x - 14) / -tx : Infinity, ty < 0 ? (beak.y - 84) / -ty : Infinity))));
      const at = turned.map(([tx, ty]) => [beak.x + tx * degree, beak.y + ty * degree] as const);
      LINES.forEach(([from, to], i) => {
        const [ax, ay] = at[from];
        const [bx, by] = at[to];
        const steps = Math.floor(Math.hypot(bx - ax, by - ay) / 7);
        const shown = reduce ? 1 : Math.max(0, Math.min(1, (now - born) * 0.9 - 0.4 - i * 0.22));
        for (let k = 1; k < steps * shown; k++) {
          const p = k / steps;
          sky.rect(ax + (bx - ax) * p - 0.7, ay + (by - ay) * p - 0.7, 1.4, 1.4);
        }
      });
      CYGNUS.forEach(([, , size], i) => {
        if (!size) return;
        const [sx, sy] = at[i];
        const r = size * (1 + (reduce ? 0 : 0.25 * Math.sin(time * 2.1 + i * 1.7)));
        sky.moveTo(sx + r, sy);
        sky.arc(sx, sy, r, 0, Math.PI * 2);
        // Four rays, so a star of the constellation never looks like dust.
        sky.rect(sx - r * 2.6, sy - 0.5, r * 5.2, 1);
        sky.rect(sx - 0.5, sy - r * 2.6, 1, r * 5.2);
      });
      for (const [i, m] of dust.entries()) {
        const far = Number.isNaN(m.x) || m.x < -160 || m.y < -160 || m.x > o.w + 160 || m.y > o.h + 160;
        let near = lit[0];
        let close = Infinity;
        if (!far) {
          for (const s of lit) {
            const dx = s.x - m.x;
            const dy = s.y - m.y;
            const d = Math.hypot(dx, dy) + 1;
            const pull = (s.r * s.r * 260) / (d * d + 900);
            m.vx += (dx / d) * pull * dt;
            m.vy += (dy / d) * pull * dt;
            if (d / s.r < close) {
              close = d / s.r;
              near = s;
            }
          }
          for (const q of rings) {
            const dx = m.x - q.x;
            const dy = m.y - q.y;
            const d = Math.hypot(dx, dy) + 1;
            const edge = 1 - Math.abs(d - q.r) / WAVE.band;
            if (edge <= 0) continue;
            m.vx += (dx / d) * edge * 1900 * q.power * dt;
            m.vy += (dy / d) * edge * 1900 * q.power * dt;
          }
          m.x += m.vx * dt;
          m.y += m.vy * dt;
        }
        if (far || close < 0.62) {
          // Swallowed or lost: a new grain starts on an orbit around one of the stars.
          const s = lit[i % lit.length];
          const a = Math.random() * Math.PI * 2;
          const d = s.r * (1.7 + Math.random() * 3.4);
          const v = Math.sqrt((s.r * s.r * 260 * d) / (d * d + 900)) * (0.8 + Math.random() * 0.4);
          Object.assign(m, { x: s.x + Math.cos(a) * d, y: s.y + Math.sin(a) * d, vx: -Math.sin(a) * v, vy: Math.cos(a) * v });
          continue;
        }
        const path = paths[near.blue ? SHADES - 1 : 0];
        // Fast grains leave a streak along their way.
        const run = reduce ? 0 : 0.028;
        const size = 1 + (i % 3) * 0.45;
        const nx = -m.vy;
        const ny = m.vx;
        const k = size / 2 / (Math.hypot(nx, ny) || 1);
        path.moveTo(m.x + nx * k, m.y + ny * k);
        path.lineTo(m.x - nx * k, m.y - ny * k);
        path.lineTo(m.x - m.vx * run - nx * k, m.y - m.vy * run - ny * k);
        path.lineTo(m.x - m.vx * run + nx * k, m.y - m.vy * run + ny * k);
        // Left open on purpose: fill closes it, and closePath gets very slow on a path with thousands of parts.
      }
      ctx.globalAlpha = 1;
      paths.forEach((path, i) => {
        ctx.fillStyle = inks[i];
        ctx.fill(path);
      });
      ctx.fillStyle = fg;
      ctx.globalAlpha = 0.85;
      ctx.fill(sky);
      ctx.globalAlpha = 1;
    });

    return () => {
      stop();
      bye();
      channel?.close();
      window.clearInterval(beat);
      c.removeEventListener("pointermove", move);
      c.removeEventListener("pointerdown", down);
      c.removeEventListener("click", tap);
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
        aria-label="A gold star and a blue star joined by a stream of light, circled by dust, with the constellation Cygnus behind them"
        className="absolute inset-0 size-full touch-pan-y"
      />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-bg via-bg/80 to-transparent px-5 pb-8 pt-20 md:px-10 md:pb-12">
        <h1 id="twin" className="font-display text-[clamp(2.2rem,6vw,5rem)] leading-none">
          Twin stars
        </h1>
        <p role="status" className="mt-4 max-w-[46ch] leading-relaxed text-fg/85">
          {linked
            ? `${windows} windows are connected. Drag one across your screen and the light follows.`
            : "Lead the blue star through the dust, and tap to send a shock wave."}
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
