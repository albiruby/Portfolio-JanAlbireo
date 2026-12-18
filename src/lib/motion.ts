"use client";

import { useSyncExternalStore } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export { gsap, ScrollTrigger };

/** Shared, mutable scroll state written by Lenis and read inside render loops (never React state). */
export const scrollState = { velocity: 0, progress: 0 };

const QUERY = "(prefers-reduced-motion: reduce)";

function subscribe(cb: () => void) {
  const mq = window.matchMedia(QUERY);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

/** True when the visitor asked for reduced motion. Server render assumes motion is allowed. */
export function useReducedMotion() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false,
  );
}

/** Split a string into per-letter spans, keeping words together on one line. */
export function splitWords(text: string) {
  let i = 0;
  return text.split(" ").map((word) => ({
    word,
    chars: [...word].map((ch) => ({ ch, i: i++ })),
  }));
}
