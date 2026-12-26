/*
 * What each character can do on the spot. Together with the ways it gets around, listed in `GAITS`, every
 * one of them has 25 moves.
 *
 * A move is a line: its seconds, a pose if it needs one, a sign after an asterisk, and then joints with
 * their keys. A single key is held, several are passed one after the other, and `x3` runs them three times.
 * Everything starts and ends at rest, except for turns and steps, which end on the last key.
 */
import { FORMATIONS, REST, rig, type Joint, type Kind, type Pose, type Prop, type Rig } from "./sprites";

type Mover = Exclude<Kind, "food">;

/** The ways of moving that belong to a play instead of a line below. */
export const GAITS: Record<Mover, string[]> = {
  goose: ["walk", "run", "peck", "honk", "fly"],
  dog: ["walk", "run", "sit"],
  cat: ["walk", "run", "sit", "bat", "sleep", "stalk", "jump"],
  bird: ["perch", "peck", "fly"],
  snake: ["slither"],
  astronaut: ["moonwalk"],
  cursor: ["walk"],
  runner: ["run"],
  cube: ["roll"],
  ghost: ["float"],
  robot: ["drive", "pick up"],
  drummer: ["march"],
  ducks: ["parade"],
  cygnus: ["swan"],
};

const LINES: Record<Exclude<Mover, "cygnus">, Record<string, string>> = {
  goose: {
    stretch: "1.8 hy -8 hx 1 head -0.25 sy 0.05",
    spread: "2 wing 1 hy -3",
    flap: "1.8 wing 1 0.1 x4 hop 5 0 x4",
    preen: "2.6 hx -19 hy 4 head 2.7 mouth 0.6 0 x5",
    bob: "1.8 hy 9 -2 x4 hx 2 -1 x4",
    sway: "2.2 hx 5 -5 x3 hy 3 0 x3 head 0.2 -0.2 x3",
    hiss: "1.8 *bang hx 9 hy 11 mouth 1 wing 0.5 head 0.2",
    wag: "1.6 tail 0.9 -0.8 x5 lean 0.05 -0.05 x5",
    flamingo: "2.6 leg 1 eye 1 hy 3",
    kick: "1.2 leg 0 1.1 0 leg2 -0.6 1.5 0 lean 0.08 -0.16 0",
    nap: "3.4 *zzz sy -0.2 hx -13 hy 17 eye 1 head 1.1",
    sneeze: "1.5 *dust hx -4 -5 9 0 hy -3 -4 8 0 head -0.4 -0.5 0.7 0 mouth 0 0.2 1 0",
    moonwalk: "2.2 step -6 slide -11 9 hy 2 -1 x3",
    pirouette: "1.8 yaw 2 wing 0.7 hy -4",
    somersault: "1.4 spin 1 hop 12 wing 0.4",
    drink: "2.6 bend 0.95 0.95 0 0 hy 0 0 -8 -8 head 0 0 -0.8 -0.8 mouth 0.3 0 x3",
    graze: "2.2 bend 0.95 0.72 x4 mouth 0.8 0 x4",
    laugh: "1.8 mouth 1 0.2 x5 head -0.5 -0.25 x5 sy 0.05 -0.05 x5",
    stomp: "1.8 step 6 sy -0.12 0.04 x4 *bang",
    bow: "2 bend 0.7 wing 0.8 lean 0.1 eye 1",
  },
  dog: {
    bark: "1.4 sit *bang mouth 1 0 x3 head -0.25 0 x3 hy -2 0 x3",
    howl: "2.4 sit *note head -1.05 mouth 0.55 eye 1 hy -2",
    sniff: "2.2 hx 4 hy 17 15 x5 head 0.6 step 2",
    shake: "2 sit arm 0.8 0.55 x3 head 0.15",
    beg: "2.4 sit arm 0.8 1 x3 arm2 1 0.8 x3 lean -0.2 hop 1",
    highfive: "1.6 sit *star arm 0 1.6 1.6 0 head -0.3 mouth 0.5",
    chasetail: "2 yaw 3 lean 0.06 hx -3 hy 4 tail 0.8 step 6",
    playbow: "2 lean 0.24 hop 4 arm -0.3 arm2 -0.3 tail 0.5 -0.4 x4 mouth 0.5",
    rollover: "1.9 lie spin 1 mouth 0.4 arm 1",
    playdead: "2.8 lie spin 0.5 0.5 0.5 0 eye 1 mouth 0.3 arm 0.8",
    scratch: "2 sit head 0.5 0.35 x6 hx -2 hy 3 lean 0.1 arm2 0 0.3 x6 eye 1",
    tilt: "1.8 sit *huh head 0.5 0.5 -0.45 -0.45 hy 1",
    shakeoff: "1.5 *drop yaw 0.06 -0.06 x6 0 sx 0.06 -0.06 x6 wing 0.9 -0.4 x6 tail 0.5 -0.5 x7",
    yawn: "2 sit mouth 0 1.3 1.3 0 head -0.45 eye 1",
    stretch: "2.2 sx 0.12 lean 0.17 hop 2 hy 5 head -0.3 eye 1 leg 0.4",
    nap: "3.4 lie *zzz hx 3 hy 8 head 0.12 eye 1 sy 0.05 0 x3",
    dig: "2 lean 0.12 arm 0.9 0 x6 arm2 0 0.9 x6 hy 9 head 0.4 *dust",
    pounce: "1.3 sy -0.2 0.1 0 hop 0 14 0 slide -6 10 0 arm 0 1.2 0 arm2 0 1.2 0",
    wag: "1.8 tail 0.9 -0.7 x6 mouth 0.5 lean 0.03 -0.03 x6",
    lick: "1.8 sit arm 0.8 hx 2 hy 6 head 0.55 0.35 x4 mouth 0.35 0.1 x4 eye 1",
    backflip: "1.4 spin -1 hop 11 arm 0.8 arm2 0.8",
    catch: "1.5 *ball hop 0 13 13 0 lean 0 -0.35 -0.3 0 mouth 0 1 0.2 0 head -0.4",
  },
  cat: {
    yawn: "2 sit mouth 0 1 1 0 head -0.35 eye 1",
    stretch: "2.4 lean 0.16 hop 3 sx 0.1 hy 6 eye 1 tail 0.5 arm -0.4 arm2 -0.4",
    washpaw: "2.2 sit arm 0.95 hx 2 hy 6 head 0.4 0.25 x4 mouth 0.2 0 x4 eye 1",
    washface: "2.4 sit arm 1.35 0.8 x4 head 0.3 0 x4 eye 1",
    arch: "2 *bang q 1 tail -0.7 hy 3 mouth 0.7 sx -0.08",
    knead: "2.4 arm 0.35 0 x4 arm2 0 0.35 x4 eye 1 hy 2 0 x4",
    chatter: "1.7 crouch mouth 0.45 0 x8 hy -2 tail 0.2 -0.2 x3",
    swish: "2.2 sit tail 0.45 -0.35 x4 head 0.08 -0.08 x2",
    loaf: "2.8 crouch arm 0.6 arm2 0.6 leg 0.6 leg2 0.6 hop -8 eye 1 tail -0.6",
    rollover: "2.2 spin 0.5 0.55 0.45 0.5 0 eye 1 arm 0.8 0.3 x3 arm2 0.3 0.8 x3",
    tilt: "1.8 sit *huh head 0.45 0.45 -0.4 -0.4",
    boxing: "1.8 sit arm 1 0.4 x5 arm2 0.4 1 x5 lean -0.08",
    wiggle: "1.6 crouch slide 1.4 -1.4 x5 tail 0.5 -0.5 x5 hy 3",
    backflip: "1.4 jump spin -1 hop 9",
    sneeze: "1.4 sit *dust head -0.3 -0.4 0.6 0 hy -1 -2 5 0 eye 0 1 1 0",
    purr: "2.6 sit *heart sx 0.02 -0.02 x9 eye 1 head -0.15",
    stand: "2.2 sit sy 0.2 sx -0.12 hy -4 arm 0.6 arm2 0.75 head -0.2",
    startle: "1.2 *bang hop 0 20 0 q 0 1 0 leg 0.8 arm 0.8 tail -0.8",
  },
  bird: {
    chirp: "1.4 sit mouth 1 0 x4 head -0.35 0 x4 hy -1.5 0 x4",
    sing: "2.4 sit *note head -0.6 mouth 0.9 0.4 x5 sy 0.08 eye 1 tail -0.3",
    hops: "1.6 sit hop 5 0 x4 sy -0.1 0.06 x4",
    about: "1.4 sit yaw 0.5 0.5 1 hop 4 0 x2",
    preen: "2.2 sit hx -9 hy 7 head 2.4 mouth 0.4 0 x5 wing 0.2",
    stretchwing: "1.8 sit wing 0.9 leg 0.6 lean 0.1",
    flutter: "1.3 sit wing 0.9 -0.3 x7",
    tilt: "1.6 sit *huh head 0.55 0.55 -0.5 -0.5",
    look: "1.8 sit hx -3 -3 2 2 0 head -0.15 0 0.1",
    flicktail: "1.4 sit tail 0.7 -0.2 x5",
    fluff: "2.2 sit sx 0.22 sy 0.12 hy 2 eye 1",
    shake: "1.3 sit yaw 0.07 -0.07 x8 0 sx 0.12 -0.04 x8 *dust",
    nap: "3.2 sit *zzz hx -4 hy 4 head 1.5 eye 1 sx 0.12",
    oneleg: "2.4 sit leg 1 sy 0.05 eye 1",
    drink: "2.2 crouch lean 0.15 0.15 -0.35 -0.35 mouth 0.3 0 x3",
    court: "2.2 sit *heart lean 0.28 0 x3 wing 0.35 tail -0.8 sx 0.1",
    sidestep: "2 sit slide 7 7 -7 -7 hop 2 0 x6",
    pirouette: "1.5 sit yaw 2 wing 0.6 hop 3",
    somersault: "1.2 sit spin 1 hop 9 wing 0.3",
    hover: "1.8 fly hop 0 12 13 11 0 lean -0.25",
    wipebill: "1.6 crouch head 0.4 -0.3 x5 hx 1 -1 x5",
    tall: "1.6 sit *bang sy 0.24 sx -0.12 hy -2",
  },
  snake: {
    coil: "3 q 1",
    hiss: "1.7 *bang mouth 1 hy -9 hx -4",
    strike: "1.3 hx -16 -20 16 0 hy -9 -11 -2 0 mouth 0 0.4 1 0",
    cobra: "2.4 hy -20 wing 1 hx -6 -2 x2",
    charm: "2.8 *note hy -18 hx -9 5 x3 wing 0.5",
    rattle: "1.8 tail 1.1 0.7 x7",
    nap: "3.4 *zzz q 1 eye 1 hy 6",
    stretch: "1.8 sx 0.3 leg -0.85 eye 1",
    scrunch: "1.6 sx -0.38 leg 0.8 leg2 0.4",
    bigwave: "2 leg 1.1 step 3",
    ripple: "1.6 leg2 1.5 leg -0.4 step 4",
    periscope: "2.2 hy -26 -26 -20 -26 hx 4 -8 4",
    nod: "1.6 hy -14 -5 x4",
    no: "1.6 hx 5 -7 x4 hy -9",
    yawn: "2 mouth 0 1.3 1.3 0 eye 1 hy -11",
    corkscrew: "1.6 yaw 2 leg 0.4",
    spring: "1.7 q 0 1 0.2 0 hop 0 0 20 0 sy 0 -0.2 0.2 0",
    pancake: "1.7 sy -0.45 leg -0.9 eye 1",
    gulp: "2.4 arm 0.05 0.85",
    boogie: "2.2 leg 0.8 -0.6 x4 hy -9 0 x4 tail 0 0.7 x4",
    loop: "2 q 1 1 1 spin 1 hop 9",
    love: "2 *heart hy -12 eye 1 tail 0.9 hx -3",
    sneeze: "1.4 *dust hx -8 -10 9 0 hy -7 -9 2 0 mouth 0 0 1 0",
    reverse: "2 step -4 slide -16 12 leg 0.3",
  },
  astronaut: {
    wave: "2 arm 0.8 0.35 x4",
    salute: "1.8 arm 0.95 hx -0.5 lean -0.05",
    cheer: "1.8 *star arm 0.8 arm2 1.6 hop 8 0 x3",
    moonjump: "2.2 hop 0 24 24 0 leg 0.6 leg2 0.6 arm 0.6 arm2 1.2",
    somersault: "1.8 spin 1 hop 14",
    backflip: "1.6 spin -1 hop 17 arm 0.8",
    hover: "2.6 hop 12 9 x3 lean 0.12 -0.12 x2 leg 0.4 leg2 0.4 arm2 0.8",
    jetpack: "2.4 q 1 hop 0 22 22 0 lean 0.1",
    swim: "2.4 hop 11 lean 1 arm 1.2 -0.6 x3 arm2 -0.4 1.6 x3",
    tumble: "2.6 spin 0.35 0.6 1 hop 13 leg 0.8 arm 1",
    dance: "2 lean 0.14 -0.14 x4 arm 0.8 -0.5 x4 arm2 0.3 1.5 x4",
    clap: "1.6 arm 0.7 -0.2 x5 arm2 1.6 0.4 x5",
    stargaze: "2.4 *star head -0.55 hx -1 arm2 1.1",
    look: "2 hx 2 2 -5 -5 head 0.1 -0.2",
    headbang: "1.6 *note head 0.55 -0.2 x5",
    nap: "3.2 *zzz head 0.5 hy 3 eye 1 lean 0.05",
    starjump: "1.7 hop 9 0 x3 leg 1 0 x3 leg2 1 0 x3 arm2 1.6 0 x3 arm 0.9 -0.5 x3",
    glide: "2.2 step -4 slide -10 9",
    point: "1.8 *bang arm 0.35 lean 0.08 hx 1.5",
    bow: "1.8 lean 0.45 arm -0.9 arm2 -0.6",
    sneeze: "1.5 *dust head -0.35 -0.4 0.6 0 mouth 0 0 1 0 slide 0 0 -6 0",
    signal: "2 arm 0.8 -0.6 x3 arm2 0.3 1.6 x3 *bang",
    heart: "2 *heart arm 0.75 arm2 1.4 head 0.2 -0.2 x2 eye 1",
    twirl: "1.8 yaw 2 arm2 1.1 hop 5",
  },
  cursor: {
    click: "0.9 *spark sy 0 -0.24 0.08 0 hy 0 3 0",
    doubleclick: "1.2 *spark sy -0.22 0.06 x2 lean 0.06 0 x2",
    drag: "2 lean 0.42 slide -9 9 arm 0.9 step 4",
    jump: "1.3 sy -0.2 0.1 0 hop 0 16 0",
    sneak: "2.2 hy 6 lean 0.16 step 4 eye 0.5 slide -5 6",
    look: "2 head -0.22 -0.22 0.24 0.24",
    wave: "1.8 arm 1.7 1.1 x4",
    bow: "1.8 head 0.8 arm 0.5",
    spin: "1.4 spin 1 hop 9",
    dash: "1.4 *dust step 10 lean 0.28 slide -6 9",
    dizzy: "2.2 *star head 0.3 -0.3 x3 lean -0.12 0.12 x3 eye 1",
    nap: "3.2 *zzz head 0.6 eye 1 hy 5",
    blink: "1.3 eye 1 0 x3 head 0.1 0 x3 hy 2 0 x3",
    shrug: "1.5 *huh arm 0.8 arm2 0.8 hy -3 head 0.12",
    kick: "1.2 leg 0 1 0 lean -0.16",
    tap: "2 step 12 hop 2 0 x6 arm 0.3 arm2 0.3",
    glide: "2.2 step -6 slide -11 10 arm2 0.4",
    pushup: "2 lean 1.05 1.35 x3 hop 5",
    salute: "1.6 arm 1.9 head -0.08",
    laugh: "1.7 mouth 1 0.3 x5 head -0.2 -0.08 x5 eye 1",
    sneeze: "1.4 *dust head -0.35 -0.45 0.6 0 mouth 0 0 1 0",
    cheer: "1.7 arm 1.8 arm2 1.8 hop 9 0 x3 mouth 0.8",
    twirl: "1.4 yaw 2 hop 5",
    love: "1.9 *heart lean 0.14 -0.14 x2 eye 1 arm 0.6 arm2 0.6",
  },
  runner: {
    armcircles: "2 arm 2.8 -0.4 x3 arm2 -0.4 2.8 x3",
    quadstretch: "2.4 leg -1.5 arm -0.9 lean 0.06",
    jacks: "1.8 hop 7 0 x4 leg 0.8 0 x4 leg2 -0.8 0 x4 arm 2.9 0 x4 arm2 2.9 0 x4",
    squat: "2 sy -0.22 0 x3 arm 1.5 arm2 1.5",
    highknees: "1.8 leg 1.5 0 x5 leg2 0 1.5 x5 hop 2 0 x5",
    buttkicks: "1.8 leg -1.3 0 x5 leg2 0 -1.3 x5",
    lunge: "2.2 leg 1.1 leg2 -1 sy -0.12 arm 0.4",
    crouchstart: "2 bend 0.95 leg -0.8 leg2 0.8 sy -0.14 arm 0.6 arm2 0.6",
    finish: "1.8 *star arm 2.9 arm2 2.7 lean -0.12 mouth 0.8 hop 3 0 x3",
    sweat: "1.7 *drop arm 2.4 2.1 x3 head 0.2 eye 1",
    breathe: "2.2 bend 0.5 0.6 x3 mouth 0.8 0.2 x3 arm 0.2 arm2 0.2",
    toetouch: "2.2 bend 1.7 1.5 x3 arm 1.3 arm2 1.3",
    hurdle: "1.3 hop 0 15 0 leg 0 1.6 0 leg2 0 -1.4 0 arm 1.6",
    cartwheel: "1.7 spin 1 hop 9 leg 0.8 leg2 -0.8 arm 2.9 arm2 2.5",
    backflip: "1.5 spin -1 hop 15 leg 1 leg2 1",
    sidebend: "2.2 bend 0.35 -0.35 x2 arm 2.7 arm2 2.9",
    boxing: "1.8 arm 1.5 0.5 x5 arm2 0.5 1.5 x5 hop 2 0 x5",
    disco: "2.2 *note arm 2.4 0.4 x4 lean 0.08 -0.08 x4 leg 0.4 0 x4",
    glide: "2.2 step -4 slide -10 8",
    toss: "1.9 q 0 1 0 arm 1 2.4 1 0 head -0.35",
    dribble: "2 q 0.45 0 x4 arm 1.2 0.7 x4 bend 0.2",
    bow: "1.8 bend 0.95 arm -0.6 eye 1",
    wave: "1.8 arm 2.8 2.2 x4 mouth 0.6",
    nap: "3 *zzz bend 0.3 head 0.7 eye 1 hx 4",
  },
  cube: {
    hop: "1.6 hop 11 0 x3 sy -0.14 0.08 x3",
    squash: "1.4 sy -0.42 sx 0.24 eye 0.5",
    stretch: "1.6 sy 0.34 sx -0.2 hy -3 hx -1",
    jelly: "1.8 sx 0.16 -0.14 x5 sy -0.14 0.14 x5",
    flip: "1.3 spin 1 hop 15",
    backflip: "1.8 spin -2 hop 20",
    top: "1.8 yaw 3 hop 3 eye 0.6",
    balance: "2.2 lean 0.42 0.36 x3 hop 4",
    standup: "2 leg 1 hy -1",
    stroll: "2.4 leg 1 step 6 lean 0.04 -0.04 x3",
    tapdance: "2 *note leg 0.8 step 12 hop 2 0 x5",
    lid: "1.8 *star q 1 hy -2 mouth 0.6",
    popcorn: "2 q 0.7 0 x5 hop 3 0 x5",
    sleepyblink: "1.6 eye 1 0 x3 sy -0.12 0 x3 hy 2 0 x3",
    look: "2.2 hx -6 -6 5 5 hy 0 -3 0 lean -0.07 -0.07 0.07 0.07",
    yawn: "2 mouth 0 1.2 1.2 0 eye 1 sy 0.1",
    sneeze: "1.4 *dust sx -0.1 -0.12 0.2 0 mouth 0 0 1 0 q 0 0 0.6 0 eye 0 1 1 0",
    nap: "3.2 *zzz eye 1 sy -0.1 -0.02 x3 hy 3",
    dizzy: "2.2 *spark hx 3 -3 x4 hy -2 2 x4 lean 0.1 -0.1 x2",
    laugh: "1.7 mouth 1 0.3 x5 sy 0.07 -0.05 x5 eye 1",
    grow: "1.8 sx 0.3 sy 0.3 mouth 0.5",
    shrink: "1.8 *drop sx -0.42 sy -0.42 hy -2",
    kick: "1.4 leg 1 step 1 lean -0.2 slide 0 5 0",
    surprise: "1.4 *bang hop 0 9 0 mouth 1 eye -0.4 q 0 0.4 0",
  },
  ghost: {
    boo: "1.5 *bang sx 0.2 sy 0.18 arm 1.4 arm2 1.4 mouth 1",
    tall: "1.9 q 1 sx -0.12",
    shrink: "1.8 sx -0.45 sy -0.45 eye 1",
    melt: "2.2 sy -0.68 sx 0.32 hy 3",
    wave: "1.9 arm 1.7 0.8 x4 lean -0.08",
    hug: "2 *heart arm 0.6 arm2 0.6 eye 1 lean 0.12",
    look: "2.2 hx -5 -5 2 2",
    twirl: "1.6 yaw 2 hop 5",
    loop: "1.7 spin 1 hop 14",
    swoop: "1.9 slide -9 9 0 hop 9 0 9 0 lean 0.35 0.3 -0.2 0",
    shiver: "1.7 *drop slide 1 -1 x9 sy -0.06 mouth 0.3",
    laugh: "1.8 mouth 1 0.3 x5 hop 2 0 x5 eye 1",
    nap: "3.2 *zzz eye 1 sy -0.12 -0.04 x3 hy 3",
    yawn: "2 mouth 0 1.4 1.4 0 eye 1 q 0.35 arm 1.2",
    sway: "2.4 *note lean 0.22 -0.22 x3 arm 0.7 0.1 x3 arm2 0.1 0.7 x3",
    rise: "2.2 hop 0 15 15 0 hy -2 arm 0.4 arm2 0.4",
    flamenco: "2 arm 1.7 0.4 x3 arm2 0.4 1.7 x3 hop 3 0 x6",
    puff: "1.8 sx 0.3 sy 0.06 mouth 0.4 eye 0.4",
    flat: "1.4 sy -0.45 0.2 0 sx 0.3 -0.12 0",
    sneeze: "1.4 *dust lean -0.2 -0.25 0.35 0 mouth 0 0.2 1 0 eye 0 1 1 0",
    bow: "1.8 lean 0.6 arm 0.3 eye 1",
    peekaboo: "2.2 sy -0.85 -0.85 0.1 0 arm 0 0 1.4 0 arm2 0 0 1.4 0 mouth 0 0 1 0",
    clap: "1.6 arm 0.7 0.2 x5 arm2 0.7 0.2 x5",
    dizzy: "2.2 *star hx 2 -4 x4 hy 2 -2 x4 lean 0.14 -0.14 x2",
  },
  robot: {
    wave: "1.9 arm 0.42 -0.1 x4 mouth 0.6",
    antenna: "1.7 *spark q 1 0.2 x3",
    periscope: "2.2 hy -17 head 0 -0.2 0.2",
    headspin: "1.8 head 0.35 -0.35 x5 hy -4",
    nod: "1.5 head 0.3 -0.1 x4",
    no: "1.6 hx 3 -3 x4 tail 0.4 -0.4 x4",
    disco: "2.2 *note arm 0.9 -0.6 x4 arm2 0.2 0.9 x4 lean 0.07 -0.07 x4",
    salute: "1.7 arm 0.85 head -0.1 hy -2",
    reboot: "2.4 eye 1 head 0.45 0.45 0 hy 3 3 -4 0 arm -0.8",
    glitch: "1.6 *bang slide 2 -2 x8 head 0.25 -0.2 x6 tail 0.6 -0.6 x7",
    scan: "2.4 hx -4 6 x2 hy -7 tail 0.3 -0.3 x2",
    jump: "1.4 sy -0.16 0.08 0 hop 0 15 0 arm 0 0.8 0",
    spin: "1.6 yaw 2 arm2 0.5",
    bow: "1.8 lean 0.38 arm -0.6 eye 1",
    laugh: "1.7 mouth 1 0.2 x5 head -0.15 0.1 x5 sy 0.04 -0.03 x5",
    flex: "1.9 *star arm 0.75 1 x3 arm2 0.85 1 x3 hy -2",
    nap: "3.2 *zzz eye 1 head 0.35 hy 2 tail 0.6 arm -0.7",
    love: "2 *heart q 0.6 arm2 0.6 arm 0.4 mouth 0.7 lean 0.06 -0.06 x2",
    point: "1.7 *huh arm -0.15 lean 0.06 hx 2",
    hammer: "1.9 arm 0.4 -0.8 x4 sy 0.02 -0.05 x4",
    wheelie: "1.9 lean -0.32 -0.26 x2 hop 3 step 6",
    reverse: "2 step -8 slide -8 8 eye 0.3 *bang",
    sneeze: "1.5 *dust head -0.35 -0.4 0.55 0 hy -2 -3 1 0 q 0 0 1 0",
  },
  drummer: {
    solo: "2.4 *note arm 0.9 0 x8 arm2 0 0.9 x8 head 0.2 -0.1 x4",
    roll: "1.8 arm 0.25 0 x12 arm2 0 0.25 x12 bend 0.16",
    crash: "1.5 *bang arm 1.3 1.3 -0.1 0 arm2 1.3 1.3 -0.1 0 hop 0 4 0",
    headbang: "1.8 *note head 0.6 -0.2 x5 hy 2 0 x5",
    shout: "1.6 mouth 1 head -0.4 arm 1.2 arm2 1.2",
    clicks: "1.6 arm 1 1.2 x4 arm2 1.25 1 x4",
    bow: "1.8 bend 0.55 eye 1 arm 0.3",
    jump: "1.5 hop 14 0 x2 leg 0.8 0 x2 leg2 0.8 0 x2 arm 1.1 arm2 0.8",
    kick: "1.2 leg 0 1 0 lean -0.14 arm 0.8",
    pirouette: "1.6 yaw 2 arm 1",
    sway: "2.4 lean 0.13 -0.13 x3 head -0.15 0.15 x3 eye 1",
    toss: "1.9 *star q 0 1 0 arm 1 arm2 1 head -0.35",
    duckwalk: "2 sy -0.2 step 6 slide -7 8 leg 0.4 0 x3",
    glide: "2.2 step -4 slide -10 8 head 0.12",
    salute: "1.6 arm 1.45 lean -0.05",
    onehand: "2 arm 0.8 0 x7 arm2 1.3 eye 1",
    nap: "3 *zzz head 0.5 hy 2 eye 1 bend 0.12 arm 0.05",
    sweat: "1.7 *drop arm2 1.2 1.05 x3 head -0.2 mouth 0.6 0.2 x3",
    laugh: "1.7 mouth 1 0.3 x5 bend -0.12 0 x5 eye 1",
    freeze: "2.2 lean -0.2 arm 1.3 arm2 0.35 leg 0.5",
    backflip: "1.5 spin -1 hop 15 arm 0.6",
    stomp: "1.8 leg 0.4 0 x5 sy 0.02 -0.07 x5 arm 0.7 0 x5",
    look: "1.9 *huh hx -2 -2 2 2 head -0.15 0.15 arm 0.1",
    love: "2 *heart head 0.22 -0.22 x3 eye 1 mouth 0.4 arm 0.35 0 x3",
  },
  ducks: {
    swim: "3 q 1 step 4 hy 1 -1 x4",
    dive: "2.2 q 1 bend 0 0.9 0.9 0 tail 0.5 -0.3 x3",
    splash: "2 *drop q 1 wing 1 -0.1 x5 hop 1 0 x5",
    quack: "1.4 *bang mouth 1 0 x3 hx 2 0 x3",
    chorus: "2.2 *note mouth 1 0.3 x4 head -0.5 eye 1 arm 0.4",
    flap: "1.7 wing 1 0 x5 hy -3",
    popcorn: "2.2 arm 1",
    leap: "1.5 hop 10 0 x2 wing 0.6 0 x2",
    preen: "2.4 hx -13 hy 9 head 2.5 mouth 0.4 0 x5",
    nap: "3.4 *zzz hx -9 hy 8 head 2.2 eye 1 sy -0.08 0 x2",
    bob: "1.8 hy 4 -2 x5",
    shaketail: "1.6 tail 0.7 -0.5 x6 bend 0.08 -0.02 x3",
    spread: "2 arm2 1 hx 1",
    huddle: "2.2 *heart arm2 -1.3 eye 1 wing 0.35",
    lookback: "2 hx -5 hy -1 head -0.4 arm 0.4",
    tall: "1.7 *huh hy -7 sy 0.1",
    stomp: "1.7 step 8 sy -0.08 0.02 x5",
    drink: "2.4 bend 0.35 0.35 -0.15 -0.15 head 0.3 0.3 -0.6 -0.6 mouth 0.3 0 x3",
    conga: "2.2 *note lean 0.05 -0.05 x5 step 5 arm 0.6 tail 0.4 -0.4 x5",
    sneeze: "1.4 *dust head -0.4 -0.5 0.6 0 hx -2 -3 4 0 mouth 0 0 1 0 arm 0 0 1 0",
    hiss: "1.6 hx 6 hy 7 head 0.3 mouth 0.8 wing 0.6 arm2 -0.7",
    tiptoe: "2.2 step 3 sy 0.14 hy -3 slide -5 6",
    laugh: "1.7 mouth 1 0.2 x5 sy 0.06 -0.05 x5 arm 0.5",
    sway: "2.4 bend 0.14 -0.14 x3 head -0.2 0.2 x3 eye 1",
  },
};

export type Move = {
  name: string;
  seconds: number;
  pose?: Pose;
  prop?: Prop;
  shape?: string;
  keys: [Joint, number[]][];
};

/** These end where they get to, because a whole turn or a pair of steps looks like the start. */
const STAY = new Set<Joint>(["spin", "yaw", "step"]);

function read(name: string, line: string): Move {
  const [seconds, ...words] = line.split(" ");
  const move: Move = { name, seconds: Number(seconds), keys: [] };
  let list: number[] | null = null;
  const close = () => {
    if (!list || !move.keys.length) return;
    const joint = move.keys[move.keys.length - 1][0];
    if (joint === "slide" && list.length > 1) list.push(0);
    if (STAY.has(joint)) list.unshift(0);
    else if (list.length === 1) list.splice(0, 1, 0, list[0], list[0], list[0], 0);
    else {
      list.unshift(0);
      if (list[list.length - 1]) list.push(0);
    }
  };
  for (const w of words) {
    if (w[0] === "*") move.prop = w.slice(1) as Prop;
    else if (/^x\d+$/.test(w)) list!.splice(0, list!.length, ...Array.from({ length: Number(w.slice(1)) }, () => [...list!]).flat());
    else if (/^-?[\d.]+$/.test(w)) list!.push(Number(w));
    else if (w in REST) {
      close();
      list = [];
      move.keys.push([w as Joint, list]);
    } else move.pose = w as Pose;
  }
  close();
  return move;
}

const all: Record<string, Move[]> = {};
/** The moves of one character. */
export function moves(kind: Kind): Move[] {
  if (kind === "food") return [];
  if (kind === "cygnus") return (all.cygnus ??= Object.keys(FORMATIONS).map((shape) => ({ name: shape, seconds: 5, shape, keys: [["q", [0, 1, 1, 1, 0]]] })));
  return (all[kind] ??= Object.entries(LINES[kind]).map(([name, line]) => read(name, line)));
}

/** A smooth curve through all keys: it slows down at each peak and never jumps. */
function through(keys: number[], k: number) {
  const at = Math.min(0.99999, Math.max(0, k)) * (keys.length - 1);
  const i = Math.floor(at);
  const t = at - i;
  const p = (j: number) => keys[Math.max(0, Math.min(keys.length - 1, j))];
  const slope = (j: number) => {
    const [a, b] = [p(j) - p(j - 1), p(j + 1) - p(j)];
    // Flat at the ends and at a peak, so nothing overshoots.
    return j <= 0 || j >= keys.length - 1 || a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  };
  const t2 = t * t;
  const t3 = t2 * t;
  return p(i) * (2 * t3 - 3 * t2 + 1) + slope(i) * (t3 - 2 * t2 + t) + p(i + 1) * (3 * t2 - 2 * t3) + slope(i + 1) * (t3 - t2);
}

/** The joints at one moment of a move. */
export function joints(move: Move, k: number, into: Rig = rig()): Rig {
  for (const [joint, keys] of move.keys) into[joint] = through(keys, k);
  return into;
}
