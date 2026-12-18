/*
 * A small generated soundtrack: a low two-note drone (one voice per star) with sparse plucks.
 * Nothing is created until the visitor turns it on.
 */

const SCALE = [220, 261.63, 293.66, 329.63, 392, 440, 523.25];

type Rig = { ctx: AudioContext; out: GainNode; filter: BiquadFilterNode; meter: AnalyserNode; buf: Uint8Array<ArrayBuffer>; timer: number };
let rig: Rig | null = null;

function pluck(r: Rig) {
  const { ctx, filter } = r;
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.value = SCALE[(Math.random() * SCALE.length) | 0];
  env.gain.setValueAtTime(0, ctx.currentTime);
  env.gain.linearRampToValueAtTime(0.16, ctx.currentTime + 0.01);
  env.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.6);
  osc.connect(env).connect(filter);
  osc.start();
  osc.stop(ctx.currentTime + 1.7);
}

/** Must be called from a click, which is also what browsers require. */
export function startSound() {
  if (rig) return;
  const ctx = new AudioContext();
  const out = ctx.createGain();
  out.gain.value = 0;
  out.gain.linearRampToValueAtTime(0.5, ctx.currentTime + 1.2);
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 900;
  const meter = ctx.createAnalyser();
  meter.fftSize = 256;
  for (const [freq, vol] of [
    [110, 0.12],
    [164.81, 0.07],
  ]) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.value = freq;
    g.gain.value = vol;
    osc.connect(g).connect(filter);
    osc.start();
  }
  filter.connect(out).connect(meter).connect(ctx.destination);
  const r: Rig = { ctx, out, filter, meter, buf: new Uint8Array(meter.fftSize), timer: 0 };
  r.timer = window.setInterval(() => Math.random() < 0.75 && pluck(r), 420);
  rig = r;
}

export function stopSound() {
  if (!rig) return;
  const { ctx, out, timer } = rig;
  rig = null;
  window.clearInterval(timer);
  out.gain.cancelScheduledValues(ctx.currentTime);
  out.gain.setTargetAtTime(0, ctx.currentTime, 0.12);
  window.setTimeout(() => void ctx.close(), 600);
}

/** Loudness now, 0..1. Zero while the sound is off. */
export function soundLevel() {
  if (!rig) return 0;
  rig.meter.getByteTimeDomainData(rig.buf);
  let peak = 0;
  for (const v of rig.buf) peak = Math.max(peak, Math.abs(v - 128));
  return Math.min(1, peak / 40);
}

/** Opens the filter while time is running fast. */
export function soundDrive(amount: number) {
  rig?.filter.frequency.setTargetAtTime(900 + amount * 3800, rig.ctx.currentTime, 0.1);
}
