"use client";

import { useEffect, useState, useSyncExternalStore, type RefObject } from "react";

/** Pauses WebGL render loops while their section is off screen. */
export function useInView(ref: RefObject<Element | null>, margin = "200px") {
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), {
      rootMargin: margin,
    });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, margin]);
  return inView;
}

let webgl: boolean | undefined;
const noop = () => () => {};

/** WebGL availability: null during server render, then true or false on the client. */
export function useWebGL(): boolean | null {
  return useSyncExternalStore(
    noop,
    () => (webgl ??= hasWebGL()),
    () => null,
  );
}

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}
