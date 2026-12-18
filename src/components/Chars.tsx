"use client";

import { useEffect, useRef, useState } from "react";
import { splitWords } from "@/lib/motion";

/**
 * Text that arrives letter by letter once it is on screen (or once the loader is done).
 * Screen readers get the plain string; the split letters are hidden from them.
 */
export function Chars({
  text,
  as: Tag = "span",
  className = "",
  waitForReady = false,
  delay = 0,
}: {
  text: string;
  as?: "span" | "h1" | "h2" | "h3" | "p";
  className?: string;
  waitForReady?: boolean;
  delay?: number;
}) {
  const ref = useRef<HTMLElement>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let timer = 0;
    const show = () => {
      timer = window.setTimeout(() => setInView(true), delay);
    };
    if (waitForReady) {
      if (document.documentElement.dataset.ready) show();
      else window.addEventListener("albireo:ready", show, { once: true });
      return () => {
        window.removeEventListener("albireo:ready", show);
        window.clearTimeout(timer);
      };
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          show();
          io.disconnect();
        }
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      window.clearTimeout(timer);
    };
  }, [waitForReady, delay]);

  const words = splitWords(text);
  return (
    <Tag ref={ref as never} className={`chars ${inView ? "is-in" : ""} ${className}`}>
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {words.map((w, wi) => (
          <span key={wi} className="inline-block whitespace-nowrap">
            {w.chars.map((c) => (
              <span key={c.i} className="ch" style={{ "--i": c.i } as React.CSSProperties}>
                {c.ch}
              </span>
            ))}
            {wi < words.length - 1 && <span className="ch">&nbsp;</span>}
          </span>
        ))}
      </span>
    </Tag>
  );
}
