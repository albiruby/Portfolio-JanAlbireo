/*
 * The loop maker's sound: four notes, a hat and a kick, all generated. Notes are booked a little
 * ahead on the audio clock, so the beat stays even when the page is busy.
 */

export const STEPS = 8;
export const TEMPO = { min: 60, max: 160 };
export const ROWS = [
  { name: "E", freq: 659.25 },
  { name: "D", freq: 587.33 },
  { name: "C", freq: 523.25 },
  { name: "A", freq: 440 },
  { name: "Hat", freq: 0 },
  { name: "Kick", freq: 0 },
] as const;

/** One string per row, "x" where the step plays. */
export type Pattern = boolean[][];
export const parse = (rows: string[]): Pattern => rows.map((r) => [...r].map((c) => c === "x"));

/** The whole loop as ten link-safe characters: one bit per square, then the tempo. */
export function encodeLoop(pattern: Pattern, bpm: number) {
  const bytes = pattern.map((row) => row.reduce((n, on, i) => (on ? n | (1 << i) : n), 0));
  return btoa(String.fromCharCode(...bytes, bpm)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** Reads what `encodeLoop` wrote, or null for a link that was cut short or changed. */
export function decodeLoop(code: string): { pattern: Pattern; bpm: number } | null {
  if (!/^[\w-]{10}$/.test(code)) return null;
  const bytes = [...atob(code.replace(/-/g, "+").replace(/_/g, "/"))].map((c) => c.charCodeAt(0));
  const bpm = bytes[ROWS.length];
  if (bpm < TEMPO.min || bpm > TEMPO.max) return null;
  return { pattern: ROWS.map((_, r) => Array.from({ length: STEPS }, (_, s) => !!(bytes[r] & (1 << s)))), bpm };
}

type Rig = { ctx: AudioContext; out: GainNode; noise: AudioBuffer; timer: number; step: number; next: number; booked: { step: number; at: number }[]; pattern: Pattern; bpm: number };
let rig: Rig | null = null;

function hit(r: Rig, row: number, at: number) {
  const { ctx, out } = r;
  const env = ctx.createGain();
  env.connect(out);
  const { name, freq } = ROWS[row];
  if (name === "Hat") {
    const src = ctx.createBufferSource();
    const high = ctx.createBiquadFilter();
    src.buffer = r.noise;
    high.type = "highpass";
    high.frequency.value = 7000;
    env.gain.setValueAtTime(0.22, at);
    env.gain.exponentialRampToValueAtTime(0.001, at + 0.07);
    src.connect(high).connect(env);
    src.start(at);
    return;
  }
  const osc = ctx.createOscillator();
  const kick = name === "Kick";
  const length = kick ? 0.28 : 0.45;
  osc.type = kick ? "sine" : "triangle";
  osc.frequency.setValueAtTime(kick ? 150 : freq, at);
  if (kick) osc.frequency.exponentialRampToValueAtTime(42, at + 0.14);
  env.gain.setValueAtTime(0.0001, at);
  env.gain.exponentialRampToValueAtTime(kick ? 0.9 : 0.24, at + 0.006);
  env.gain.exponentialRampToValueAtTime(0.001, at + length);
  osc.connect(env);
  osc.start(at);
  osc.stop(at + length + 0.02);
}

function book() {
  const r = rig;
  if (!r) return;
  while (r.next < r.ctx.currentTime + 0.12) {
    r.pattern.forEach((row, i) => row[r.step] && hit(r, i, r.next));
    r.booked.push({ step: r.step, at: r.next });
    r.step = (r.step + 1) % STEPS;
    r.next += 60 / r.bpm / 2;
  }
}

/** Must be called from a click, which browsers require before making sound. */
export function startLoop(pattern: Pattern, bpm: number) {
  stopLoop();
  const ctx = new AudioContext();
  const out = ctx.createGain();
  out.gain.value = 0.55;
  out.connect(ctx.destination);
  const noise = ctx.createBuffer(1, ctx.sampleRate * 0.1, ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  rig = { ctx, out, noise, timer: 0, step: 0, next: ctx.currentTime + 0.06, booked: [], pattern, bpm };
  rig.timer = window.setInterval(book, 30);
  book();
}

export function updateLoop(pattern: Pattern, bpm: number) {
  if (!rig) return;
  rig.pattern = pattern;
  rig.bpm = bpm;
}

export function stopLoop() {
  if (!rig) return;
  const { ctx, out, timer } = rig;
  rig = null;
  window.clearInterval(timer);
  out.gain.setTargetAtTime(0, ctx.currentTime, 0.03);
  window.setTimeout(() => void ctx.close(), 200);
}

/** The step sounding right now, or -1. */
export function loopStep() {
  const r = rig;
  if (!r) return -1;
  while (r.booked.length > 1 && r.booked[1].at <= r.ctx.currentTime) r.booked.shift();
  return r.booked[0] && r.booked[0].at <= r.ctx.currentTime ? r.booked[0].step : -1;
}
