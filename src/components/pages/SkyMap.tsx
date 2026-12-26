"use client";

import { useState } from "react";
import Link from "next/link";
import { CRAFT, DISCIPLINES, FEATURED, byDiscipline, disciplineLabel, inSentence, projectPath, type Discipline } from "@/data/projects";
import { PrintImage } from "../fx/PrintImage";

/** Where the stars of each craft sit, in percent of its field, and which of them are joined. */
const SHAPE: Record<Discipline, { at: [number, number][]; lines: number[][] }> = {
  web: {
    at: [[6, 26], [22, 16], [36, 36], [51, 50], [56, 82], [82, 84], [90, 46], [70, 14]],
    lines: [[0, 1, 2, 3, 4, 5, 6, 3], [6, 7]],
  },
  watch: {
    at: [[86, 14], [42, 48], [64, 32], [24, 66], [8, 84], [28, 16], [55, 74], [78, 88], [9, 36]],
    lines: [[0, 2, 1, 3, 4], [8, 5, 1, 6, 7]],
  },
  "3d": {
    at: [[60, 10], [6, 22], [22, 66], [42, 32], [58, 72], [78, 26], [93, 58], [78, 88], [40, 88], [8, 86]],
    lines: [[1, 2, 3, 4, 5, 6], [4, 7], [8, 2, 9], [3, 0, 5]],
  },
  game: {
    at: [[14, 20], [48, 10], [32, 46], [47, 53], [62, 60], [18, 88], [74, 90], [84, 24]],
    lines: [[5, 2, 0, 1, 7, 4, 6], [2, 3, 4]],
  },
};

/**
 * Every project as a star, joined into one constellation per craft. Pointing at a star or
 * reaching it with Tab shows it in the frame. On touch, the first tap shows it and the second opens it.
 */
export function SkyMap() {
  const [shown, setShown] = useState(FEATURED[0]);

  return (
    <section aria-labelledby="sky" className="mx-auto mt-24 max-w-[1400px] px-5 md:mt-32 md:px-10">
      <h2 id="sky" className="font-display text-[clamp(1.8rem,4vw,3.2rem)] leading-tight">
        Find it by constellation
      </h2>
      <p className="mt-4 max-w-[52ch] leading-relaxed text-muted">Each star is a project, and each line joins one craft. The larger stars are the featured ones.</p>

      <div className="mt-10 grid gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="grid gap-x-12 gap-y-10 md:grid-cols-2">
          {DISCIPLINES.map((d) => {
            const stars = byDiscipline(d.id);
            const { at, lines } = SHAPE[d.id];
            return (
              <div key={d.id} className="sky-group" data-on={shown.discipline === d.id || undefined}>
                <h3 className="text-sm">
                  <Link href={CRAFT[d.id].path} className="underline decoration-line underline-offset-4 transition-colors hover:decoration-fg">
                    All {inSentence(d.label)}
                  </Link>
                </h3>
                <div className="relative mt-2 h-44 md:h-56">
                  <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="sky-line absolute inset-0 size-full">
                    {lines.map((path) => (
                      <polyline
                        key={path.join()}
                        points={path.map((i) => at[i].join()).join(" ")}
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1"
                        vectorEffect="non-scaling-stroke"
                      />
                    ))}
                  </svg>
                  <ul>
                    {stars.map((p, i) => (
                      <li key={p.slug} className="absolute" style={{ left: `${at[i % at.length][0]}%`, top: `${at[i % at.length][1]}%` }}>
                        <Link
                          href={projectPath(p.slug)}
                          aria-label={p.title}
                          data-on={shown.slug === p.slug || undefined}
                          data-big={p.featured || undefined}
                          className="sky-star"
                          onPointerEnter={(e) => e.pointerType === "mouse" && setShown(p)}
                          onFocus={(e) => e.currentTarget.matches(":focus-visible") && setShown(p)}
                          onClick={(e) => {
                            const { pointerType } = e.nativeEvent as unknown as PointerEvent;
                            if (pointerType !== "touch" || shown.slug === p.slug) return;
                            // The page wipe also listens for clicks on links, so this tap must not reach it.
                            e.preventDefault();
                            e.nativeEvent.stopImmediatePropagation();
                            setShown(p);
                          }}
                        >
                          <span aria-hidden />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            );
          })}
        </div>

        <Link
          href={projectPath(shown.slug)}
          className="sticky top-20 z-10 order-first grid grid-cols-[7rem_1fr] items-center gap-4 self-start bg-bg py-3 lg:top-28 lg:order-none lg:block lg:py-0"
        >
          <span className="relative block aspect-[4/3] overflow-hidden bg-raised">
            <PrintImage key={shown.slug} src={shown.card} alt="" mode="dots" cell={4} hue={1} sizes="(max-width: 1023px) 112px, 288px" />
          </span>
          <span className="block lg:mt-4">
            <span className="block text-lg leading-snug">{shown.title}</span>
            <span className="mt-1 block text-sm text-gold">{disciplineLabel(shown.discipline)}</span>
            <span className="mt-2 hidden text-sm leading-relaxed text-muted lg:line-clamp-4">{shown.summary}</span>
          </span>
        </Link>
      </div>
    </section>
  );
}
