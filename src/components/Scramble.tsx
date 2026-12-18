"use client";

import { useEffect, useRef } from "react";
import { useReducedMotion } from "@/lib/motion";

// ASCII glyph noise (niceunderground-style) before each letter settles.
const GLYPHS = "/\\|_<>[]{}#%*+=:;.~^";

/**
 * Decodes into `text` from random ASCII glyphs, left to right.
 * `trigger="change"` runs whenever `text` changes; `trigger="view"` runs once
 * the first time the text scrolls into view. The display font is monospaced,
 * so the noise never shifts the layout.
 */
export function Scramble({
  text,
  className = "",
  trigger = "change",
}: {
  text: string;
  className?: string;
  trigger?: "change" | "view";
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reduce) {
      el.textContent = text;
      return;
    }
    let raf = 0;
    const run = () => {
      let frame = 0;
      const total = 22 + text.length * 1.1;
      const tick = () => {
        frame++;
        let out = "";
        for (let i = 0; i < text.length; i++) {
          const settleAt = 6 + i * 1.1;
          if (text[i] === " " || frame >= settleAt) out += text[i];
          else out += GLYPHS[(Math.random() * GLYPHS.length) | 0];
        }
        el.textContent = out;
        if (frame < total) raf = requestAnimationFrame(tick);
        else el.textContent = text;
      };
      raf = requestAnimationFrame(tick);
    };

    if (trigger === "change") {
      run();
      return () => cancelAnimationFrame(raf);
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        run();
      },
      { threshold: 0.6 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [text, reduce, trigger]);

  return (
    <span className={className}>
      <span className="sr-only">{text}</span>
      <span ref={ref} aria-hidden>
        {text}
      </span>
    </span>
  );
}
