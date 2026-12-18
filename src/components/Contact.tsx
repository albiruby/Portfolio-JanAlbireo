"use client";

import { useEffect, useRef } from "react";
import { ArrowUpRight } from "@phosphor-icons/react";
import { gsap, useReducedMotion } from "@/lib/motion";
import { PROFILE } from "@/data/projects";
import { LightField } from "./fx/LightField";

/**
 * The two halves of the question slide together as the section scrolls in.
 * Contact goes to GitHub until a public email is set in PROFILE.
 */
export function Contact() {
  const section = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const href = PROFILE.email ? `mailto:${PROFILE.email}` : PROFILE.github;

  useEffect(() => {
    if (reduce || !section.current) return;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section.current,
          start: "top 75%",
          end: "center center",
          scrub: true,
        },
      });
      tl.fromTo(".w-left", { x: "-0.7em" }, { x: 0, ease: "none" }, 0).fromTo(".w-right", { x: "0.7em" }, { x: 0, ease: "none" }, 0);
    }, section);
    return () => ctx.revert();
  }, [reduce]);

  return (
    <section
      ref={section}
      id="contact"
      className="relative flex min-h-[90dvh] flex-col justify-center overflow-hidden bg-bg px-5 py-28 md:px-10"
    >
      <LightField className="opacity-70" />
      <h2 className="relative mx-auto flex max-w-[1400px] flex-wrap items-center justify-center gap-x-[0.55em] text-center font-display text-[clamp(2.6rem,8vw,8.4rem)] leading-[1]">
        <span className="w-left inline-block">Got an</span>
        <span className="w-right inline-block">idea?</span>
      </h2>

      <div className="relative mx-auto mt-12 flex max-w-[1400px] flex-col items-center gap-6 text-center">
        <p className="max-w-[44ch] text-fg">
          A website, a watch face, a 3D scene or a small game. Tell me what you have in mind.
        </p>
        <a
          href={href}
          target={PROFILE.email ? undefined : "_blank"}
          rel="noreferrer"
          className="group flex items-center gap-2 rounded-full bg-gold px-6 py-3.5 text-base font-medium text-bg transition-transform active:scale-[0.98]"
        >
          Get in touch
          <ArrowUpRight
            size={18}
            weight="bold"
            className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
          />
        </a>
      </div>
    </section>
  );
}
