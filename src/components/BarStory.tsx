"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "@phosphor-icons/react";
import { getProject, projectPath } from "@/data/projects";
import { useReducedMotion } from "@/lib/motion";
import { getPlate, hexToRgb, loadPlate, loopInView, print, sizeCanvas, themeInks, type RGB } from "@/lib/print";
import { PrintImage } from "./fx/PrintImage";
import { useWebGL } from "./three/useInView";

// Each world prints on its own shade of night. Gold is kept for whatever glows in the render.
// `zoom` leaves a little room for the slow push-in.
const CHAPTERS = [
  { slug: "tropico", zoom: 1.02, paper: "#07080b", ink: "#cfd8e6" },
  { slug: "abyssal-living-city", zoom: 1.02, paper: "#04100f", ink: "#9fd3cc" },
  { slug: "giant-energy-reactor", zoom: 1.02, paper: "#0a0c10", ink: "#b9c4d4" },
  { slug: "paradise-after-dark", zoom: 1.02, paper: "#0b0812", ink: "#c9bfe0" },
  { slug: "tropical-island-civilization", zoom: 1.02, paper: "#070b10", ink: "#e2e6ea" },
].map((c) => ({ ...c, project: getProject(c.slug)!, paperRgb: hexToRgb(c.paper), inkRgb: hexToRgb(c.ink) }));

const N = CHAPTERS.length;
const lerp = (a: RGB, b: RGB, k: number): RGB => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

/**
 * Five Blender worlds told in one pinned frame, printed as vertical bars whose width is the
 * light. Scrolling turns the cells of one world over into the next.
 */
export function BarStory() {
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [active, setActive] = useState(0);
  const reduce = useReducedMotion();
  const gl = useWebGL();

  // Fetch the pictures a screen and a half early, so the frame is never empty on arrival.
  useEffect(() => {
    const el = section.current;
    if (reduce || !el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        for (const { project } of CHAPTERS) loadPlate(project.cover).catch(() => {});
      },
      { rootMargin: "150% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [reduce]);

  useEffect(() => {
    const el = section.current;
    const c = canvas.current;
    const ctx = c?.getContext("2d");
    if (reduce || !el || !c || !ctx) return;
    const { accent } = themeInks(c);
    let shown = 0;
    let last = "";
    return loopInView(
      el,
      () => {
        const r = el.getBoundingClientRect();
        const p = Math.max(0, Math.min(1, -r.top / (r.height - window.innerHeight)));
        const at = p * (N - 1);
        const i = Math.min(N - 2, Math.floor(at));
        // A world holds for most of its stretch and turns over in the middle part.
        const mix = Math.max(0, Math.min(1, (at - i - 0.3) / 0.4));
        const now = mix > 0.5 ? i + 1 : i;
        if (now !== shown) {
          shown = now;
          setActive(now);
        }
        const A = getPlate(CHAPTERS[i].project.cover);
        const B = getPlate(CHAPTERS[i + 1].project.cover);
        const dpr = sizeCanvas(c, 1.25);
        const key = `${at.toFixed(4)}|${c.width}x${c.height}|${!!A}${!!B}`;
        if (!A || key === last) return;
        const cell = Math.max(4, Math.round((window.innerWidth < 768 ? 4 : 6) * dpr));
        const ok = print(ctx, A, {
          mode: "bars",
          cell,
          ink: lerp(CHAPTERS[i].inkRgb, CHAPTERS[i + 1].inkRgb, mix),
          paper: lerp(CHAPTERS[i].paperRgb, CHAPTERS[i + 1].paperRgb, mix),
          accent,
          warm: 1,
          contrast: 1.2,
          zoom: CHAPTERS[i].zoom * (1 + (at - i) * 0.08),
          next: B,
          mix,
          nextZoom: CHAPTERS[i + 1].zoom * (1 + (1 - mix) * 0.06),
        });
        if (ok) last = key;
      },
      60,
    );
  }, [reduce]);

  if (reduce) {
    return (
      <section aria-labelledby="worlds" className="mx-auto max-w-[1400px] px-5 py-24 md:px-10">
        <h2 id="worlds" className="max-w-[16ch] font-display text-[clamp(2.2rem,4.6vw,4.2rem)] leading-[1]">
          Worlds built in Blender
        </h2>
        <ul className="mt-12 grid gap-8 md:grid-cols-2">
          {CHAPTERS.map(({ slug, project }, i) => (
            <li key={slug} className={i === 0 ? "md:col-span-2" : ""}>
              <Link href={projectPath(slug)}>
                <div className="relative aspect-[16/9] overflow-hidden">
                  <PrintImage src={project.cover} alt="" mode="bars" warm={1} sizes="(max-width: 768px) 92vw, 1320px" />
                </div>
                <h3 className="mt-4 font-display text-2xl">{project.title}</h3>
                <p className="mt-2 max-w-[52ch] text-muted">{project.summary}</p>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    );
  }

  return (
    <section ref={section} aria-labelledby="worlds" className="relative" style={{ height: `${N * 100}vh` }}>
      <div className="sticky top-0 h-[100dvh] overflow-hidden" style={{ background: CHAPTERS[active].paper }}>
        <canvas ref={canvas} aria-hidden className="absolute inset-0 h-full w-full" />
        {/* Without WebGL2 the same five renders, cut into bars by a plain CSS mask. */}
        {gl === false && (
          <div aria-hidden className="bar-mask absolute inset-0">
            {CHAPTERS.map(({ slug, project }, i) => (
              <Image
                key={slug}
                src={project.cover}
                alt=""
                fill
                sizes="100vw"
                className={`object-cover transition-opacity duration-700 ${i === active ? "" : "opacity-0"}`}
              />
            ))}
          </div>
        )}
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-4/5 bg-gradient-to-t from-bg from-10% via-bg/80 via-50% to-transparent" />
        <div className="relative mx-auto flex h-full max-w-[1400px] flex-col justify-end px-5 pb-12 md:px-10 md:pb-16">
          <h2 id="worlds" className="text-lg text-fg/80">
            Worlds built in Blender
          </h2>
          <ul className="relative mt-4 grid">
            {CHAPTERS.map(({ slug, project }, i) => (
              <li
                key={slug}
                inert={i !== active}
                className="col-start-1 row-start-1 self-end transition-[opacity,transform]"
                style={{
                  opacity: i === active ? 1 : 0,
                  transform: i === active ? "none" : `translateY(${i < active ? -14 : 14}px)`,
                  // The old title is gone before the new one arrives, so they never overlap.
                  transitionDuration: i === active ? "450ms" : "130ms",
                  transitionDelay: i === active ? "130ms" : "0ms",
                }}
              >
                <h3 className="max-w-[18ch] font-display text-[clamp(2.2rem,6vw,5.4rem)] leading-[0.98]">{project.title}</h3>
                <p className="mt-5 max-w-[48ch] text-base leading-relaxed text-fg/80 md:text-lg">{project.summary}</p>
                <Link
                  href={projectPath(slug)}
                  className="tap mt-6 inline-flex items-center gap-2 underline decoration-gold underline-offset-4"
                >
                  Open this world <ArrowRight size={16} />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
