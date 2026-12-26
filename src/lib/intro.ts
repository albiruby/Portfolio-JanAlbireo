/*
 * The opening of the home page: dots draw a greeting, the four crafts and the name, fall into two stars, and the crash
 * opens the archipelago. The loader runs the clock (Loader.tsx), the world hooks into it here. These values
 * are read inside render loops, so they are plain data and never React state.
 */
export const intro = {
  /** The opening covers the world. The scene draws a few pictures to get ready and then waits. */
  covered: false,
  /** Those pictures are done: the scene can now move without a hitch. */
  warm: false,
  /** Set by the world. Dives from the two stars to the islands and calls `landing` when they are close. */
  open: null as ((landing: () => void) => void) | null,
  /** Set by the world: finishes the dive quickly. */
  hurry: null as (() => void) | null,
};

/** Seconds of the dive, and the part of it after which the words of the page come in. */
export const DIVE = { seconds: 3.6, landing: 0.62 };
