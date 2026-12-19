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
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};

/** Called when a 3D scene could not start after all. Every scene then shows its picture. */
export function failWebGL() {
  webgl = false;
  listeners.forEach((fn) => fn());
}

/** WebGL2 availability: null during server render, then true or false on the client. */
export function useWebGL(): boolean | null {
  return useSyncExternalStore(
    subscribe,
    () => (webgl ??= hasWebGL()),
    () => null,
  );
}

function hasWebGL() {
  try {
    // three.js and the print engine both need version 2. The test context is handed back at once.
    const gl = document.createElement("canvas").getContext("webgl2");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return !!gl;
  } catch {
    return false;
  }
}
