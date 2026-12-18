"use client";

import { useEffect, useRef } from "react";
import { ScrollTrigger } from "@/lib/motion";

// Albireo sits roughly 430 light-years away. Scrolling the page closes the gap
// (doomscalise-style live readout that gives scroll a physical meaning).
const LY = 430;

export function StarDistance({ className = "" }: { className?: string }) {
  const value = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = value.current;
    if (!el) return;
    const st = ScrollTrigger.create({
      start: 0,
      end: "max",
      onUpdate: (self) => {
        el.textContent = (LY * (1 - self.progress)).toFixed(1);
      },
    });
    return () => st.kill();
  }, []);

  return (
    <span className={`font-mono text-xs tabular-nums text-muted ${className}`} aria-hidden>
      <span ref={value} className="inline-block min-w-[5ch] text-right text-fg">
        {LY.toFixed(1)}
      </span>{" "}
      ly to Albireo
    </span>
  );
}
