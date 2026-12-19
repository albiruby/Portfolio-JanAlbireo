"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "@/lib/motion";
import { loopInView, sizeCanvas } from "@/lib/print";
import { Bar } from "./Bar";

/** The arena is 400 units wide whatever its size on screen. */
const SIZE = 400;
const WALL = 14;
type Phase = "demo" | "play" | "over";
type Dot = { x: number; y: number };
type Foe = Dot & { vx: number; vy: number; spin: number };
type Spark = Dot & { vx: number; vy: number; life: number };

const KEY: Record<string, [number, number]> = {
  ArrowUp: [0, -1],
  KeyW: [0, -1],
  ArrowDown: [0, 1],
  KeyS: [0, 1],
  ArrowLeft: [-1, 0],
  KeyA: [-1, 0],
  ArrowRight: [1, 0],
  KeyD: [1, 0],
};

const random = (a: number, b: number) => a + Math.random() * (b - a);
const gap = (a: Dot, b: Dot) => Math.hypot(a.x - b.x, a.y - b.y);
const spot = (): Dot => ({ x: random(40, SIZE - 40), y: random(40, SIZE - 40) });
const away = (from: Dot, far: number): Dot => {
  let p = spot();
  for (let i = 0; i < 20 && gap(p, from) < far; i++) p = spot();
  return p;
};

/** Collect the stars, dodge the hunters. It plays itself until someone takes over. */
export function GameDemo({ active }: { active: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const score = useRef<HTMLSpanElement>(null);
  const start = useRef<() => void>(() => {});
  const [phase, setPhase] = useState<Phase>("demo");
  const [result, setResult] = useState({ last: 0, best: 0 });
  const reduce = useReducedMotion();

  useEffect(() => {
    const c = canvas.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx || !active) return;
    const css = getComputedStyle(c);
    const ink = (name: string) => css.getPropertyValue(name).trim();
    const fg = ink("--fg");
    const muted = ink("--muted");
    const gold = ink("--gold");

    let now: Phase = "demo";
    let points = 0;
    let idle = 0;
    let target: Dot | null = null;
    const keys = new Set<string>();
    const ship = { x: 200, y: 220, vx: 0, vy: 0, a: -Math.PI / 2 };
    let stars: Dot[] = [];
    let foes: Foe[] = [];
    let sparks: Spark[] = [];
    let trail: Dot[] = [];

    const setScore = (n: number) => {
      points = n;
      if (score.current) score.current.textContent = String(n);
    };
    const addFoe = () => foes.push({ ...away(ship, 170), vx: 0, vy: 0, spin: random(0, 6) });
    const reset = (to: Phase) => {
      now = to;
      setPhase(to);
      idle = 0;
      setScore(0);
      foes = [];
      trail = [];
      stars = [away(ship, 60), away(ship, 60), away(ship, 60)];
      addFoe();
    };
    const burst = (at: Dot, n: number) => {
      for (let i = 0; i < n; i++) sparks.push({ x: at.x, y: at.y, vx: random(-130, 130), vy: random(-130, 130), life: random(0.3, 0.7) });
    };

    /** The stand-in player: head for the nearest star, lean away from close hunters. */
    const autopilot = () => {
      const star = stars.reduce((a, b) => (gap(a, ship) < gap(b, ship) ? a : b));
      const d = gap(star, ship) || 1;
      let dx = (star.x - ship.x) / d;
      let dy = (star.y - ship.y) / d;
      for (const f of foes) {
        const r = gap(f, ship) || 1;
        if (r > 110) continue;
        const push = ((110 - r) / 110) * 3;
        dx += ((ship.x - f.x) / r) * push;
        dy += ((ship.y - f.y) / r) * push;
      }
      return [dx, dy];
    };

    const steer = () => {
      if (keys.size) {
        idle = 0;
        let x = 0;
        let y = 0;
        for (const k of keys) {
          x += KEY[k][0];
          y += KEY[k][1];
        }
        return [x, y];
      }
      if (target) return [(target.x - ship.x) / 34, (target.y - ship.y) / 34];
      return now === "demo" ? autopilot() : [0, 0];
    };

    const update = (dt: number) => {
      sparks = sparks.filter((s) => (s.life -= dt) > 0);
      for (const s of sparks) {
        s.x += s.vx * dt;
        s.y += s.vy * dt;
      }
      if (now === "over") return;
      idle += dt;
      if (now === "play" && idle > 6) {
        target = null;
        reset("demo");
      }
      let [dx, dy] = steer();
      const push = Math.hypot(dx, dy);
      if (push > 1) {
        dx /= push;
        dy /= push;
      }
      const drag = Math.exp(-dt * 4.2);
      ship.vx = (ship.vx + dx * 1050 * dt) * drag;
      ship.vy = (ship.vy + dy * 1050 * dt) * drag;
      ship.x = Math.min(SIZE - WALL, Math.max(WALL, ship.x + ship.vx * dt));
      ship.y = Math.min(SIZE - WALL, Math.max(WALL, ship.y + ship.vy * dt));
      if (Math.hypot(ship.vx, ship.vy) > 12) ship.a = Math.atan2(ship.vy, ship.vx);
      trail.push({ x: ship.x, y: ship.y });
      if (trail.length > 16) trail.shift();

      stars.forEach((s, i) => {
        if (gap(s, ship) > 20) return;
        burst(s, 10);
        stars[i] = away(ship, 90);
        setScore(points + 1);
        if (points % 4 === 0 && foes.length < 5) addFoe();
      });
      const pace = 52 + Math.min(points, 20) * 3;
      const turn = Math.min(1, dt * 1.6);
      for (const f of foes) {
        const r = gap(f, ship) || 1;
        f.vx += (((ship.x - f.x) / r) * pace - f.vx) * turn;
        f.vy += (((ship.y - f.y) / r) * pace - f.vy) * turn;
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        f.spin += dt * 2.4;
        if (r > 17) continue;
        burst(ship, 26);
        if (now === "demo") {
          reset("demo");
          return;
        }
        now = "over";
        keys.clear();
        target = null;
        const last = points;
        setPhase("over");
        setResult((b) => ({ last, best: Math.max(b.best, last) }));
        return;
      }
    };

    const draw = (time: number) => {
      const dpr = sizeCanvas(c, 2);
      const k = (c.clientWidth * dpr) / SIZE;
      ctx.setTransform(k, 0, 0, k, 0, 0);
      ctx.clearRect(0, 0, SIZE, SIZE);
      ctx.fillStyle = muted;
      ctx.globalAlpha = 0.28;
      for (let x = 20; x < SIZE; x += 24) for (let y = 20; y < SIZE; y += 24) ctx.fillRect(x, y, 1.4, 1.4);
      ctx.fillStyle = fg;
      trail.forEach((t, i) => {
        ctx.globalAlpha = (i / trail.length) * 0.4;
        ctx.fillRect(t.x - 1.5, t.y - 1.5, 3, 3);
      });
      ctx.globalAlpha = 1;
      // Stars are small clusters of dots, like the display type.
      ctx.fillStyle = gold;
      stars.forEach((s, i) => {
        const r = 5 + (reduce ? 0 : Math.sin(time * 4 + i * 2) * 0.8);
        for (const [x, y] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) {
          ctx.beginPath();
          ctx.arc(s.x + x, s.y + y, 2.3, 0, 7);
          ctx.fill();
        }
      });
      ctx.strokeStyle = muted;
      ctx.lineWidth = 2;
      for (const f of foes) {
        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.rotate(f.spin);
        ctx.strokeRect(-7, -7, 14, 14);
        ctx.restore();
      }
      ctx.fillStyle = gold;
      for (const s of sparks) {
        ctx.globalAlpha = Math.min(1, s.life * 2.5);
        ctx.fillRect(s.x - 1.5, s.y - 1.5, 3, 3);
      }
      ctx.globalAlpha = 1;
      if (now === "over") return;
      ctx.save();
      ctx.translate(ship.x, ship.y);
      ctx.rotate(ship.a);
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.moveTo(12, 0);
      ctx.lineTo(-8, 8);
      ctx.lineTo(-4, 0);
      ctx.lineTo(-8, -8);
      ctx.fill();
      ctx.restore();
    };

    const take = () => {
      idle = 0;
      if (now === "demo") reset("play");
    };
    const point = (e: PointerEvent) => {
      if (now === "over") return;
      const r = c.getBoundingClientRect();
      take();
      target = { x: ((e.clientX - r.left) / r.width) * SIZE, y: ((e.clientY - r.top) / r.height) * SIZE };
    };
    const keydown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (now === "over" && (e.code === "Space" || e.code === "Enter")) {
        e.preventDefault();
        start.current();
        return;
      }
      if (!KEY[e.code]) return;
      e.preventDefault();
      if (now === "over") return;
      take();
      target = null;
      keys.add(e.code);
    };
    const keyup = (e: KeyboardEvent) => void keys.delete(e.code);
    const blur = () => keys.clear();
    c.addEventListener("pointermove", point);
    c.addEventListener("pointerdown", point);
    c.addEventListener("keydown", keydown);
    c.addEventListener("keyup", keyup);
    c.addEventListener("blur", blur);
    start.current = () => {
      ship.x = ship.y = 200;
      ship.vx = ship.vy = 0;
      reset("play");
      c.focus({ preventScroll: true });
    };
    reset("demo");
    const stop = loopInView(c, (time, dt) => {
      // Reduced motion: nothing moves until the visitor does.
      if (!reduce || now !== "demo") update(Math.min(dt, 0.05));
      draw(time);
    });
    return () => {
      stop();
      c.removeEventListener("pointermove", point);
      c.removeEventListener("pointerdown", point);
      c.removeEventListener("keydown", keydown);
      c.removeEventListener("keyup", keyup);
      c.removeEventListener("blur", blur);
    };
  }, [active, reduce]);

  return (
    <>
      <div className="relative aspect-square">
        <canvas
          ref={canvas}
          tabIndex={0}
          role="application"
          aria-label="Small game: collect the stars and dodge the squares. Move with the arrow keys or WASD."
          className="absolute inset-0 h-full w-full touch-pan-y -outline-offset-2"
        />
        {phase === "over" && (
          <div className="absolute inset-0 grid place-content-center justify-items-center gap-5 bg-bg/70 text-center">
            <p role="status" className="font-display text-4xl text-fg">
              {result.last} {result.last === 1 ? "star" : "stars"}
            </p>
            <button
              type="button"
              onClick={() => start.current()}
              className="rounded bg-gold px-4 py-2.5 text-sm font-medium text-bg transition-transform active:translate-y-px"
            >
              Play again
            </button>
          </div>
        )}
      </div>
      <Bar
        controls={
          <span className="text-fg">
            Stars <span ref={score} className="tabular-nums">0</span>
            {result.best > 0 && <span className="text-muted"> / best {result.best}</span>}
          </span>
        }
      >
        {phase === "demo" ? "Move or tap inside to take the controls." : "Collect the stars, dodge the squares."}
      </Bar>
    </>
  );
}
