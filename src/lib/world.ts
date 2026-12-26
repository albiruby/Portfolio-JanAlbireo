import type { RenderMode } from "@/components/three/HeroScene";

/*
 * The archipelago stands still behind the home page and shows wherever a section has `data-world`.
 * Scrolling only moves the camera. The scene measures those sections itself, once per frame, so these
 * values are plain data and never React state.
 */
export const world = {
  /** The stop on the trip: 0 is the opening view, 1 the print shop, 2 to 5 the four craft islands. */
  at: 0,
  /** 0 to 1: how far the camera has pulled back at the contact section. */
  far: 0,
  /** 1 to 0 while the page opens: the same pull back, played backwards from two stars to the islands. */
  dive: 0,
  /** 0 to 1: darkens the world behind long text. */
  shade: 0,
  mode: 1 as RenderMode,
  /** Someone holds the mouse down, so time runs faster. */
  hold: false,
  /** This device draws the scene too slowly for a flight. Pages then change with the normal wipe. */
  slow: false,
};

const clamp = (v: number) => Math.max(0, Math.min(1, v));
export const ease = (v: number) => {
  const t = clamp(v);
  return t * t * (3 - 2 * t);
};

export const FIRST_STOP = 2;
/** Four islands, three crossings. The camera rests at each island before it moves on. */
export const CROSSINGS = 3;

const part = (name: string) => document.querySelector(`main:not([style*="display: none"]) [data-world="${name}"]`)?.getBoundingClientRect();

/** Turns the place of the sections on the screen into a place on the trip. */
export function measureWorld() {
  if (world.dive > 0) {
    world.at = world.shade = 0;
    world.far = world.dive;
    return;
  }
  const vh = window.innerHeight;
  const hero = part("hero");
  const story = part("story");
  const work = part("work");
  const contact = part("contact");
  if (!hero || !story || !work || !contact) return;

  if (contact.top < vh) {
    world.at = 0;
    // The section is taller than the screen. The pull ends a little before its last picture.
    world.far = clamp((vh * 0.85 - contact.top) / (contact.height - vh * 0.2));
    world.shade = 0;
    return;
  }
  world.far = 0;
  const walked = clamp(-work.top / Math.max(1, work.height - vh)) * CROSSINGS;
  const leg = Math.min(CROSSINGS - 1, Math.floor(walked));
  world.at = ease(-hero.top / hero.height) + ease(1 - work.top / vh) + leg + ease((walked - leg - 0.2) / 0.6);
  world.shade = ease(1.25 - Math.abs(story.top + story.height / 2 - vh / 2) / (vh * 0.62));
}

/** True when enough of the world is in view to start or end a flight there. */
export function worldInView() {
  const vh = window.innerHeight;
  return ["hero", "story", "work", "contact"].some((name) => {
    const r = part(name);
    return r && Math.min(vh, r.bottom) - Math.max(0, r.top) > vh * 0.35;
  });
}

/** Changes how the islands are drawn. */
export function drawWorldAs(mode: RenderMode) {
  world.mode = mode;
}

/* ---------- Holding makes time run ---------- */

let since = 0;
let lasted = 0;
export function startHold() {
  world.hold = true;
  since = performance.now();
}
export function endHold() {
  if (!world.hold) return;
  world.hold = false;
  lasted = performance.now() - since;
}
/** Letting go after a long hold is not a click on an island. */
export const wasHeld = () => lasted >= 300;
