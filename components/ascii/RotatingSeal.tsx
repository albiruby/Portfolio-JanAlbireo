"use client";

import { useEffect, useId, useRef } from "react";
import { prefersReducedMotion } from "@/lib/raster";

type RotatingSealProps = {
  text: string;
  className?: string;
};

/**
 * A round rubber-stamp seal whose ring of text turns as the page scrolls.
 * Motion only follows the reader's own scrolling, so it stops when they stop.
 */
export function RotatingSeal({ text, className = "" }: RotatingSealProps) {
  const ringRef = useRef<SVGGElement>(null);
  const pathId = useId().replace(/:/g, "");

  useEffect(() => {
    const ring = ringRef.current;
    if (!ring || prefersReducedMotion()) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      ring.style.transform = `rotate(${(window.scrollY * 0.25) % 360}deg)`;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <svg viewBox="0 0 120 120" aria-hidden="true" className={`pointer-events-none select-none ${className}`}>
      <circle cx="60" cy="60" r="58" className="fill-paper stroke-ink" strokeWidth="1" />
      <circle cx="60" cy="60" r="36" className="fill-none stroke-ink" strokeWidth="1" strokeDasharray="2 3" />
      <g ref={ringRef} style={{ transformOrigin: "60px 60px" }}>
        <path id={pathId} d="M60,60 m-46,0 a46,46 0 1,1 92,0 a46,46 0 1,1 -92,0" fill="none" />
        <text className="fill-ink font-pixel" style={{ fontSize: "10.5px", letterSpacing: "1.2px" }}>
          <textPath href={`#${pathId}`} textLength="286" lengthAdjust="spacing">
            {text}
          </textPath>
        </text>
      </g>
      <circle cx="60" cy="60" r="20" className="fill-accent" />
      <text
        x="60"
        y="66"
        textAnchor="middle"
        className="fill-accent-ink font-pixel"
        style={{ fontSize: "17px" }}
      >
        JA
      </text>
    </svg>
  );
}
