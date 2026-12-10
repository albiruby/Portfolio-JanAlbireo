"use client";

import { useEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "@/lib/raster";

const GLYPHS = "#%&@$*+=-:/\\<>?!";

type ScrambleTextProps = {
  text: string;
  /** Decode once when the component mounts. */
  onMount?: boolean;
  /** Decode once when the text first scrolls into view. */
  onView?: boolean;
  className?: string;
};

/**
 * Monospace text that decodes from random glyphs, left to right. Replays when the
 * nearest link or button is hovered. Screen readers only get the real text.
 */
export function ScrambleText({ text, onMount = false, onView = false, className = "" }: ScrambleTextProps) {
  // A scrambled frame while decoding; null means "show the real text".
  const [frame, setFrame] = useState<string | null>(null);
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;

    let raf = 0;
    const run = () => {
      cancelAnimationFrame(raf);
      const start = performance.now();
      const duration = Math.min(700, 160 + text.length * 28);
      const tick = (now: number) => {
        const p = Math.min(1, (now - start) / duration);
        const settled = Math.floor(p * text.length);
        let out = "";
        for (let i = 0; i < text.length; i++) {
          const ch = text[i];
          out += i < settled || ch === " " ? ch : GLYPHS[(Math.random() * GLYPHS.length) | 0];
        }
        if (p < 1) {
          setFrame(out);
          raf = requestAnimationFrame(tick);
        } else {
          setFrame(null);
        }
      };
      raf = requestAnimationFrame(tick);
    };

    const host = el.closest("a, button") ?? el;
    host.addEventListener("mouseenter", run);
    if (onMount) run();

    let io: IntersectionObserver | null = null;
    if (onView) {
      io = new IntersectionObserver(
        (entries) => {
          if (!entries.some((e) => e.isIntersecting)) return;
          io?.disconnect();
          run();
        },
        { rootMargin: "0px 0px -15% 0px" }
      );
      io.observe(el);
    }

    return () => {
      io?.disconnect();
      cancelAnimationFrame(raf);
      host.removeEventListener("mouseenter", run);
    };
  }, [text, onMount, onView]);

  return (
    <span ref={ref} className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">{frame ?? text}</span>
    </span>
  );
}
