"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowCounterClockwise, Camera, Pause, Play, Stop } from "@phosphor-icons/react";
import { useReducedMotion } from "@/lib/motion";
import { hexToRgb, loopInView } from "@/lib/print";
import { useCamera } from "@/lib/useCamera";

const EMPTY = 0;
const SAND = 1;
const WATER = 2;
const ICE = 3;
const FIRE = 4;
const STONE = 5;
const PLANT = 6;
const OIL = 7;

const MATERIALS = [
  { id: SAND, label: "Sand" },
  { id: WATER, label: "Water" },
  { id: ICE, label: "Ice" },
  { id: PLANT, label: "Plant" },
  { id: OIL, label: "Oil" },
  { id: FIRE, label: "Fire" },
  { id: STONE, label: "Stone" },
  { id: EMPTY, label: "Erase" },
];

/** Size of one grain on screen, in CSS pixels. */
const GRAIN = 5;
const STEP = 1 / 60;

type World = { w: number; h: number; cell: Uint8Array; life: Uint8Array; moved: Uint8Array; shade: Float32Array };

function makeWorld(w: number, h: number): World {
  const n = w * h;
  return { w, h, cell: new Uint8Array(n), life: new Uint8Array(n), moved: new Uint8Array(n), shade: Float32Array.from({ length: n }, () => 0.82 + Math.random() * 0.18) };
}

/** Writes the name in ice, on stone ledges, with a first heap of sand above it. */
function fillWorld(world: World, font: string) {
  const { w, h, cell } = world;
  cell.fill(EMPTY);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  let size = h * 0.5;
  ctx.font = `700 ${size}px ${font}`;
  size *= Math.min(1, (w * 0.84) / ctx.measureText("Albireo").width);
  ctx.font = `700 ${size}px ${font}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  const base = Math.round(h * 0.62);
  ctx.fillText("Albireo", w / 2, base);
  const px = ctx.getImageData(0, 0, w, h).data;
  for (let i = 0; i < cell.length; i++) if (px[i * 4 + 3] > 110) cell[i] = ICE;
  for (let x = Math.round(w * 0.06); x < w * 0.94; x++) cell[(base + 1) * w + x] = STONE;
  // Seeds along the ledge. They drink whatever melts or pours past them.
  for (let x = Math.round(w * 0.08); x < w * 0.94; x += Math.round(w * 0.07)) if (cell[base * w + x] === EMPTY) cell[base * w + x] = PLANT;
  for (let y = 0; y < h * 0.1; y++) for (let x = Math.round(w * 0.3); x < w * 0.7; x++) if (Math.random() < 0.55) cell[y * w + x] = SAND;
}

/** A plant drinks one touching drop and grows a cell from the top of its stem. */
function growPlant({ w, h, cell }: World, x: number, y: number) {
  let wet = false;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h || cell[ny * w + nx] !== WATER) continue;
      wet = true;
      if (Math.random() > 0.02) continue;
      cell[ny * w + nx] = EMPTY;
      let tx = x;
      for (let ty = y - 1; ty >= 0 && y - ty < 60; ty--) {
        tx = Math.max(0, Math.min(w - 1, tx + Math.floor(Math.random() * 3) - 1));
        const at = cell[ty * w + tx];
        if (at === PLANT) continue;
        if (at === EMPTY || at === WATER) cell[ty * w + tx] = PLANT;
        break;
      }
    }
  }
  return wet;
}

/** Moves every grain once. Returns whether anything changed, so a settled world costs nothing. */
function stepWorld(world: World) {
  const { w, h, cell, life, moved } = world;
  let busy = false;
  moved.fill(0);
  const swap = (a: number, b: number) => {
    const c = cell[a];
    const l = life[a];
    cell[a] = cell[b];
    life[a] = life[b];
    cell[b] = c;
    life[b] = l;
    moved[a] = moved[b] = 1;
    busy = true;
  };
  for (let y = h - 1; y >= 0; y--) {
    const right = Math.random() < 0.5;
    for (let k = 0; k < w; k++) {
      const x = right ? k : w - 1 - k;
      const i = y * w + x;
      const c = cell[i];
      if (c === EMPTY || c === STONE || c === ICE || moved[i]) continue;
      if (c === PLANT) {
        if (growPlant(world, x, y)) busy = true;
        continue;
      }
      const side = Math.random() < 0.5 ? 1 : -1;
      if (c === FIRE) {
        busy = true;
        for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          const j = ny * w + nx;
          if (cell[j] === ICE && Math.random() < 0.35) cell[j] = WATER;
          else if ((cell[j] === PLANT && Math.random() < 0.12) || (cell[j] === OIL && Math.random() < 0.3)) {
            cell[j] = FIRE;
            life[j] = 25 + Math.random() * 40;
            moved[j] = 1;
          } else if (cell[j] === WATER) life[i] = Math.min(life[i], 2);
        }
        if (life[i] <= 1) {
          cell[i] = EMPTY;
          continue;
        }
        life[i]--;
        const nx = x + (Math.random() < 0.5 ? 0 : side);
        if (y > 0 && nx >= 0 && nx < w && cell[i - w + nx - x] === EMPTY) swap(i, i - w + nx - x);
        continue;
      }
      const sinks = (j: number) => cell[j] === EMPTY || (!moved[j] && ((c === SAND && (cell[j] === WATER || cell[j] === OIL)) || (c === WATER && cell[j] === OIL)));
      if (y < h - 1) {
        if (sinks(i + w)) {
          swap(i, i + w);
          continue;
        }
        const a = x + side;
        const b = x - side;
        if (a >= 0 && a < w && sinks(i + w + side)) {
          swap(i, i + w + side);
          continue;
        }
        if (b >= 0 && b < w && sinks(i + w - side)) {
          swap(i, i + w - side);
          continue;
        }
      }
      if (c !== WATER && c !== OIL) continue;
      // Liquids run sideways until something stops it.
      for (const d of [side, -side]) {
        let to = i;
        for (let n = 1; n <= 4; n++) {
          const nx = x + d * n;
          if (nx < 0 || nx >= w || cell[i + d * n] !== EMPTY) break;
          to = i + d * n;
        }
        if (to !== i) {
          swap(i, to);
          break;
        }
      }
    }
  }
  return busy;
}

function pour({ w, h, cell, life }: World, px: number, py: number, id: number) {
  const r = 3;
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      const x = Math.round(px) + dx;
      const y = Math.round(py) + dy;
      if (x < 0 || y < 0 || x >= w || y >= h || dx * dx + dy * dy > r * r + 1) continue;
      const i = y * w + x;
      const loose = id !== EMPTY && id !== STONE && id !== ICE;
      if (loose && (cell[i] !== EMPTY || Math.random() > 0.35)) continue;
      cell[i] = id;
      life[i] = id === FIRE ? 30 + Math.random() * 50 : 0;
    }
  }
}

/** Reads the camera at one pixel per grain: how bright each spot is, and where something moved. */
function makeEye(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  const light = new Uint8Array(w * h);
  const moving = new Uint8Array(w * h);
  let seen = false;
  let from = w / 2;
  return {
    w,
    h,
    light,
    moving,
    /** Returns the sideways speed of the movement, in grains per frame. */
    look(video: HTMLVideoElement) {
      const { videoWidth: vw, videoHeight: vh } = video;
      if (video.readyState < 2 || !vw) return 0;
      const k = Math.max(w / vw, h / vh);
      ctx.setTransform(-1, 0, 0, 1, w, 0);
      ctx.drawImage(video, (w - vw * k) / 2, (h - vh * k) / 2, vw * k, vh * k);
      const d = ctx.getImageData(0, 0, w, h).data;
      let n = 0;
      let sum = 0;
      for (let i = 0; i < light.length; i++) {
        const l = (d[i * 4] * 77 + d[i * 4 + 1] * 150 + d[i * 4 + 2] * 29) >> 8;
        moving[i] = seen && Math.abs(l - light[i]) > 26 ? 1 : 0;
        light[i] = l;
        if (moving[i]) {
          n++;
          sum += i % w;
        }
      }
      seen = true;
      // A few stray pixels are noise. The whole picture at once is a light, not a hand.
      if (n < w * h * 0.004 || n > w * h * 0.7) {
        moving.fill(0);
        return 0;
      }
      const speed = sum / n - from;
      from = sum / n;
      return Math.max(-6, Math.min(6, speed));
    },
  };
}

/** Throws loose grains out of the way of whatever moved in front of the camera. */
function stir({ w, h, cell, life }: World, moving: Uint8Array, speed: number) {
  for (let i = w; i < cell.length; i++) {
    const c = cell[i];
    if (!moving[i] || c === EMPTY || c === STONE || c === ICE || c === PLANT) continue;
    const x = (i % w) + Math.round(speed + (Math.random() - 0.5) * 6);
    const y = Math.floor(i / w) - 1 - Math.floor(Math.random() * 9);
    if (x < 0 || x >= w || y < 0 || y >= h || cell[y * w + x] !== EMPTY) continue;
    cell[y * w + x] = c;
    life[y * w + x] = life[i];
    cell[i] = EMPTY;
  }
}

/** A small falling-sand toy on a plain 2D canvas, so it runs on any device. */
export function SandBox() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const control = useRef({ material: SAND, paused: false, restart: () => {}, video: null as HTMLVideoElement | null });
  const camera = useCamera();
  const watching = camera.status === "on";
  const [material, setMaterial] = useState(SAND);
  const [paused, setPaused] = useState(false);
  const reduce = useReducedMotion();

  useEffect(() => {
    control.current.material = material;
    control.current.paused = paused;
  }, [material, paused]);
  useEffect(() => {
    control.current.video = camera.video;
  }, [camera.video]);

  useEffect(() => {
    const c = canvas.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    const ctl = control.current;
    const css = getComputedStyle(c);
    const ink = (name: string) => hexToRgb(css.getPropertyValue(name));
    const bg = ink("--bg-raised");
    const colours = [bg, ink("--gold"), ink("--blue"), ink("--fg"), hexToRgb("#ffb04a"), ink("--muted"), hexToRgb("#79b86a"), hexToRgb("#a07a55")];
    let world = makeWorld(1, 1);
    let image = ctx.createImageData(1, 1);
    let dirty = true;
    let settled = reduce;
    let eye: ReturnType<typeof makeEye> | null = null;
    let owed = 0;
    let hand: { x: number; y: number; px: number; py: number } | null = null;
    const cursor = { x: 0, y: 0, shown: false, pour: false };

    const restart = () => {
      fillWorld(world, css.fontFamily);
      dirty = true;
      settled = reduce;
    };
    ctl.restart = restart;
    const fit = () => {
      const w = Math.max(40, Math.round(c.clientWidth / GRAIN));
      const h = Math.max(40, Math.round(c.clientHeight / GRAIN));
      if (w === world.w && h === world.h) return;
      c.width = w;
      c.height = h;
      world = makeWorld(w, h);
      image = ctx.createImageData(w, h);
      cursor.x = w / 2;
      cursor.y = h * 0.2;
      restart();
    };
    const size = new ResizeObserver(fit);
    size.observe(c);
    fit();

    const draw = () => {
      const { cell, shade, life } = world;
      const d = image.data;
      for (let i = 0; i < cell.length; i++) {
        const id = cell[i];
        const rgb = colours[id];
        if (eye && id === EMPTY) {
          // The camera shows through as a faint bitmap, so people can see their own hands.
          const x = i % world.w;
          const y = (i / world.w) | 0;
          const lit = eye.light[i] > [40, 168, 200, 104][(y & 1) * 2 + (x & 1)] ? 30 : 0;
          d[i * 4] = bg[0] * 255 + lit;
          d[i * 4 + 1] = bg[1] * 255 + lit;
          d[i * 4 + 2] = bg[2] * 255 + lit;
          d[i * 4 + 3] = 255;
          continue;
        }
        const k = id === EMPTY ? 255 : 255 * (id === FIRE ? 0.45 + Math.min(0.55, life[i] / 70) : shade[i]);
        d[i * 4] = rgb[0] * k;
        d[i * 4 + 1] = rgb[1] * k;
        d[i * 4 + 2] = rgb[2] * k;
        d[i * 4 + 3] = 255;
      }
      ctx.putImageData(image, 0, 0);
      if (!cursor.shown) return;
      ctx.strokeStyle = css.getPropertyValue("--fg");
      ctx.strokeRect(Math.round(cursor.x) - 3.5, Math.round(cursor.y) - 3.5, 8, 8);
    };

    const stop = loopInView(c, (_, dt) => {
      if (ctl.video) {
        if (eye?.w !== world.w || eye.h !== world.h) eye = makeEye(world.w, world.h);
        const speed = eye.look(ctl.video);
        if (!ctl.paused) {
          stir(world, eye.moving, speed);
          // A thin rain, so there is always something to catch. It stops once the box is well filled.
          let grains = 0;
          for (let i = 0; i < world.cell.length; i += 7) if (world.cell[i] === SAND) grains++;
          if (grains * 7 < world.cell.length * 0.24) for (let n = 0; n < 3; n++) world.cell[Math.floor(Math.random() * world.w)] = SAND;
          settled = false;
        }
        dirty = true;
      } else if (eye) {
        eye = null;
        dirty = true;
      }
      if (hand) {
        const n = Math.max(1, Math.ceil(Math.hypot(hand.x - hand.px, hand.y - hand.py) / 2));
        for (let k = 1; k <= n; k++) pour(world, hand.px + ((hand.x - hand.px) * k) / n, hand.py + ((hand.y - hand.py) * k) / n, ctl.material);
        hand.px = hand.x;
        hand.py = hand.y;
      }
      if (cursor.pour) pour(world, cursor.x, cursor.y, ctl.material);
      if (hand || cursor.pour) {
        dirty = true;
        settled = false;
      }
      if (!ctl.paused && !settled) {
        owed = Math.min(owed + dt, STEP * 3);
        while (owed >= STEP) {
          owed -= STEP;
          settled = !stepWorld(world);
          dirty = true;
        }
      }
      if (dirty) draw();
      dirty = false;
    });

    const at = (e: PointerEvent) => {
      const r = c.getBoundingClientRect();
      return { x: ((e.clientX - r.left) / r.width) * world.w, y: ((e.clientY - r.top) / r.height) * world.h };
    };
    const down = (e: PointerEvent) => {
      if (e.button) return;
      const p = at(e);
      hand = { ...p, px: p.x, py: p.y };
      if (e.isTrusted) c.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (hand) Object.assign(hand, at(e));
    };
    const up = () => {
      hand = null;
    };
    const keydown = (e: KeyboardEvent) => {
      const way = { ArrowLeft: [-3, 0], ArrowRight: [3, 0], ArrowUp: [0, -3], ArrowDown: [0, 3] }[e.key];
      if (way) {
        cursor.x = Math.min(world.w - 4, Math.max(4, cursor.x + way[0]));
        cursor.y = Math.min(world.h - 4, Math.max(4, cursor.y + way[1]));
      } else if (e.key === " ") cursor.pour = true;
      else return;
      cursor.shown = true;
      dirty = true;
      e.preventDefault();
    };
    const keyup = (e: KeyboardEvent) => {
      if (e.key === " ") cursor.pour = false;
    };
    const blur = () => {
      cursor.shown = cursor.pour = false;
      dirty = true;
    };
    c.addEventListener("pointerdown", down);
    c.addEventListener("pointermove", move);
    c.addEventListener("pointerup", up);
    c.addEventListener("pointercancel", up);
    c.addEventListener("keydown", keydown);
    c.addEventListener("keyup", keyup);
    c.addEventListener("blur", blur);
    return () => {
      stop();
      size.disconnect();
      c.removeEventListener("pointerdown", down);
      c.removeEventListener("pointermove", move);
      c.removeEventListener("pointerup", up);
      c.removeEventListener("pointercancel", up);
      c.removeEventListener("keydown", keydown);
      c.removeEventListener("keyup", keyup);
      c.removeEventListener("blur", blur);
    };
  }, [reduce]);

  const tool = "flex items-center gap-2 rounded-md border border-line px-3 py-2 text-sm transition-colors hover:border-fg/40";
  return (
    <div>
      <canvas
        ref={canvas}
        tabIndex={0}
        role="application"
        aria-label="Falling sand. Press and drag to pour, or use the arrow keys to move and Space to pour."
        className="block aspect-square w-full cursor-crosshair touch-pan-y rounded-md border border-line bg-raised font-sans [image-rendering:pixelated] sm:aspect-[16/8]"
      />
      <div className="mt-4 flex flex-wrap justify-between gap-3">
        <div role="group" aria-label="Material" className="flex flex-wrap gap-2">
          {MATERIALS.map((m) => (
            <button
              key={m.id}
              type="button"
              aria-pressed={material === m.id}
              onClick={() => setMaterial(m.id)}
              className={`rounded-md border px-3 py-2 text-sm transition-colors ${
                material === m.id ? "border-gold bg-gold text-bg" : "border-line hover:border-fg/40"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={camera.status === "off" ? camera.start : camera.stop}
            className={`flex items-center gap-2 rounded-md border px-3 py-2 text-sm transition-colors ${watching ? "border-gold bg-gold text-bg" : "border-line hover:border-fg/40"}`}
          >
            {camera.status === "off" ? <Camera size={15} /> : <Stop size={15} weight="fill" />}
            {camera.status === "off" ? "Stir by camera" : watching ? "Stop camera" : "Cancel"}
          </button>
          <button type="button" onClick={() => setPaused(!paused)} className={tool}>
            {paused ? <Play size={15} /> : <Pause size={15} />} {paused ? "Play" : "Pause"}
          </button>
          <button type="button" onClick={() => control.current.restart()} className={tool}>
            <ArrowCounterClockwise size={15} /> Reset
          </button>
        </div>
      </div>
      <p role="status" className="mt-4 text-muted">
        {camera.note ||
          (camera.status === "asking"
            ? "Waiting for your permission."
            : watching
              ? "Wave your hands to throw the sand around. The camera picture stays on this device."
              : "Press and drag to pour. Fire melts ice, plants grow when they touch water, and oil floats until it burns.")}
      </p>
    </div>
  );
}
