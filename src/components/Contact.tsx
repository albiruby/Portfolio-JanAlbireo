"use client";

import { useEffect, useRef } from "react";
import { ArrowUpRight } from "@phosphor-icons/react";
import { gsap, useReducedMotion } from "@/lib/motion";
import { PROFILE } from "@/data/projects";
import { LightField } from "./fx/LightField";
import { useWorld } from "./World";

/**
 * The trip ends here: the camera pulls back from the archipelago until only Albireo's two stars are left,
 * and the two halves of the question meet under them. Contact goes to LinkedIn until a public email is set
 * in PROFILE.
 */
export function Contact() {
  const section = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const travels = useWorld() !== false;
  const href = PROFILE.email ? `mailto:${PROFILE.email}` : PROFILE.linkedin;

  useEffect(() => {
    if (reduce || !section.current) return;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: { trigger: section.current, start: "top 60%", end: "bottom bottom", scrub: true },
      });
      tl.fromTo(".w-left", { x: "-0.7em" }, { x: 0, ease: "none" }, 0).fromTo(".w-right", { x: "0.7em" }, { x: 0, ease: "none" }, 0);
    }, section);
    return () => ctx.revert();
  }, [reduce, travels]);

  return (
    <section ref={section} id="contact" data-world="contact" className={`pointer-events-none relative ${travels ? "h-[190lvh]" : "bg-bg"}`}>
      {travels && <div className="absolute inset-x-0 top-0 h-56 bg-gradient-to-b from-bg to-transparent" />}
      <div className={`flex flex-col justify-center overflow-hidden px-5 md:px-10 ${travels ? "sticky top-0 h-[100dvh] pt-[22dvh]" : "relative min-h-[90dvh] py-28"}`}>
        {!travels && <LightField className="opacity-70" />}
        <h2 className="relative mx-auto flex max-w-[1400px] flex-wrap items-center justify-center gap-x-[0.55em] text-center font-display text-[clamp(2.6rem,8vw,8.4rem)] leading-[1]">
          <span className="w-left inline-block">Got an</span>
          <span className="w-right inline-block">idea?</span>
        </h2>

        <div className="pointer-events-auto relative mx-auto mt-12 flex max-w-[1400px] flex-col items-center gap-6 text-center">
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
      </div>
    </section>
  );
}
