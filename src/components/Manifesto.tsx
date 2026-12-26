"use client";

import { useEffect, useRef } from "react";
import { gsap, useReducedMotion } from "@/lib/motion";
import { useWorld } from "./World";

const TEXT =
  "Every project here began with a question someone cared about. How do five brands share one website? Can a batik pattern fill in as you walk? Does a whole island fit in one render? I answer with design you can feel and code you can read.";

/** Words light up one by one as the paragraph scrolls over the print shop, which dims behind them. */
export function Manifesto() {
  const ref = useRef<HTMLParagraphElement>(null);
  const reduce = useReducedMotion();
  const open = useWorld() !== false;

  useEffect(() => {
    if (reduce || !ref.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".mw",
        { opacity: 0.16 },
        {
          opacity: 1,
          ease: "none",
          stagger: 0.08,
          scrollTrigger: {
            trigger: ref.current,
            start: "top 80%",
            end: "bottom 45%",
            scrub: true,
          },
        },
      );
    }, ref);
    return () => ctx.revert();
  }, [reduce]);

  return (
    <section data-world="story" className={`pointer-events-none relative px-5 py-32 md:px-10 md:py-48 ${open ? "" : "bg-bg"}`}>
      <p
        ref={ref}
        className="mx-auto max-w-[1400px] text-[clamp(1.6rem,3.6vw,3.4rem)] font-medium leading-[1.12] tracking-[-0.03em] md:pr-[18vw]"
      >
        {TEXT.split(" ").map((w, i) => (
          <span key={i} className="mw inline">
            {w}{" "}
          </span>
        ))}
      </p>
    </section>
  );
}
