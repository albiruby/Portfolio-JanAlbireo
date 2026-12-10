"use client";

import { useEffect, useRef, useState } from "react";

type AsciiRuleProps = {
  pattern?: string;
  className?: string;
};

/**
 * A divider typed out of characters, clipped to whatever width it is given.
 * It types itself across, left to right, the first time it scrolls into view.
 */
export function AsciiRule({ pattern = "-·", className = "text-line" }: AsciiRuleProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [typed, setTyped] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        io.disconnect();
        setTyped(true);
      },
      { rootMargin: "0px 0px -8% 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      data-typed={typed}
      className={`rule-type meta w-full select-none overflow-hidden whitespace-nowrap [contain:inline-size] leading-none tracking-normal ${className}`}
    >
      {pattern.repeat(Math.ceil(400 / pattern.length))}
    </div>
  );
}
