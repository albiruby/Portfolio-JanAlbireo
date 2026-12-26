"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "@phosphor-icons/react";
import { COUNTS, CRAFT, DISCIPLINES, PROJECTS, inSentence } from "@/data/projects";
import { ScrollTrigger, useReducedMotion } from "@/lib/motion";
import { SceneGuard } from "./three/SceneGuard";
import { useInView, useWebGL } from "./three/useInView";
import { Scramble } from "./Scramble";

const WorkScene = dynamic(() => import("./three/WorkScene"), { ssr: false });

/** Static version for reduced motion or no WebGL: each discipline with its images. */
function WorkStatic() {
  return (
    <div className="mx-auto max-w-[1400px] space-y-20 px-5 md:px-10">
      {DISCIPLINES.map((d) => (
        <div key={d.id}>
          <h3 className="font-display text-3xl md:text-5xl">
            {d.label} <sup className="text-base text-gold">{COUNTS[d.id]}</sup>
          </h3>
          <p className="mt-3 max-w-[55ch] text-muted">{d.blurb}</p>
          <div className="mt-6 flex snap-x gap-4 overflow-x-auto pb-4">
            {PROJECTS.filter((p) => p.discipline === d.id).map((p) => (
              <figure key={p.slug} className="w-72 shrink-0 snap-start">
                <Image src={p.card} alt={p.title} width={800} height={600} className="rounded-xl" />
                <figcaption className="mt-2 text-sm text-muted">{p.title}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export function Work() {
  const section = useRef<HTMLElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const progress = useRef(0);
  const [active, setActive] = useState(0);
  const gl = useWebGL();
  const reduce = useReducedMotion();
  const inView = useInView(section);
  const animated = gl === true && !reduce;

  useEffect(() => {
    if (!animated || !pin.current) return;
    const steps = DISCIPLINES.length - 1;
    const st = ScrollTrigger.create({
      trigger: pin.current,
      start: "top top",
      end: () => `+=${window.innerHeight * 3.2}`,
      pin: true,
      scrub: true,
      invalidateOnRefresh: true,
      snap: { snapTo: 1 / steps, duration: { min: 0.3, max: 0.8 }, ease: "power2.inOut", delay: 0.15 },
      onUpdate: (self) => {
        progress.current = self.progress;
        setActive(Math.round(self.progress * steps));
      },
    });
    return () => st.kill();
  }, [animated]);

  const current = DISCIPLINES[active];

  return (
    <section ref={section} id="work" className="relative bg-bg">
      {!animated ? (
        <div className="py-24 md:py-32">
          <h2 className="mx-auto mb-16 max-w-[1400px] px-5 font-display text-[clamp(2.4rem,5.6vw,4.8rem)] md:px-10">
            <Scramble trigger="view" text="The work" />
          </h2>
          {gl !== null && <WorkStatic />}
        </div>
      ) : (
        <div ref={pin} className="relative h-[100dvh] overflow-hidden">
          <div className="absolute inset-0">
            <SceneGuard>
              <WorkScene progress={progress} active={inView} />
            </SceneGuard>
          </div>

          <div className="pointer-events-none relative mx-auto flex h-full max-w-[1400px] flex-col justify-end px-5 pb-10 md:justify-center md:px-10 md:pb-0">
            <h2 className="mb-6 font-mono text-xs text-muted md:mb-10">The work, by craft</h2>
            <ol className="pointer-events-auto relative space-y-1 md:space-y-2">
              {DISCIPLINES.map((d, i) => (
                <li key={d.id} className="relative">
                  <span
                    className="block font-display text-[clamp(2rem,5vw,4.4rem)] leading-[1.02] transition-[color,transform] duration-500"
                    style={{
                      color: i === active ? "var(--fg)" : "rgb(236 235 230 / 0.18)",
                      transform: i === active ? "translateX(clamp(2rem,4vw,3.6rem))" : "none",
                      transitionTimingFunction: "var(--ease-out)",
                    }}
                  >
                    {d.label}
                    <sup className="ml-2 align-super text-[0.3em] text-gold tabular-nums">{COUNTS[d.id]}</sup>
                  </span>
                  <ArrowRight
                    aria-hidden
                    weight="bold"
                    className="absolute left-0 top-1/2 h-[clamp(1.2rem,3vw,2.6rem)] w-auto -translate-y-1/2 text-gold transition-all duration-500"
                    style={{
                      opacity: i === active ? 1 : 0,
                      transform: `translateY(-50%) translateX(${i === active ? 0 : -16}px)`,
                    }}
                  />
                </li>
              ))}
            </ol>
            <div className="pointer-events-auto mt-6 max-w-[38ch] md:mt-10" aria-live="polite">
              <p key={current.id} className="text-sm leading-relaxed text-muted md:text-base">
                {current.blurb}
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
                <Link
                  href={CRAFT[current.id].path}
                  className="tap inline-flex items-center gap-1.5 text-fg underline decoration-line underline-offset-4 transition-colors hover:decoration-gold"
                >
                  Open {inSentence(current.label)}
                  <ArrowRight size={14} />
                </Link>
                <a
                  href={current.repo}
                  target="_blank"
                  rel="noreferrer"
                  className="tap inline-flex items-center gap-1.5 text-muted transition-colors hover:text-fg"
                >
                  GitHub
                  <ArrowUpRight size={14} />
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
