/*
 * The sound of the village, generated: wind, running water, birds by day and crickets by night.
 * Nothing is created until the visitor turns it on.
 */
import type { Report } from "./engine";

type Rig = {
  ctx: AudioContext;
  out: GainNode;
  wind: GainNode;
  gust: BiquadFilterNode;
  water: GainNode;
  timer: number;
  now: Report;
};
let rig: Rig | null = null;

export function hiss(ctx: AudioContext) {
  const buf = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0, brown = 0; i < d.length; i++) {
    brown = (brown + (Math.random() * 2 - 1) * 0.06) * 0.985;
    d[i] = brown * 1.6 + (Math.random() * 2 - 1) * 0.12;
  }
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.loop = true;
  src.start(0, Math.random() * 3);
  return src;
}

export function chirp({ ctx, out }: Pick<Rig, "ctx" | "out">, volume: number) {
  const pan = ctx.createStereoPanner();
  pan.pan.value = Math.random() * 1.6 - 0.8;
  pan.connect(out);
  const base = 2300 + Math.random() * 1900;
  const notes = 2 + ((Math.random() * 4) | 0);
  for (let i = 0; i < notes; i++) {
    const t = ctx.currentTime + i * (0.09 + Math.random() * 0.05);
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.frequency.setValueAtTime(base * (1 + Math.random() * 0.25), t);
    osc.frequency.exponentialRampToValueAtTime(base * (0.75 + Math.random() * 0.5), t + 0.07);
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(volume, t + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0004, t + 0.08);
    osc.connect(env).connect(pan);
    osc.start(t);
    osc.stop(t + 0.1);
  }
}

export function cricket({ ctx, out }: Pick<Rig, "ctx" | "out">, volume: number) {
  const pan = ctx.createStereoPanner();
  pan.pan.value = Math.random() * 1.8 - 0.9;
  pan.connect(out);
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.frequency.value = 4100 + Math.random() * 500;
  env.gain.value = 0;
  const t = ctx.currentTime;
  for (let i = 0; i < 3; i++) {
    env.gain.setValueAtTime(0, t + i * 0.055);
    env.gain.linearRampToValueAtTime(volume, t + i * 0.055 + 0.01);
    env.gain.linearRampToValueAtTime(0, t + i * 0.055 + 0.038);
  }
  osc.connect(env).connect(pan);
  osc.start(t);
  osc.stop(t + 0.2);
}

/** Must be called from a click, which is also what browsers require. */
export function startAmbience(now: Report) {
  if (rig) return;
  const ctx = new AudioContext();
  const out = ctx.createGain();
  out.gain.value = 0;
  out.gain.linearRampToValueAtTime(0.8, ctx.currentTime + 1.5);
  out.connect(ctx.destination);

  const gust = ctx.createBiquadFilter();
  gust.type = "bandpass";
  gust.frequency.value = 340;
  gust.Q.value = 0.7;
  const wind = ctx.createGain();
  wind.gain.value = 0;
  hiss(ctx).connect(gust).connect(wind).connect(out);

  const stream = ctx.createBiquadFilter();
  stream.type = "highpass";
  stream.frequency.value = 900;
  const water = ctx.createGain();
  water.gain.value = 0;
  hiss(ctx).connect(stream).connect(water).connect(out);

  const r: Rig = { ctx, out, wind, gust, water, timer: 0, now };
  r.timer = window.setInterval(() => {
    const [spring, summer, autumn, winter] = r.now.weights;
    const day = 1 - r.now.night;
    if (Math.random() < 0.1 * (spring + summer * 0.7 + autumn * 0.25) * day) chirp(r, 0.05);
    if (Math.random() < 0.55 * (summer + spring * 0.6 + autumn * 0.4) * r.now.night) cricket(r, 0.02);
    r.gust.frequency.setTargetAtTime(260 + Math.random() * 260 + winter * 200, ctx.currentTime, 1.4);
    r.wind.gain.setTargetAtTime((0.16 + winter * 0.3 + autumn * 0.1) * (0.6 + Math.random() * 0.7), ctx.currentTime, 1.2);
  }, 240);
  rig = r;
  setAmbience(now);
}

/** Follows what is around the visitor. */
export function setAmbience(now: Report) {
  if (!rig) return;
  rig.now = now;
  rig.water.gain.setTargetAtTime(0.34 * now.water * (1 - 0.92 * now.weights[3]), rig.ctx.currentTime, 0.5);
}

export function stopAmbience() {
  if (!rig) return;
  const { ctx, out, timer } = rig;
  rig = null;
  window.clearInterval(timer);
  out.gain.cancelScheduledValues(ctx.currentTime);
  out.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
  window.setTimeout(() => void ctx.close(), 800);
}
