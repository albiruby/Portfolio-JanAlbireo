/*
 * What the animals do. Every play is a generator that moves its actors a little on each frame, so a play
 * reads from top to bottom like a script. Whatever happens, the stage puts stolen letters back.
 */
import { joints, moves, type Move } from "./moves";
import { beak, KINDS, MOUTH, REST, rig, SNAKE_STEP, type Kind } from "./sprites";
import { Letter, type Act, type Actor, type Ledge, type Stage, type Title } from "./stage";

export type Play = { name: string; need: number; run: (s: Stage) => Act | null };

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/* ---------- Moves ---------- */

function* pause(s: Stage, seconds: number, stop?: () => unknown): Act<boolean> {
  for (let t = 0; t < seconds; t += s.dt) {
    if (stop?.()) return false;
    yield;
  }
  return true;
}

/** Runs a step for some seconds, from 0 to 1. */
function* over(s: Stage, seconds: number, step: (k: number) => void): Act {
  for (let t = 0; t < seconds; t += s.dt) {
    step(t / seconds);
    yield;
  }
  step(1);
}

/** Walks to a place. Ends early, with false, as soon as `stop` says so. */
function* walk(s: Stage, a: Actor, to: number, speed: number, stop?: () => unknown): Act<boolean> {
  const v = speed * s.scale;
  a.pose = speed > 170 ? "run" : a.pose === "crouch" ? "crouch" : "walk";
  const stride = KINDS[a.kind].stride * s.scale * (a.pose === "run" ? 1.6 : 1);
  if (to !== a.x) a.dir = to > a.x ? 1 : -1;
  // Gets going and comes to a halt over a few steps.
  let now = v * 0.25;
  for (;;) {
    const left = Math.abs(to - a.x);
    now = Math.min(v, now + v * 3.5 * s.dt, v * 0.18 + left * 5);
    if (left <= now * s.dt) break;
    if (stop?.()) return false;
    const d = now * s.dt;
    a.x += d * a.dir;
    a.gait += d / stride;
    if (a.kind === "cube") a.bend += d / stride;
    // The astronaut has little to hold it down.
    if (a.kind === "astronaut") a.lift = Math.abs(Math.sin(a.gait * 0.9)) * 26 * s.scale * Math.min(1, now / v, left / 46);
    yield;
  }
  a.x = to;
  return true;
}

function* rise(s: Stage, a: Actor, up = true): Act {
  yield* over(s, up ? 0.5 : 0.35, (k) => (a.rise = up ? 1 - (1 - k) ** 3 : 1 - k * k));
}

/** What each character has left to show. Nothing comes back before all of it was seen. */
const unseen = new Map<Kind, Move[]>();
function draw(kind: Kind): Move | undefined {
  let left = unseen.get(kind);
  if (!left?.length) unseen.set(kind, (left = moves(kind).slice().sort(() => Math.random() - 0.5)));
  return left.pop();
}

/** Does a few of its moves on the spot. When `stop` says so it lets go gently and returns false. */
function* perform(s: Stage, a: Actor, count = 1, stop?: () => unknown, only?: string): Act<boolean> {
  const { pose } = a;
  let calm = true;
  s.air(a, true);
  for (let i = 0; i < count && calm; i++) {
    const move = only ? moves(a.kind).find((x) => x.name === only) : draw(a.kind);
    if (!move) break;
    a.pose = move.pose ?? (a.kind === "cygnus" ? "fly" : "walk");
    a.prop = move.prop;
    a.shape = move.shape;
    const m = rig();
    a.m = m;
    for (let t = 0; t < move.seconds; t += s.dt) {
      if (stop?.()) {
        calm = false;
        break;
      }
      a.k = t / move.seconds;
      joints(move, a.k, m);
      yield;
    }
    a.prop = undefined;
    // The steps stay taken, so the legs do not jump back.
    if (calm) joints(move, 1, m);
    a.gait += m.step;
    m.step = 0;
    if (!calm) {
      // Back from wherever it is, turning to the nearest upright.
      m.spin -= Math.round(m.spin);
      m.yaw -= Math.round(m.yaw);
      const from = { ...m };
      yield* over(s, 0.2, (k) => {
        for (const j in m) m[j as keyof typeof m] = from[j as keyof typeof m] * (1 - k) ** 2;
      });
    }
    a.m = REST;
  }
  a.k = 0;
  a.pose = pose === "run" ? "walk" : pose;
  s.air(a, false);
  return calm;
}

/** A jump to another place, in an arc. */
function* leap(s: Stage, a: Actor, x: number, y: number, high: number, seconds = 0.6): Act {
  const [x0, y0] = [a.x, a.y];
  a.on = null;
  a.pose = "jump";
  if (x !== x0) a.dir = x > x0 ? 1 : -1;
  yield* over(s, seconds, (k) => {
    a.x = x0 + (x - x0) * k;
    a.y = y0 + (y - y0) * k;
    a.lift = Math.sin(k * Math.PI) * high * s.scale;
  });
  a.pose = "walk";
}

/** Leaves through the air. */
function* flyOff(s: Stage, a: Actor, dir: 1 | -1 = a.dir): Act {
  a.on = null;
  a.pose = "fly";
  a.dir = dir;
  a.bend = 0;
  let v = 60;
  while (a.x > -a.w && a.x < s.view.x1 + a.w && a.y - a.lift > s.view.y0 - 20 && a.lost < 1) {
    v = Math.min(420, v + 500 * s.dt);
    a.x += v * dir * s.dt * s.scale;
    a.lift += v * 0.55 * s.dt;
    a.tilt = -0.14 * dir;
    yield;
  }
  s.remove(a);
}

/** Startled: a hop, a run to the far end, and down behind the edge. */
function* flee(s: Stage, a: Actor, l: Ledge): Act {
  if (a.kind !== "snake") yield* over(s, 0.24, (k) => (a.lift = Math.sin(k * Math.PI) * 20 * s.scale));
  const from = s.pointer.x;
  const to = Math.abs(l.x0 - from) > Math.abs(l.x1 - from) ? l.x0 : l.x1;
  // Never through the pointer that scared it.
  const blocked = (to - a.x) * (from - a.x) > 0 && Math.abs(from - a.x) < Math.abs(to - a.x);
  yield* walk(s, a, blocked ? clamp(a.x + Math.sign(a.x - from) * 90, l.x0, l.x1) : to, 330);
  yield* rise(s, a, false);
  s.remove(a);
}

const scared = (s: Stage, a: Actor, near = 74) => s.away(a) < near * Math.max(0.8, s.scale) || s.tapped(a);
const place = (s: Stage, kind: Kind, l: Ledge, x: number, more: Partial<Actor> = {}) => s.add(kind, x, l.y, { on: l.on, rise: 0, dir: x > (l.x0 + l.x1) / 2 ? -1 : 1, ...more });
const run = (s: Stage, kind: Kind, need?: number) => {
  const l = s.ledge(kind, need);
  return l && { l, x: rand(l.x0, l.x1) };
};

/** Runs several scripts side by side until all are done. */
function* together(...acts: Act<unknown>[]): Act {
  let left = acts;
  try {
    while (left.length) {
      left = left.filter((a) => !a.next().done);
      if (left.length) yield;
    }
  } finally {
    for (const a of left) a.return(undefined);
  }
}

/* ---------- Letters ---------- */

function* sendHome(s: Stage, l: Letter): Act {
  const [x0, y0, a0, s0] = [l.x, l.y, l.angle, l.size];
  yield* over(s, 0.75, (k) => {
    const home = l.home;
    if (!home) return;
    const e = 1 - (1 - k) ** 3;
    l.x = x0 + (home.x - x0) * e;
    l.y = y0 + (home.y - y0) * e - Math.sin(k * Math.PI) * 60;
    l.angle = a0 * (1 - e);
    l.size = s0 + (1 - s0) * e;
  });
  l.free();
}

function* dropLetter(s: Stage, l: Letter, floor: number): Act {
  let v = -120;
  for (let bounces = 0; bounces < 3; ) {
    v += 1500 * s.dt;
    l.y += v * s.dt;
    l.angle += 3 * s.dt * (bounces ? 0.3 : 1);
    if (l.y > floor && v > 0) {
      l.y = floor;
      v *= -0.42;
      bounces++;
    }
    yield;
  }
}

const inBeak = (s: Stage, a: Actor, l: Letter) => {
  const tip = a.kind === "dog" ? MOUTH : beak(a.bend);
  const u = KINDS[a.kind].u * s.scale;
  l.x = a.x + a.dir * tip.x * u;
  l.y = a.y - a.lift + tip.y * u + (a.kind === "dog" ? 0 : 8);
  l.angle = Math.sin(a.gait * 3) * 0.16 + a.dir * 0.2;
  l.size += (l.small - l.size) * Math.min(1, s.dt * 9);
};
function* carry(s: Stage, a: Actor, l: Letter, act: Act<boolean>): Act<boolean> {
  for (;;) {
    const r = act.next();
    if (r.done) return r.value;
    inBeak(s, a, l);
    yield;
  }
}

/** The goose walks in, pulls a letter out of a headline and runs. Sometimes the dog brings it back. */
function* theft(s: Stage, title: Title, withDog: boolean): Act {
  const loot = pick(title.spots);
  const vw = s.view.x1;
  // From the nearest side, unless the letter is so close to it that the goose would stand outside.
  const near = loot.x < vw / 2 ? -1 : 1;
  const side = Math.min(loot.x, vw - loot.x) < 150 * s.scale ? (near < 0 ? 1 : -1) : near;
  const u = KINDS.goose.u * s.scale;
  const goose = s.add("goose", side < 0 ? -50 : vw + 50, title.foot + 3, { on: title.el, dir: side < 0 ? 1 : -1 });
  const upset = () => scared(s, goose, 60) || goose.lost > 2.5;
  const reach = beak(1).x * u;
  if (!(yield* walk(s, goose, loot.x + side * reach, s.phone ? 90 : 135, upset))) return yield* flyOff(s, goose, side);
  if (!(yield* perform(s, goose, 1, upset))) return yield* flyOff(s, goose, side);
  for (let i = 0; i < 2; i++) yield* over(s, 0.32, (k) => (goose.bend = Math.sin(k * Math.PI) * 0.95));
  yield* over(s, 0.16, (k) => (goose.bend = k));
  const letter = new Letter(s, loot.range, loot.css);
  yield* over(s, 0.3, (k) => {
    goose.bend = 1 - k;
    inBeak(s, goose, letter);
  });
  goose.pose = "honk";
  yield* carry(s, goose, letter, pause(s, 0.5));

  const edge = side < 0 ? -90 : vw + 90;
  const caught = () => s.tapped(goose) || goose.lost > 2.5;
  let dog: Actor | null = null;
  const dogNear = () => {
    if (!dog) return false;
    const v = 280 * s.scale * s.dt;
    dog.x -= side * v;
    dog.gait += v / (KINDS.dog.stride * s.scale * 1.6);
    return Math.abs(dog.x - goose.x) < 84 * s.scale;
  };
  const start = goose.x;
  const escaped = yield* carry(
    s, goose, letter,
    walk(s, goose, edge, 230, () => {
      if (withDog && !dog && Math.abs(goose.x - start) > Math.abs(edge - start) * 0.3) dog = s.add("dog", side < 0 ? -50 : vw + 50, title.foot + 3, { on: title.el, dir: side < 0 ? 1 : -1, pose: "run" });
      return dogNear() || caught();
    }),
  );
  if (escaped) {
    // Nobody stopped it. The letter comes flying back on its own.
    s.remove(goose);
    yield* pause(s, 2.6);
    letter.x = side < 0 ? -40 : vw + 40;
    return yield* sendHome(s, letter);
  }
  if (!dog) return yield* together(flyOff(s, goose, side), sendHome(s, letter));
  const good: Actor = dog;
  good.pose = "sit";
  yield* together(flyOff(s, goose, side), dropLetter(s, letter, title.foot - 14));
  yield* walk(s, good, letter.x - good.dir * MOUTH.x * KINDS.dog.u * s.scale, 150);
  const home = letter.home;
  if (home) yield* carry(s, good, letter, walk(s, good, home.x + side * MOUTH.x * KINDS.dog.u * s.scale, 150, () => good.lost > 2.5));
  good.pose = "sit";
  yield* together(sendHome(s, letter), perform(s, good, 2, () => s.tapped(good)));
  yield* walk(s, good, edge, 210);
  s.remove(good);
}

/** The cat sits on a headline and pushes a letter off, as cats do. */
function* knock(s: Stage, title: Title): Act {
  const i = Math.floor(rand(0, title.spots.length));
  const spot = title.spots[i];
  const dir = i ? -1 : 1;
  const a = s.add("cat", spot.x - dir * 34 * s.scale, title.cap + 2, { on: title.el, rise: 0, pose: "sit", dir });
  yield* rise(s, a);
  if (!(yield* perform(s, a, 1, () => scared(s, a)))) return yield* rise(s, a, false);
  a.pose = "paw";
  yield* pause(s, 0.7);
  const letter = new Letter(s, spot.range, spot.css);
  yield* together(dropLetter(s, letter, Math.min(title.foot + 110, s.view.y1 - 30)), pause(s, 0.5));
  a.pose = "sit";
  yield* perform(s, a, 1, () => scared(s, a));
  yield* together(sendHome(s, letter), rise(s, a, false));
  s.remove(a);
}

/* ---------- Birds ---------- */

/** Birds settle on a headline until something comes too close. The cat always tries, and always misses. */
function* birds(s: Stage, title: Title, withCat: boolean): Act {
  const gap = 25 * s.scale;
  const seats: number[] = [];
  for (const p of [...title.spots].sort(() => Math.random() - 0.5)) if (seats.length < (s.phone ? 3 : 5) && seats.every((x) => Math.abs(x - p.x) > gap)) seats.push(p.x);
  const from = Math.random() < 0.5 ? -1 : 1;
  let alarm = false;
  const flock = seats.map((x) => {
    const b = s.add("bird", x, title.cap + 2, { on: title.el, pose: "fly" });
    b.x = x + from * 900;
    return { b, x };
  });
  const one = function* ({ b, x }: (typeof flock)[number]): Act {
    const start = x + from * rand(360, 620);
    const high = rand(140, 260);
    b.dir = from > 0 ? -1 : 1;
    b.x = start;
    b.lift = high;
    yield* pause(s, rand(0, 0.8), () => alarm);
    yield* over(s, rand(1.1, 1.6), (k) => {
      const e = 1 - (1 - k) ** 2;
      b.x = start + (x - start) * e;
      b.lift = high * (1 - e) ** 1.4;
    });
    b.pose = "sit";
    for (let t = 0; !alarm; ) {
      const wait = rand(0.5, 1.8);
      yield* pause(s, wait, () => (alarm ||= scared(s, b, 104) || b.lost > 3));
      t += wait;
      if (alarm) break;
      if (Math.random() < 0.4) b.dir = b.dir > 0 ? -1 : 1;
      const t0 = s.now;
      if (Math.random() < 0.25) {
        b.pose = "crouch";
        yield* pause(s, 0.25);
        b.pose = "sit";
      } else yield* perform(s, b, 1, () => (alarm ||= scared(s, b, 104) || b.lost > 3));
      t += s.now - t0;
      if (t > 15) alarm = true;
    }
    yield* pause(s, rand(0, 0.16));
    yield* flyOff(s, b, Math.random() < 0.5 ? -1 : 1);
  };
  const hunter = function* (): Act {
    if (!(yield* pause(s, rand(3.5, 5), () => alarm))) return;
    const side = Math.random() < 0.5 ? 1 : -1;
    const x = side < 0 ? title.x0 : title.x1;
    const c = s.add("cat", x, title.cap + 2, { on: title.el, rise: 0, pose: "crouch", dir: side < 0 ? 1 : -1 });
    yield* rise(s, c);
    yield* pause(s, 1.1, () => alarm);
    c.pose = "crouch";
    yield* pause(s, 0.7, () => alarm);
    const to = clamp(x - side * 150 * s.scale, title.x0 - 30, title.x1 + 30);
    alarm = true;
    yield* leap(s, c, to, title.cap + 2, 62, 0.55);
    // Nothing caught. It slides down behind the letters.
    c.pose = "sit";
    yield* pause(s, 0.9);
    yield* rise(s, c, false);
    s.remove(c);
  };
  yield* together(...flock.map(one), ...(withCat ? [hunter()] : []));
}

/* ---------- On the edges of cards ---------- */

/** The dog follows the pointer along its edge and sits down when it gets there. */
function* fetch(s: Stage, l: Ledge, x: number): Act {
  const a = place(s, "dog", l, x);
  yield* rise(s, a);
  for (let t = 0; t < 18 && a.lost < 1.5; ) {
    const t0 = s.now;
    const calls = s.now - s.pointer.at < 2.5;
    const goal = calls ? clamp(s.pointer.x, l.x0, l.x1) : rand(l.x0, l.x1);
    if (Math.abs(goal - a.x) > 46) {
      yield* walk(s, a, goal - Math.sign(goal - a.x) * 30, calls ? 260 : 90, () => a.lost > 1.5 || (calls ? Math.abs(clamp(s.pointer.x, l.x0, l.x1) - goal) > 60 : s.now - s.pointer.at < 0.1));
    } else {
      a.pose = "sit";
      if (calls) a.dir = s.pointer.x > a.x ? 1 : -1;
      const at = s.pointer.x;
      if (yield* pause(s, 0.35)) yield* perform(s, a, 1, () => a.lost > 1.5 || (s.now - s.pointer.at < 0.2 && Math.abs(s.pointer.x - at) > 90));
    }
    yield;
    t += s.now - t0;
  }
  yield* rise(s, a, false);
  s.remove(a);
}

/** The cat naps on a card and bats at a pointer that comes by. A snake may end the nap. */
function* nap(s: Stage, l: Ledge, x: number, withSnake: boolean): Act {
  const far = withSnake ? (Math.random() < 0.5 ? l.x0 + 40 : l.x1 - 40) : x;
  const a = place(s, "cat", l, far, { pose: "sit" });
  yield* rise(s, a);
  yield* perform(s, a, withSnake ? 1 : 2, () => s.away(a) < 96 || s.tapped(a) || a.lost > 1.5);
  a.pose = "sleep";
  let snake: Actor | null = null;
  const visit = function* (): Act {
    yield* pause(s, 2.5);
    const start = far < (l.x0 + l.x1) / 2 ? l.x1 : l.x0;
    snake = place(s, "snake", l, start, { length: s.phone ? 8 : 12, dir: start === l.x0 ? 1 : -1 });
    yield* rise(s, snake);
    yield* walk(s, snake, start === l.x0 ? l.x1 : l.x0, 62, () => snake!.lost > 2);
    yield* rise(s, snake, false);
    s.remove(snake);
  };
  const sleeper = function* (): Act {
    for (let t = 0; t < (withSnake ? 30 : 13) && a.lost < 1.5; t += s.dt) {
      const d = s.away(a);
      if (snake && Math.abs(snake.x - a.x) < 125 * s.scale) {
        const run = a.x > snake.x ? 1 : -1;
        yield* leap(s, a, clamp(a.x + run * 26, l.x0, l.x1), l.y, 84, 0.5);
        break;
      }
      if (s.tapped(a)) return yield* flee(s, a, l);
      if (d < 96) {
        a.pose = "paw";
        a.dir = s.pointer.x > a.x ? 1 : -1;
      } else if (a.pose === "paw") {
        a.pose = "sit";
        yield* perform(s, a, 1, () => s.away(a) < 96 || (snake && Math.abs(snake.x - a.x) < 140 * s.scale));
        if (s.away(a) >= 96) a.pose = "sleep";
      }
      yield;
    }
    yield* rise(s, a, false);
    s.remove(a);
  };
  yield* together(sleeper(), ...(withSnake ? [visit()] : []));
}

/** The snake finds dots along its way and grows by two characters with each. */
function* graze(s: Stage, l: Ledge): Act {
  const right = Math.random() < 0.5;
  const a = place(s, "snake", l, right ? l.x0 : l.x1, { length: 6, dir: right ? 1 : -1 });
  yield* rise(s, a);
  const count = s.phone ? 2 : 4;
  const span = l.x1 - l.x0;
  for (let i = 1; i <= count; i++) {
    const at = right ? l.x0 + (span * i) / count : l.x1 - (span * i) / count;
    const dot = place(s, "food", l, at, { rise: 1 });
    const mouth = (KINDS.snake.w / 2 - 12) * s.scale;
    const goal = at - a.dir * mouth;
    if ((goal - a.x) * a.dir > 0 && !(yield* walk(s, a, goal, 78, () => scared(s, a, 60) || a.lost > 1.5))) {
      s.remove(dot);
      return yield* flee(s, a, l);
    }
    s.remove(dot);
    a.length = Math.min(Math.floor((KINDS.snake.w - 40) / SNAKE_STEP), a.length + 2);
    const calm = () => scared(s, a, 60) || a.lost > 1.5;
    yield* perform(s, a, 1, calm, "gulp");
    if (i % 2 === 0) yield* perform(s, a, 1, calm);
  }
  yield* walk(s, a, right ? l.x1 : l.x0, 78, () => a.lost > 1.5);
  yield* rise(s, a, false);
  s.remove(a);
}

/** One character strolls along an edge, may hop to the next card, and hides when you come close. */
function* stroll(s: Stage, kind: Kind, l: Ledge, x: number): Act {
  const a = place(s, kind, l, x);
  const stop = () => scared(s, a) || a.lost > 1.5;
  const speed = { runner: 200, cube: 62, robot: 52, ducks: 46, astronaut: 48 }[kind as string] ?? 78;
  yield* rise(s, a);
  let here = l;
  for (let i = 0; i < 4; i++) {
    const to = a.x - here.x0 > here.x1 - a.x ? here.x0 : here.x1;
    const goal = kind === "cube" ? a.x + Math.sign(to - a.x) * Math.floor(Math.abs(to - a.x) / (KINDS.cube.stride * s.scale)) * KINDS.cube.stride * s.scale : to;
    let dot: Actor | null = null;
    if (kind === "robot" && Math.abs(goal - a.x) > 90) dot = place(s, "food", here, (goal + a.x) / 2, { rise: 1 });
    if (dot) {
      const ok = yield* walk(s, a, dot.x - Math.sign(goal - a.x) * 26 * s.scale, speed, stop);
      if (ok) {
        a.pose = "crouch";
        yield* pause(s, 0.5);
      }
      s.remove(dot);
      if (!ok) return yield* flee(s, a, here);
    }
    if (!(yield* walk(s, a, goal, speed, stop))) return a.lost > 1.5 ? s.remove(a) : yield* flee(s, a, here);
    a.lift = 0;
    if (!(yield* perform(s, a, Math.random() < 0.5 ? 1 : 2, stop))) return a.lost > 1.5 ? s.remove(a) : yield* flee(s, a, here);
    const next: Ledge | null = kind !== "ducks" && here.on && Math.random() < 0.6 ? s.ledge(kind, undefined, here.on) : null;
    if (next) {
      const land = clamp(a.x, next.x0, next.x1);
      if (Math.hypot(land - a.x, next.y - a.y) < 460) {
        yield* leap(s, a, land, next.y, 90, 0.75);
        a.on = next.on;
        here = next;
      }
    }
  }
  yield* rise(s, a, false);
  s.remove(a);
}

/** The ghost runs from the snake, then turns around. */
function* chase(s: Stage, l: Ledge): Act {
  const gap = 150 * s.scale;
  const g = place(s, "ghost", l, l.x0 + gap, { dir: 1 });
  const a = place(s, "snake", l, l.x0, { dir: 1, length: s.phone ? 7 : 11 });
  const stop = () => scared(s, g) || g.lost > 1.5;
  yield* together(rise(s, g), rise(s, a));
  yield* together(walk(s, g, l.x1, 120, stop), walk(s, a, l.x1 - gap, 120, stop));
  g.dir = -1;
  yield* together(perform(s, g, 1, stop, "boo"), perform(s, a, 1, stop, "sneeze"));
  yield* together(walk(s, g, l.x0 + gap, 150, stop), walk(s, a, l.x0, 150, stop));
  yield* together(rise(s, g, false), rise(s, a, false));
  s.remove(g);
  s.remove(a);
}

/* ---------- Rare ---------- */

/** Nine birds cross the sky in the shape of Cygnus, with Albireo in front. */
function* cygnus(s: Stage): Act {
  const a = s.add("cygnus", -200, 0, { pose: "fly" });
  const top = Math.max(300, innerHeight * 0.42);
  const forms = perform(s, a, 9);
  while (a.x < s.view.x1 + 190) {
    a.x += 120 * s.scale * s.dt;
    // Stays with the window, like the sky does.
    a.y = s.view.y0 + top - (a.x / s.view.x1) * 46;
    if (a.x > 0) forms.next();
    yield;
  }
  s.remove(a);
}

/** Nobody has moved for a while: everyone comes out to dance along the bottom of the screen. */
export function* party(s: Stage, local: Kind, idle: () => boolean): Act {
  const cast: Kind[] = s.phone ? ["goose", local === "snake" ? "robot" : local, "dog"] : ["cat", "dog", "drummer", "goose", ...(local === "drummer" || local === "cat" ? [] : [local]), "robot"];
  const vw = s.view.x1;
  const y = s.view.y1 - 3;
  const band = cast.map((kind, i) => s.add(kind, ((i + 0.5) * vw) / cast.length, y, { rise: 0, pose: kind === "dog" || kind === "cat" ? "sit" : "walk" }));
  const dance = function* (a: Actor, i: number): Act {
    yield* pause(s, i * 0.35, () => !idle());
    if (idle()) yield* rise(s, a);
    let t0 = s.now;
    for (let t = 0; t < 24 && idle(); t += s.now - t0) {
      t0 = s.now;
      yield* perform(s, a, 1, () => !idle());
      yield;
    }
    a.tilt = 0;
    a.lift = 0;
    yield* walk(s, a, i < cast.length / 2 ? -80 : vw + 80, 420);
    s.remove(a);
  };
  yield* together(...band.map(dance));
}

/* ---------- Who lives where ---------- */

/** The character that belongs to a page. Null keeps the page empty. */
export function resident(path: string, discipline?: string): Kind | null {
  if (path === "/cv") return null;
  const by: Record<string, Kind> = { web: "cursor", watch: "runner", "3d": "cube", game: "ghost" };
  if (discipline) return by[discipline];
  const pages: Record<string, Kind> = {
    "/": "astronaut", "/websites": "cursor", "/watch-faces": "runner", "/3d-worlds": "cube", "/games": "ghost", "/desk": "cat",
    "/lab": "robot", "/about": "drummer", "/village": "ducks", "/canal-town": "ducks", "/twin": "astronaut",
  };
  return pages[path] ?? pick<Kind>(["cursor", "runner", "cube", "ghost", "robot"]);
}

/** A play about a headline: null when there is none on the screen that can be used. */
const withTitle = (need: number, name: string, act: (s: Stage, t: Title) => Act, letters: boolean): Play => ({
  name,
  need,
  run: (s) => {
    const t = letters && !s.canSteal ? null : s.title();
    return t && act(s, t);
  },
});

export function plays(local: Kind): Play[] {
  const onLedge = (name: string, need: number, kind: Kind, act: (s: Stage, l: Ledge, x: number) => Act, room?: (s: Stage) => number): Play => ({
    name,
    need,
    run: (s) => {
      // Never two of the same at once.
      if ([...s.actors].some((x) => x.kind === kind)) return null;
      const at = run(s, kind, room?.(s));
      return at && act(s, at.l, at.x);
    },
  });
  const wide = (s: Stage) => (s.phone ? 260 : 420);
  const list: Play[] = [
    withTitle(1, "theft", (s, t) => theft(s, t, false), true),
    withTitle(2, "rescue", (s, t) => theft(s, t, true), true),
    withTitle(1, "knock", knock, true),
    withTitle(1, "birds", (s, t) => birds(s, t, false), false),
    withTitle(2, "ambush", (s, t) => birds(s, t, true), false),
    onLedge("fetch", 1, "dog", fetch),
    onLedge("nap", 1, "cat", (s, l, x) => nap(s, l, x, false)),
    onLedge("visit", 2, "cat", (s, l, x) => nap(s, l, x, true), wide),
    onLedge("graze", 1, "snake", graze, (s) => (s.phone ? 230 : 340)),
    { name: "cygnus", need: 1, run: cygnus },
  ];
  if (local === "ghost") list.push(onLedge("chase", 2, "ghost", chase, wide));
  if (local !== "cat") list.push(onLedge("local", 1, local, (s, l, x) => stroll(s, local, l, x)));
  return list;
}
