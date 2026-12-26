import type { Discipline } from "@/data/projects";

/*
 * The flights between the home page and the page of a craft. The home scene dives into the landmark on
 * that craft's island; its last picture stays on screen (see fx/Flight.tsx) while the page behind it
 * changes; the page then shows the same landmark in the same place. Going home plays it backwards.
 * These values are read inside render loops, so they are plain data and never React state.
 */

/** The page each island leads to. */
export const ISLAND_PATH: Record<Discipline, string> = {
  web: "/websites",
  watch: "/watch-faces",
  "3d": "/3d-worlds",
  game: "/games",
};
export const islandOf = (path: string) => (Object.keys(ISLAND_PATH) as Discipline[]).find((id) => ISLAND_PATH[id] === path);

/** `in`: home is diving. `landed`: waiting for the page. `out`: leaving it, then flying back over home. */
type Phase = "idle" | "in" | "landed" | "out";

export const flight = {
  phase: "idle" as Phase,
  /** The island this flight goes to or comes from. */
  to: "watch" as Discipline,
  /** 0 is the home view, 1 is right in front of the landmark. */
  t: 0,
  /** Counts the flights home, so a scene that stays alive can tell a new one from the last. */
  returns: 0,
  /** The visitor pressed something during the flight: finish it quickly. */
  rush: false,
  /** Set by the home page. Returns false while its islands are out of view: "not now". */
  takeoff: null as ((to: Discipline) => boolean) | null,
  /** Set by the page of a craft: draws its landmark in the parking place and hands over that canvas. */
  picture: null as (() => HTMLCanvasElement | null) | null,
  /** Freezes a picture over the page. Set by fx/Flight.tsx, like the two below. */
  cover: null as ((source: HTMLCanvasElement, fadeMs: number) => void) | null,
  uncover: null as ((fadeMs: number) => void) | null,
  /** Opens a page after the dive. */
  open: null as ((path: string) => void) | null,
};

export function setPhase(phase: Phase, t = flight.t, to = flight.to) {
  if (phase === "out" && flight.phase !== "out") flight.returns++;
  flight.phase = phase;
  flight.to = to;
  flight.t = t;
  flight.rush = false;
  // Styles that hide the text of the home page during a flight look at this.
  const { dataset } = document.documentElement;
  if (phase === "idle") delete dataset.flight;
  else dataset.flight = phase;
}

/** The dark drawing sheet of the watch pages, as drawn by the CSS, the overlay and the shader. */
export const SHEET = { paper: "#0a0b0f", ink: "#e9e8e4", fine: { step: 24, opacity: 0.022 }, bold: { step: 120, opacity: 0.055 } };
