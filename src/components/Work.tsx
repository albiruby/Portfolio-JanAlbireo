"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "@phosphor-icons/react";
import { byDiscipline, COUNTS, CRAFT, DISCIPLINES, PROJECTS, inSentence, projectPath } from "@/data/projects";
import { ScrollTrigger } from "@/lib/motion";
import { CROSSINGS } from "@/lib/world";
import { Scramble } from "./Scramble";
import { useWorld } from "./World";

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

const SHOWN = 4;

/**
 * The trip from island to island. The camera (lib/world.ts) follows this section: it rests at each craft
 * and crosses over to the next one in between. "Open" flies into the island.
 */
export function Work() {
  const section = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const travels = useWorld();

  useEffect(() => {
    if (!travels || !section.current) return;
    const st = ScrollTrigger.create({
      trigger: section.current,
      start: "top top",
      end: "bottom bottom",
      snap: { snapTo: 1 / CROSSINGS, duration: { min: 0.3, max: 0.8 }, ease: "power2.inOut", delay: 0.15 },
      onUpdate: (self) => setActive(Math.round(self.progress * CROSSINGS)),
    });
    return () => st.kill();
  }, [travels]);

  if (!travels) {
    return (
      <section ref={section} id="work" data-world="work" className="relative bg-bg py-24 md:py-32">
        <h2 className="mx-auto mb-16 max-w-[1400px] px-5 font-display text-[clamp(2.4rem,5.6vw,4.8rem)] md:px-10">
          <Scramble trigger="view" text="The work" />
        </h2>
        {travels === false && <WorkStatic />}
      </section>
    );
  }

  const current = DISCIPLINES[active];

  return (
    <section ref={section} id="work" data-world="work" className="pointer-events-none relative h-[480lvh]">
      {/* Fades into the solid section below. */}
      <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-bg to-transparent" />
      <div className="sticky top-0 h-[100dvh] overflow-hidden">
        {/* Text side of the picture, darkened. The islands stay on the other side. */}
        <div className="absolute inset-0 bg-gradient-to-t from-bg from-40% via-bg/80 via-54% to-transparent to-66% md:bg-gradient-to-r md:from-bg md:from-14% md:via-bg/80 md:via-36% md:to-transparent md:to-60%" />
        <div className="relative mx-auto flex h-full max-w-[1400px] flex-col justify-end px-5 pb-8 md:justify-center md:px-10 md:pb-0">
          <h2 className="sr-only">The work, by craft</h2>
          <ol className="relative space-y-1 md:space-y-2">
            {DISCIPLINES.map((d, i) => (
              <li key={d.id} className="relative">
                <span
                  className="block font-display text-[clamp(1.75rem,4.6vw,4rem)] leading-[1.02] transition-[color,transform] duration-500"
                  style={{
                    color: i === active ? "var(--fg)" : "rgb(236 235 230 / 0.26)",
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
          <div className="pointer-events-auto mt-5 max-w-[26rem] md:mt-9" aria-live="polite">
            <div key={current.id} className="stop-in">
              <p className="text-sm leading-relaxed text-muted md:text-base">{current.blurb}</p>
              <ul className="mt-4 grid grid-cols-4 gap-2 md:mt-5 md:gap-3">
                {byDiscipline(current.id)
                  .slice(0, SHOWN)
                  .map((p) => (
                    <li key={p.slug}>
                      <Link href={projectPath(p.slug)} title={p.title} className="block overflow-hidden rounded-lg border border-line transition-colors hover:border-gold">
                        <Image src={p.thumb} alt={p.title} width={200} height={150} className="aspect-[4/3] w-full object-cover" />
                      </Link>
                    </li>
                  ))}
              </ul>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm md:mt-5">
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
    </section>
  );
}
