"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { prefersReducedMotion } from "@/lib/raster";

type MisregisteredTitleProps = {
  children: ReactNode;
  className?: string;
};

/**
 * A heading printed twice: the ink plate stays put while a second plate drifts with
 * the pointer, like a two-colour print whose plates were not lined up.
 */
export function MisregisteredTitle({ children, className = "" }: MisregisteredTitleProps) {
  const ghostRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const ghost = ghostRef.current;
    if (!ghost || prefersReducedMotion() || !window.matchMedia("(pointer: fine)").matches) return;

    let raf = 0;
    let x = 0;
    let y = 0;
    let tx = 0;
    let ty = 0;
    const loop = () => {
      x += (tx - x) * 0.08;
      y += (ty - y) * 0.08;
      ghost.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.05 ? requestAnimationFrame(loop) : 0;
    };
    const onMove = (e: PointerEvent) => {
      // Up to 10px of drift, strongest at the edges of the window.
      tx = ((e.clientX / window.innerWidth) * 2 - 1) * -10;
      ty = ((e.clientY / window.innerHeight) * 2 - 1) * -6;
      if (!raf) raf = requestAnimationFrame(loop);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <h1 className={`relative isolate ${className}`}>
      <span
        ref={ghostRef}
        aria-hidden="true"
        className="misreg-ghost pointer-events-none absolute inset-0 select-none motion-reduce:hidden"
        style={{ transform: "translate3d(-4px, 3px, 0)" }}
      >
        {children}
      </span>
      <span className="relative">{children}</span>
    </h1>
  );
}
