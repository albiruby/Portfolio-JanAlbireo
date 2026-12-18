"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import type { Shot } from "@/data/shots";
import { gsap, useReducedMotion } from "@/lib/motion";

/** Pages pinned on top of each other. Each one leans back as the next slides over it. */
export function ShotStack({ shots }: { shots: Shot[] }) {
  const list = useRef<HTMLOListElement>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    const el = list.current;
    if (reduce || !el) return;
    const ctx = gsap.context(() => {
      const items = gsap.utils.toArray<HTMLElement>(":scope > li", el);
      items.slice(0, -1).forEach((item, i) => {
        gsap.to(item.firstElementChild, {
          rotationX: 14,
          scale: 0.9,
          opacity: 0.35,
          ease: "none",
          scrollTrigger: { trigger: items[i + 1], start: "top bottom", end: "top 80px", scrub: true },
        });
      });
    }, el);
    return () => ctx.revert();
  }, [reduce, shots]);

  return (
    <ol ref={list} className="mt-8 space-y-10">
      {shots.map((s) => (
        <li key={s.src} className={reduce ? "" : "sticky top-20"} style={{ perspective: "1400px" }}>
          <figure className="origin-top overflow-hidden rounded-md border border-line bg-raised">
            <Image src={s.src} alt={s.alt} width={s.w} height={s.h} sizes="(max-width: 1200px) 92vw, 1120px" className="h-auto w-full" />
            <figcaption aria-hidden className="border-t border-line px-4 py-3 text-sm text-muted">
              {s.alt}
            </figcaption>
          </figure>
        </li>
      ))}
    </ol>
  );
}
