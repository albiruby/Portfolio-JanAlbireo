"use client";

import { useEffect, useRef } from "react";
import { prefersReducedMotion } from "@/lib/raster";

/**
 * A printer's registration mark that trails the pointer like a misaligned colour plate.
 * The system cursor stays as it is; this only adds the mark. Fine pointers only.
 */
export function RegistrationCursor() {
  const markRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mark = markRef.current;
    if (!mark) return;
    if (!window.matchMedia("(pointer: fine)").matches || prefersReducedMotion()) return;

    let x = -100;
    let y = -100;
    let tx = -100;
    let ty = -100;
    let raf = 0;
    let shown = false;

    const loop = () => {
      // Ease toward the pointer: the lag is the misregistration.
      x += (tx - x) * 0.18;
      y += (ty - y) * 0.18;
      mark.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.3 ? requestAnimationFrame(loop) : 0;
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      tx = e.clientX;
      ty = e.clientY;
      if (!shown) {
        shown = true;
        x = tx;
        y = ty;
        mark.style.opacity = "1";
      }
      const target = e.target as Element | null;
      mark.dataset.hot = target?.closest("a, button, [role=button], input, [data-cursor=grab]") ? "1" : "0";
      if (!raf) raf = requestAnimationFrame(loop);
    };
    const onLeave = () => {
      shown = false;
      mark.style.opacity = "0";
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div
      ref={markRef}
      aria-hidden="true"
      data-hot="0"
      className="reg-mark pointer-events-none fixed top-0 left-0 z-[95] opacity-0 transition-opacity duration-200"
    >
      <span className="reg-mark-inner" />
    </div>
  );
}
