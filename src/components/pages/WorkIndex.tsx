import Link from "next/link";
import {
  COUNTS,
  CRAFT,
  DISCIPLINES,
  PAGE_COUNT,
  PER_PAGE,
  PROJECTS,
  disciplineLabel,
  projectPath,
  workPagePath,
} from "@/data/projects";
import { Scramble } from "../Scramble";
import { PrintImage } from "../fx/PrintImage";
import { Pagination } from "./Pagination";
import { Ribbon } from "./Ribbon";
import { SkyMap } from "./SkyMap";

const STRIP = 3;

/**
 * The work index as a darkroom contact sheet: every project is a frame on a strip of film,
 * shown as a black-and-white negative until the pointer develops it and rings it in gold pencil.
 */
export function WorkIndex({ page }: { page: number }) {
  const start = (page - 1) * PER_PAGE;
  const items = PROJECTS.slice(start, start + PER_PAGE);
  const strips = [0, STRIP, STRIP * 2].map((i) => items.slice(i, i + STRIP)).filter((s) => s.length);

  return (
    <main data-theme="darkroom" className="min-h-dvh pb-28">
      <header id="top" className="mx-auto max-w-[1400px] px-5 pt-28 md:px-10 md:pt-32">
        <p className="font-mono text-xs text-gold">
          Roll {String(page).padStart(2, "0")} of {String(PAGE_COUNT).padStart(2, "0")}
        </p>
        <h1 className="mt-4 font-display text-[clamp(2.8rem,8vw,7rem)] leading-[0.95]">
          <Scramble trigger="view" text="Contact sheet" />
        </h1>
        <p className="mt-6 max-w-[52ch] text-lg leading-relaxed text-muted">
          Every project on one roll. Move the pointer across a frame to develop it, or open it for the details.
        </p>
        <ul className="mt-10 flex flex-wrap gap-2 font-mono text-xs">
          <li>
            <span className="inline-block rounded-full bg-fg px-4 py-2 text-bg">All {PROJECTS.length}</span>
          </li>
          {DISCIPLINES.map((d) => (
            <li key={d.id}>
              <Link
                href={CRAFT[d.id].path}
                className="inline-block rounded-full border border-line px-4 py-2 text-muted transition-colors hover:border-fg/40 hover:text-fg"
              >
                {d.label} {COUNTS[d.id]}
              </Link>
            </li>
          ))}
        </ul>
      </header>

      {page === 1 && <Ribbon />}

      <div className="mx-auto mt-16 max-w-[1400px] space-y-10 overflow-x-clip px-5 md:mt-20 md:px-10">
        {strips.map((strip, si) => (
          <section key={si} aria-label={`Strip ${si + 1}`} className="film film-in rounded-sm">
            <p aria-hidden className="mb-3 flex justify-between font-mono text-xs text-[#efece6]/45">
              <span>ALBIREO SAFETY FILM</span>
              <span>
                {String(page).padStart(2, "0")}
                {String.fromCharCode(65 + si)}
              </span>
            </p>
            <ol className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3">
              {strip.map((p, i) => {
                const frame = start + si * STRIP + i + 1;
                return (
                  <li key={p.slug} className={i === 0 && strip.length % 2 ? "col-span-2 md:col-span-1" : ""}>
                    <Link href={projectPath(p.slug)} className="frame-host relative block">
                      <div className="relative aspect-[4/3] overflow-hidden bg-black">
                        <PrintImage src={p.card} alt="" mode="dots" cell={4} sizes="(max-width: 768px) 92vw, 30vw" />
                      </div>
                      <span aria-hidden className="pencil" />
                      <span className="mt-3 flex items-baseline justify-between gap-3 font-mono text-xs text-[#efece6]/50">
                        <span className="text-gold">▸ {frame}A</span>
                        <span>{CRAFT[p.discipline].short}</span>
                      </span>
                      <span className="mt-1 block text-sm leading-snug text-[#efece6]">{p.title}</span>
                      <span className="sr-only">, {disciplineLabel(p.discipline)}</span>
                    </Link>
                  </li>
                );
              })}
            </ol>
          </section>
        ))}
      </div>

      {page === 1 && <SkyMap />}

      <div className="mt-20">
        <Pagination current={page} total={PAGE_COUNT} hrefFor={workPagePath} label="Work pages" unit="Roll" />
      </div>
    </main>
  );
}
