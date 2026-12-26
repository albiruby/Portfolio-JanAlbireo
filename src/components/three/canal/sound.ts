/*
 * The sound of the canal town, generated like the village's: the fountain, water against stone,
 * swifts by day and crickets by night. Nothing is created until the visitor turns it on.
 */
import { chirp, cricket, hiss } from "../village/sound";
import type { Report } from "./engine";

type Rig = { ctx: AudioContext; out: GainNode; fountain: GainNode; canal: GainNode; lap: BiquadFilterNode; timer: number; now: Report };
let rig: Rig | null = null;

function stream(ctx: AudioContext, out: AudioNode, type: BiquadFilterType, hz: number, q: number) {
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = hz;
  filter.Q.value = q;
  const gain = ctx.createGain();
  gain.gain.value = 0;
  hiss(ctx).connect(filter).connect(gain).connect(out);
  return { filter, gain };
}

/** Must be called from a click, which is also what browsers require. */
export function startAmbience(now: Report) {
  if (rig) return;
  const ctx = new AudioContext();
  const out = ctx.createGain();
  out.gain.value = 0;
  out.gain.linearRampToValueAtTime(0.8, ctx.currentTime + 1.5);
  out.connect(ctx.destination);

  const spray = stream(ctx, out, "highpass", 1300, 0.4);
  const slow = stream(ctx, out, "bandpass", 420, 1.1);
  const r: Rig = { ctx, out, fountain: spray.gain, canal: slow.gain, lap: slow.filter, timer: 0, now };
  r.timer = window.setInterval(() => {
    const { night, canal, mode } = r.now;
    if (Math.random() < 0.09 * (1 - night)) chirp(r, 0.04);
    if (Math.random() < 0.4 * night) cricket(r, 0.016);
    // water laps in waves, closer together in a moving boat
    r.lap.frequency.setTargetAtTime(280 + Math.random() * 380, ctx.currentTime, mode === "boat" ? 0.25 : 0.7);
    r.canal.gain.setTargetAtTime((0.05 + canal * 0.5) * (0.5 + Math.random()), ctx.currentTime, mode === "boat" ? 0.3 : 0.8);
  }, 240);
  rig = r;
  setAmbience(now);
}

/** Follows what is around the visitor. */
export function setAmbience(now: Report) {
  if (!rig) return;
  rig.now = now;
  rig.fountain.gain.setTargetAtTime(0.03 + 0.4 * now.fountain, rig.ctx.currentTime, 0.4);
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
