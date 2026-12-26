"use client";

import { useEffect, useRef } from "react";
import { chance, paintWord, sampleGrains } from "@/lib/grains";
import { useReducedMotion } from "@/lib/motion";
import { loopInView } from "@/lib/print";

/** The tools of this page, in the order in which the page shows them. */
const ACTS = ["sand", "keys", "print", "letters", "formula", "loop"] as const;
const SECONDS = 4.6;
const CHARS = "#%@*+=&$";
const COLUMNS = 16;
const REACH = 110;

/**
 * The title of the lab, made of grains that go through every tool below: they pour like sand, jump like
 * keys, print as dots, turn into letters, follow a formula and play a loop. It shows what the page is for
 * before anything has to be read.
 */
export function LabTitle() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    const c = canvas.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    const css = getComputedStyle(c);
    const fg = css.getPropertyValue("--fg");
    const hot = css.getPropertyValue("--gold");
    const mono = css.getPropertyValue("--font-data") || "monospace";

    let w = 0;
    let h = 0;
    let n = 0;
    let step = 6;
    let home = new Float32Array(0);
    /** Where each grain lies once the title has poured down. */
    let pile = home;
    let x = home;
    let y = home;
    let vx = home;
    let vy = home;
    let letter = new Uint8Array(0);
    let glyphs: HTMLCanvasElement | null = null;
    let t = 0;
    let act = -1;
    let beat = -1;
    const lit = [0, 0, 0];
    const pointer = { x: -9999, y: -9999 };
    const bursts: { x: number; y: number }[] = [];

    /** Letters drawn once, white on the first row and in the page colour on the second. */
    const sheet = () => {
      const size = Math.ceil(step * 1.5 * 2);
      const g = document.createElement("canvas");
      g.width = size * CHARS.length;
      g.height = size * 2;
      const p = g.getContext("2d")!;
      p.font = `700 ${size * 0.92}px ${mono}, monospace`;
      p.textAlign = "center";
      p.textBaseline = "middle";
      [fg, hot].forEach((colour, row) => {
        p.fillStyle = colour;
        [...CHARS].forEach((k, i) => p.fillText(k, (i + 0.5) * size, (row + 0.5) * size));
      });
      return g;
    };

    const build = () => {
      w = c.clientWidth;
      h = c.clientHeight;
      if (!w || !h) return;
      const narrow = w < 768;
      const pad = narrow ? 20 : Math.max(40, (w - 1400) / 2 + 40);
      const boxW = w - pad * 2;
      const boxH = h * (narrow ? 0.46 : 0.68);
      const topY = narrow ? h * 0.24 : h * 0.12;
      step = narrow ? 5 : Math.max(6.5, Math.min(9, boxW / 165));
      const raw = sampleGrains(boxW, boxH, step, (g) => paintWord(g, "Lab", css.fontFamily, boxW, boxH, "left"));
      n = raw.length / 2;
      home = raw.map((v, i) => v + (i % 2 ? topY : pad));
      x = new Float32Array(n);
      y = new Float32Array(n);
      vx = new Float32Array(n);
      vy = new Float32Array(n);
      letter = new Uint8Array(n);
      // Which letter a grain belongs to: the empty columns between the letters tell.
      const cols = Math.ceil(boxW / step);
      const used = new Uint8Array(cols);
      for (let i = 0; i < n; i++) used[Math.floor(raw[i * 2] / step)] = 1;
      const of = new Uint8Array(cols);
      for (let k = 1, at = 0; k < cols; k++) {
        if (used[k] && !used[k - 1] && k > 1 && used.subarray(0, k).includes(1)) at = Math.min(2, at + 1);
        of[k] = at;
      }
      for (let i = 0; i < n; i++) letter[i] = of[Math.floor(raw[i * 2] / step)];

      // Grains drop from the lowest row up. A heap that gets too steep slides to the side.
      const wide = Math.ceil(w / step);
      const height = new Uint16Array(wide);
      pile = new Float32Array(n * 2);
      const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => home[b * 2 + 1] - home[a * 2 + 1]);
      for (const i of order) {
        let k = Math.min(wide - 1, Math.max(0, Math.floor(home[i * 2] / step + (chance(i) - 0.5) * 12)));
        for (let tries = 0; tries < 200; tries++) {
          const l = k > 0 ? height[k - 1] : Infinity;
          const r = k < wide - 1 ? height[k + 1] : Infinity;
          if (Math.min(l, r) >= height[k]) break;
          k += l < r || (l === r && chance(i, tries) < 0.5) ? -1 : 1;
        }
        pile[i * 2] = (k + 0.5) * step;
        pile[i * 2 + 1] = h - (height[k]++ + 0.5) * step;
      }
      for (let i = 0; i < n; i++) {
        x[i] = home[i * 2];
        y[i] = reduce ? home[i * 2 + 1] : home[i * 2 + 1] - h * (0.6 + chance(i, 2) * 0.7);
      }
      glyphs = sheet();
      t = 0;
      act = -1;
      if (reduce) draw(0);
    };

    const draw = (dt: number) => {
      const dpr = Math.min(1.5, window.devicePixelRatio || 1);
      const cw = Math.round(w * dpr);
      const ch = Math.round(h * dpr);
      if (c.width !== cw) c.width = cw;
      if (c.height !== ch) c.height = ch;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      if (!n) return;
      t += dt;
      // The title comes together first and stands still for a moment, so it can be read.
      const show = t - 2.6;
      const now = show < 0 ? -1 : Math.floor(show / SECONDS) % ACTS.length;
      const p = show < 0 ? 0 : (show % SECONDS) / SECONDS;
      const sec = p * SECONDS;
      if (now !== act) {
        act = now;
        beat = -1;
      }
      const name = reduce ? "print" : ACTS[now];
      for (let k = 0; k < 3; k++) lit[k] = Math.max(0, lit[k] - dt * 3.2);
      let hop = -1;
      if (name === "keys" && Math.floor(sec / 0.36) !== beat && p < 0.88) {
        beat = Math.floor(sec / 0.36);
        hop = [0, 1, 2, 1, 0, 2, 0, 1, 2, 2, 1, 0, 2][beat % 13];
        lit[hop] = 1;
      }
      const play = name === "loop" ? Math.floor(sec / 0.14) % COLUMNS : -1;
      const damp = Math.exp(-dt * 6);
      const x0 = home[0];
      const left = Math.min(x0, w * 0.05);
      const span = w - left * 2;
      const box = step * 1.5;
      const cells = glyphs!.height / 2;
      const plain = new Path2D();
      const bright = new Path2D();
      for (let i = 0; i < n; i++) {
        let gx = home[i * 2];
        let gy = home[i * 2 + 1];
        let size = step * 0.42;
        let warm = false;
        const pouring = name === "sand" && p < 0.72;
        if (name === "keys") {
          warm = lit[letter[i]] > 0.05;
          size *= 1 + lit[letter[i]] * 0.35;
          if (letter[i] === hop) vy[i] -= 720 + chance(i) * 320;
        } else if (name === "print") {
          const lamp = reduce ? 0.35 : p * 1.7 - 0.35;
          const far = Math.abs((gx - left) / span - (gy / h) * 0.3 + 0.15 - lamp);
          size = step * (0.16 + 0.44 * Math.exp(-far * far * 22));
          warm = far < 0.1;
        } else if (name === "formula") {
          const on = Math.min(1, sec, SECONDS - sec);
          const v = Math.sin(gx * 0.018 + sec * 4) + Math.sin(gy * 0.03 - sec * 3 + gx * 0.006);
          gy += v * step * 4.5 * on;
          gx += Math.cos(gy * 0.02 + sec * 2.4) * step * 2.4 * on;
          size *= 0.75 + 0.35 * v;
          warm = v > 1.1;
        } else if (name === "loop") {
          const col = Math.floor(((gx - left) / span) * COLUMNS);
          warm = col === play;
          if (warm) {
            size *= 1.5;
            gy -= step * 2.2;
          }
        } else if (name === "letters") warm = chance(i, Math.floor(sec * 5)) > 0.86;

        if (reduce) {
          x[i] = gx;
          y[i] = gy;
        } else if (pouring) {
          const wait = chance(i, 1) * 0.35 + (1 - gy / h) * 0.9;
          const [px, py] = [pile[i * 2], pile[i * 2 + 1]];
          if (sec > wait) {
            vy[i] += 1500 * dt;
            x[i] += (px - x[i]) * Math.min(1, dt * 3.2);
            y[i] += vy[i] * dt;
            if (y[i] > py) {
              y[i] = py;
              vy[i] *= -0.18;
              warm = sec - wait < 1.1;
            } else warm = true;
          }
          vx[i] *= damp;
        } else {
          const stiff = 60 + chance(i, 4) * 34;
          vx[i] += (gx - x[i]) * stiff * dt;
          vy[i] += (gy - y[i]) * stiff * dt;
          vx[i] *= damp;
          vy[i] *= damp;
          y[i] += vy[i] * dt;
        }
        if (!reduce) {
          const dx = x[i] - pointer.x;
          const dy = y[i] - pointer.y;
          const d = Math.hypot(dx, dy) + 1;
          if (d < REACH) {
            const push = (1 - d / REACH) * 6200 * dt;
            vx[i] += (dx / d) * push;
            vy[i] += (dy / d) * push;
          }
          for (const b of bursts) {
            const ax = x[i] - b.x;
            const ay = y[i] - b.y;
            const away = Math.hypot(ax, ay) + 1;
            const kick = 1500 * Math.exp(-away / 170);
            vx[i] += (ax / away) * kick;
            vy[i] += (ay / away) * kick - kick * 0.4;
          }
          x[i] += vx[i] * dt;
        }
        if (name === "letters") {
          const k = Math.floor(chance(i, Math.floor(sec * 4 + chance(i, 9))) * CHARS.length);
          ctx.drawImage(glyphs!, k * cells, warm ? cells : 0, cells, cells, x[i] - box / 2, y[i] - box / 2, box, box);
          continue;
        }
        const path = warm ? bright : plain;
        if (name === "sand") path.rect(x[i] - step * 0.42, y[i] - step * 0.42, step * 0.84, step * 0.84);
        else if (size > 0.3) {
          path.moveTo(x[i] + size, y[i]);
          path.arc(x[i], y[i], size, 0, Math.PI * 2);
        }
      }
      bursts.length = 0;
      ctx.fillStyle = fg;
      ctx.fill(plain);
      ctx.fillStyle = hot;
      ctx.fill(bright);
    };

    const size = new ResizeObserver(() => {
      if (c.clientWidth !== w || Math.abs(c.clientHeight - h) > 90) build();
    });
    size.observe(c);
    build();
    let gone = false;
    document.fonts?.ready.then(() => !gone && build());
    const stop = loopInView(c, (_, dt) => !reduce && draw(Math.min(dt, 0.04)));

    const at = (e: PointerEvent) => {
      const r = c.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const move = (e: PointerEvent) => Object.assign(pointer, at(e));
    const out = () => Object.assign(pointer, { x: -9999, y: -9999 });
    const down = (e: PointerEvent) => bursts.push(at(e));
    const lift = (e: PointerEvent) => e.pointerType !== "mouse" && out();
    c.addEventListener("pointermove", move);
    c.addEventListener("pointerleave", out);
    c.addEventListener("pointercancel", out);
    c.addEventListener("pointerup", lift);
    c.addEventListener("pointerdown", down);
    return () => {
      gone = true;
      stop();
      size.disconnect();
      c.removeEventListener("pointermove", move);
      c.removeEventListener("pointerleave", out);
      c.removeEventListener("pointercancel", out);
      c.removeEventListener("pointerup", lift);
      c.removeEventListener("pointerdown", down);
    };
  }, [reduce]);

  return <canvas ref={canvas} aria-hidden className="mb-6 block min-h-0 w-full flex-1 touch-pan-y font-sans" />;
}
