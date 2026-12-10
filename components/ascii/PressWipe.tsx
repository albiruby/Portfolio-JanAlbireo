"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { prefersReducedMotion } from "@/lib/raster";

// The first page load shows content straight away; only later navigations get the wipe.
let firstLoad = true;

/**
 * Page change as a print run: a vermilion plate with a dot screen covers the screen
 * and lifts off upward, revealing the new page underneath. Never blocks clicks.
 */
export function PressWipe() {
  const pathname = usePathname();
  const [stage, setStage] = useState<"off" | "cover" | "lift">(() => (firstLoad ? "off" : "cover"));

  useEffect(() => {
    if (firstLoad) {
      firstLoad = false;
      return;
    }
    if (prefersReducedMotion()) {
      const t = window.setTimeout(() => setStage("off"), 0);
      return () => window.clearTimeout(t);
    }
    const raf = requestAnimationFrame(() => requestAnimationFrame(() => setStage("lift")));
    const done = window.setTimeout(() => setStage("off"), 900);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(done);
    };
  }, []);

  if (stage === "off") return null;

  const label = pathname === "/" ? "/HOME" : pathname.toUpperCase();

  return (
    <div
      aria-hidden="true"
      className="dot-field-accent pointer-events-none fixed inset-0 z-[90] flex items-end bg-accent text-accent-ink transition-[clip-path] duration-[750ms] ease-[cubic-bezier(.7,0,.2,1)]"
      style={{ clipPath: stage === "lift" ? "inset(0 0 100% 0)" : "inset(0 0 0 0)" }}
    >
      <div className="mx-auto flex w-full max-w-[1400px] items-end justify-between gap-6 px-5 pb-8 sm:px-8 lg:px-12">
        <p className="font-pixel text-[clamp(2.5rem,9vw,7rem)] leading-none">{label}</p>
        <p className="meta hidden pb-2 sm:block">PRINTING · JA 2026</p>
      </div>
    </div>
  );
}
