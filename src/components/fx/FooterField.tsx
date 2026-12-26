"use client";

import { useEffect, useRef, type RefObject } from "react";
import { usePathname } from "next/navigation";
import { Boat, Cube, Desktop, FileText, FilmStrip, Flask, GameController, HandWaving, House, Lamp, ShootingStar, Sparkle, Watch, type Icon } from "@phosphor-icons/react";
import { chance, paintWord, sampleGrains } from "@/lib/grains";
import { useReducedMotion } from "@/lib/motion";
import { loopInView } from "@/lib/print";

/** What the grains of the name turn into on each page. */
const EMBLEMS: Record<string, Icon> = {
  "/": ShootingStar,
  "/websites": Desktop,
  "/watch-faces": Watch,
  "/3d-worlds": Cube,
  "/games": GameController,
  "/village": House,
  "/canal-town": Boat,
  "/desk": Lamp,
  "/lab": Flask,
  "/about": HandWaving,
  "/cv": FileText,
  "/twin": Sparkle,
};

const NAME_SECONDS = 5.5;
const EMBLEM_SECONDS = 4;
const DUST = 110;
const REACH = 95;

/**
 * The name at the foot of every page, made of loose grains. It falls together when the footer comes into
 * view, moves out of the way of a pointer, and now and then becomes a row of the thing its page is about.
 * Two lights, one gold and one blue, travel along it: the double star the name comes from.
 */
export function FooterField({ slot }: { slot: RefObject<HTMLDivElement | null> }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const icon = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();
  const path = usePathname();
  const Emblem = EMBLEMS[path] ?? FilmStrip;

  useEffect(() => {
    const c = canvas.current;
    const ctx = c?.getContext("2d");
    const foot = c?.parentElement;
    const place = slot.current;
    if (!c || !ctx || !foot || !place) return;
    const css = getComputedStyle(c);
    const shape = [...(icon.current?.querySelectorAll("path") ?? [])].map((p) => p.getAttribute("d") ?? "").join(" ");

    let w = 0;
    let h = 0;
    let top = 0;
    let left = 0;
    let tall = 0;
    let wide = 0;
    let n = 0;
    let grains = 0;
    let tile = 1;
    let dot = 2;
    let x = new Float32Array(0);
    let y = x;
    let vx = x;
    let vy = x;
    let name = x;
    let emblem = x;
    /** Seconds since the footer came into view. Below zero it has not been seen yet. */
    let age = 0;
    let last = -1;
    let calm = 0;
    const pointer = { x: -9999, y: -9999, in: false };
    const waves: { x: number; y: number; age: number }[] = [];
    let ink = { fg: "", gold: "", blue: "", until: 0 };

    const scatter = () => {
      for (let i = 0; i < n; i++) {
        x[i] = chance(i, 1) * w;
        y[i] = top - chance(i, 2) * h * 1.1;
        vx[i] = vy[i] = 0;
      }
      age = 0;
    };
    const build = () => {
      w = foot.clientWidth;
      h = foot.clientHeight;
      top = place.offsetTop;
      const pad = parseFloat(getComputedStyle(place).paddingLeft);
      left = place.offsetLeft + pad;
      wide = place.clientWidth - pad * 2;
      tall = place.clientHeight;
      if (!wide || !tall) return;
      const step = Math.max(3.4, Math.min(7.5, wide / 118));
      dot = step * 0.4;
      name = sampleGrains(wide, tall, step, (g) => paintWord(g, "Albireo", css.fontFamily, wide, tall, "left"));
      const many = Math.max(2, Math.floor(wide / (tall * 1.12)));
      tile = wide / many;
      const one = Math.min(tile, tall);
      emblem = sampleGrains(wide, tall, step, (g) => {
        const p = new Path2D(shape);
        for (let k = 0; k < many; k++) {
          g.save();
          g.translate(tile * k + (tile - one) / 2, (tall - one) / 2);
          g.scale(one / 256, one / 256);
          g.fill(p);
          g.restore();
        }
      });
      // Both pictures share the grains. Whatever one of them does not need floats around as dust.
      grains = Math.max(name.length, emblem.length) / 2;
      n = grains + DUST;
      x = new Float32Array(n);
      y = new Float32Array(n);
      vx = new Float32Array(n);
      vy = new Float32Array(n);
      scatter();
      if (reduce) draw(0, 0);
    };

    const draw = (time: number, dt: number) => {
      const dpr = Math.min(1.5, window.devicePixelRatio || 1);
      const cw = Math.round(w * dpr);
      const ch = Math.round(h * dpr);
      if (c.width !== cw) c.width = cw;
      if (c.height !== ch) c.height = ch;
      // The footer stays while pages and their colours change around it.
      if (time > ink.until || !ink.fg) ink = { fg: css.getPropertyValue("--fg"), gold: css.getPropertyValue("--gold"), blue: css.getPropertyValue("--blue"), until: time + 0.5 };
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      age += dt;
      calm = pointer.in ? 0 : calm + dt;
      const beat = (age - 2) % (NAME_SECONDS + EMBLEM_SECONDS);
      const asEmblem = !reduce && age > 2 && beat > NAME_SECONDS && calm > 1.5;
      const goal = asEmblem ? emblem : name;
      const other = asEmblem ? name : emblem;
      const count = goal.length / 2;
      const spare = other.length / 2;
      const swing = time * 0.5;
      const suns = [
        { x: left + wide * (0.5 + 0.52 * Math.sin(swing)), y: top + tall * (0.5 + 0.35 * Math.cos(swing * 1.7)) },
        { x: left + wide * (0.5 - 0.52 * Math.sin(swing * 0.83 + 0.6)), y: top + tall * (0.5 - 0.35 * Math.cos(swing * 1.3)) },
      ];
      const glow = Math.max(60, tall * 0.62);
      for (const wave of waves) wave.age += dt;
      while (waves.length && waves[0].age > 1.1) waves.shift();
      const damp = Math.exp(-dt * 5.2);
      const paths = [new Path2D(), new Path2D(), new Path2D(), new Path2D()];
      for (let i = 0; i < n; i++) {
        const loose = i >= grains || i >= count;
        let hx: number;
        let hy: number;
        if (loose) {
          hx = ((chance(i, 3) * w + time * (4 + chance(i, 4) * 9)) % (w + 20)) - 10;
          hy = chance(i, 5) * h + Math.sin(time * 0.4 + i) * 12;
        } else {
          hx = left + goal[i * 2];
          hy = top + goal[i * 2 + 1];
          // The row of things hops like a wave in a stadium.
          if (asEmblem) hy -= Math.max(0, Math.sin(time * 3.4 - Math.floor(goal[i * 2] / tile) * 0.9)) ** 3 * tall * 0.16;
          else if (!reduce) hy += Math.sin(goal[i * 2] * 0.011 - time * 1.6) * tall * 0.025;
        }
        if (reduce) {
          x[i] = hx;
          y[i] = hy;
        } else if (age > chance(i, 6) * 0.9) {
          const pull = loose ? 5 : 46 + chance(i, 7) * 30;
          vx[i] += (hx - x[i]) * pull * dt;
          vy[i] += (hy - y[i]) * pull * dt;
          const dx = x[i] - pointer.x;
          const dy = y[i] - pointer.y;
          const d = Math.hypot(dx, dy);
          if (d < REACH) {
            const push = (1 - d / REACH) * 5200 * dt;
            vx[i] += (dx / (d + 1)) * push - (dy / (d + 1)) * push * 0.55;
            vy[i] += (dy / (d + 1)) * push + (dx / (d + 1)) * push * 0.55;
          }
          for (const wave of waves) {
            const ax = x[i] - wave.x;
            const ay = y[i] - wave.y;
            const away = Math.hypot(ax, ay) + 1;
            const edge = Math.abs(away - wave.age * 900);
            if (edge > 70) continue;
            const kick = (1 - edge / 70) * 11000 * (1 - wave.age / 1.1) * dt;
            vx[i] += (ax / away) * kick;
            vy[i] += (ay / away) * kick - kick * 0.35;
          }
          vx[i] *= damp;
          vy[i] *= damp;
          x[i] += vx[i] * dt;
          y[i] += vy[i] * dt;
        }
        if (y[i] < -6 || y[i] > h + 6) continue;
        const warm = Math.hypot(x[i] - suns[0].x, y[i] - suns[0].y);
        const cold = Math.hypot(x[i] - suns[1].x, y[i] - suns[1].y);
        const near = Math.max(0, 1 - Math.min(warm, cold) / glow);
        const r = loose ? (i < spare ? dot * 0.42 : dot * 0.6) : dot * (0.78 + near * 0.5);
        const path = paths[loose ? 0 : near < 0.12 ? 1 : warm < cold ? 2 : 3];
        path.moveTo(x[i] + r, y[i]);
        path.arc(x[i], y[i], r, 0, Math.PI * 2);
      }
      [ink.fg, ink.fg, ink.gold, ink.blue].forEach((colour, i) => {
        ctx.globalAlpha = [0.28, 0.62, 1, 1][i];
        ctx.fillStyle = colour;
        ctx.fill(paths[i]);
      });
    };

    const size = new ResizeObserver(() => {
      if (foot.clientWidth !== w || foot.clientHeight !== h) build();
    });
    size.observe(foot);
    build();
    let gone = false;
    document.fonts?.ready.then(() => !gone && build());

    const stop = loopInView(place, (time, dt) => {
      // Back after a while away: let it fall together again.
      if (!reduce && last > 0 && time - last > 4) scatter();
      last = time;
      draw(time, reduce ? 0 : dt);
    });
    const at = (e: PointerEvent) => {
      const r = foot.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const move = (e: PointerEvent) => Object.assign(pointer, at(e), { in: true });
    const out = () => Object.assign(pointer, { x: -9999, y: -9999, in: false });
    const down = (e: PointerEvent) => {
      if (reduce || (e.target as Element).closest("a, button")) return;
      waves.push({ ...at(e), age: 0 });
    };
    const lift = (e: PointerEvent) => e.pointerType !== "mouse" && out();
    foot.addEventListener("pointermove", move);
    foot.addEventListener("pointerleave", out);
    foot.addEventListener("pointercancel", out);
    foot.addEventListener("pointerup", lift);
    foot.addEventListener("pointerdown", down);
    return () => {
      gone = true;
      stop();
      size.disconnect();
      foot.removeEventListener("pointermove", move);
      foot.removeEventListener("pointerleave", out);
      foot.removeEventListener("pointercancel", out);
      foot.removeEventListener("pointerup", lift);
      foot.removeEventListener("pointerdown", down);
    };
  }, [slot, reduce, path]);

  return (
    <>
      <canvas ref={canvas} aria-hidden className="pointer-events-none absolute inset-0 size-full font-sans" />
      <span ref={icon} aria-hidden className="hidden">
        <Emblem weight="fill" />
      </span>
    </>
  );
}

/** The space that the name fills, between the links and the last line of the footer. */
export function FooterName() {
  const slot = useRef<HTMLDivElement>(null);
  return (
    <>
      <FooterField slot={slot} />
      <div ref={slot} aria-hidden className="mx-auto mt-12 h-[clamp(9.5rem,23vw,20rem)] max-w-[1400px] px-5 md:mt-16 md:px-10" />
    </>
  );
}
