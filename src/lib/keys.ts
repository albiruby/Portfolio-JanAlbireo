/*
 * Sounds for the letter keys, all generated: the top row is a bright melody, the middle row a soft
 * bass and the bottom row a drum kit. Every note is from one scale, so nothing sounds wrong together.
 */

export const KEY_ROWS = ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"] as const;
export const KEYS = KEY_ROWS.join("");

/** A minor pentatonic, as steps above A. */
const STEPS = [0, 3, 5, 7, 10];
const note = (base: number, i: number) => base * 2 ** ((STEPS[i % 5] + 12 * Math.floor(i / 5)) / 12);

type Rig = { ctx: AudioContext; out: AudioNode; noise: AudioBuffer };
let rig: Rig | null = null;

function open(): Rig {
  const ctx = new AudioContext();
  const gain = ctx.createGain();
  gain.gain.value = 0.5;
  // Keeps many keys at once from clipping.
  const limit = ctx.createDynamicsCompressor();
  gain.connect(limit).connect(ctx.destination);
  const noise = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return { ctx, out: gain, noise };
}

function envelope({ ctx, out }: Rig, peak: number, length: number) {
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, ctx.currentTime);
  env.gain.exponentialRampToValueAtTime(peak, ctx.currentTime + 0.008);
  env.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + length);
  env.connect(out);
  return env;
}

function tone(r: Rig, type: OscillatorType, freq: number, peak: number, length: number, slide = freq) {
  const osc = r.ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, r.ctx.currentTime);
  if (slide !== freq) osc.frequency.exponentialRampToValueAtTime(slide, r.ctx.currentTime + length * 0.6);
  osc.connect(envelope(r, peak, length));
  osc.start();
  osc.stop(r.ctx.currentTime + length + 0.02);
}

function hiss(r: Rig, type: BiquadFilterType, freq: number, peak: number, length: number) {
  const src = r.ctx.createBufferSource();
  const filter = r.ctx.createBiquadFilter();
  src.buffer = r.noise;
  filter.type = type;
  filter.frequency.value = freq;
  src.connect(filter).connect(envelope(r, peak, length));
  src.start();
  src.stop(r.ctx.currentTime + length + 0.02);
}

const DRUMS: ((r: Rig) => void)[] = [
  (r) => tone(r, "sine", 150, 0.95, 0.32, 42),
  (r) => {
    hiss(r, "highpass", 1400, 0.4, 0.18);
    tone(r, "triangle", 190, 0.35, 0.14, 120);
  },
  (r) => hiss(r, "highpass", 7500, 0.28, 0.07),
  (r) => hiss(r, "bandpass", 1500, 0.7, 0.24),
  (r) => tone(r, "sine", 240, 0.6, 0.3, 110),
  (r) => tone(r, "square", 880, 0.09, 0.09),
  (r) => tone(r, "sawtooth", 110, 0.16, 0.45, 880),
];

/** Plays one key. Must first be called from a click or a key press, which browsers require. */
export function playKey(index: number) {
  rig ??= open();
  const r = rig;
  if (r.ctx.state === "suspended") void r.ctx.resume();
  const [top, middle] = KEY_ROWS;
  if (index < top.length) {
    tone(r, "triangle", note(440, index), 0.32, 0.7);
    tone(r, "sine", note(880, index), 0.07, 0.4);
  } else if (index < top.length + middle.length) {
    tone(r, "sine", note(110, index - top.length), 0.6, 0.9);
    tone(r, "triangle", note(220, index - top.length), 0.12, 0.5);
  } else DRUMS[index - top.length - middle.length]?.(r);
}

export function closeKeys() {
  const old = rig;
  rig = null;
  void old?.ctx.close();
}
