import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, GithubLogo } from "@phosphor-icons/react/dist/ssr";
import { byDiscipline, getProject, projectPath } from "@/data/projects";
import { shotsOf } from "@/data/shots";
import { DitherEdge } from "@/components/fx/DitherEdge";
import { CraftHero } from "@/components/pages/CraftHero";
import { PrintImage } from "@/components/fx/PrintImage";

export const metadata: Metadata = {
  title: "Games",
  description: "LUMA: Floating Worlds, five more games and two Roblox experiences by Jan Albireo.",
};

// Figures from the project summary: five heroes, six worlds, 60 stages.
const STATS = [
  { n: "05", label: "Heroes" },
  { n: "06", label: "Worlds" },
  { n: "60", label: "Stages" },
];

/** Games as a one-bit arcade cabinet: everything is bitmap until you look closer. */
export default function GamesPage() {
  const luma = getProject("luma")!;
  const title = shotsOf(luma)[0];

  return (
    <main data-theme="arcade" className="min-h-dvh pb-28">
      {/* The island from the home page floats above the title, like a start screen. */}
      <header id="top" className="relative">
        <CraftHero id="game" />
        <div className="relative mx-auto flex min-h-[100dvh] max-w-[1200px] flex-col items-center justify-end px-5 pb-10 pt-24 text-center md:px-10 md:pb-14 short:justify-center short:pb-4 short:pl-[48%] short:pt-16">
          <h1 className="font-display text-[clamp(4.5rem,min(18vw,19dvh),12rem)] leading-[0.85]">LUMA</h1>
          <p className="mt-3 font-display text-[clamp(1.2rem,3vw,2rem)] text-gold">Floating Worlds</p>
          <Link
            href={projectPath(luma.slug)}
            className="blink mt-8 inline-block border-2 border-fg px-6 py-3 font-mono text-sm tracking-[0.2em] transition-colors hover:bg-fg hover:text-bg"
          >
            PRESS START
          </Link>
        </div>
      </header>

      <section aria-label="The game" className="mx-auto mt-24 grid max-w-[1200px] gap-10 px-5 md:px-10 lg:grid-cols-[1.4fr_1fr] lg:items-center">
        <Link href={projectPath(luma.slug)} className="relative block border-4 border-fg">
          <div className="relative aspect-[3/2] overflow-hidden">
            <PrintImage src={luma.cover} alt="LUMA gameplay" mode="bitmap" cell={2} warm={1} sizes="(max-width: 1024px) 92vw, 680px" />
          </div>
          <span className="absolute -bottom-4 left-4 bg-bg px-2 font-mono text-xs">Gameplay</span>
        </Link>
        <div>
          <p className="max-w-[44ch] text-lg leading-relaxed text-muted">{luma.summary}</p>
          <dl className="mt-10 grid grid-cols-3 border-2 border-fg">
            {STATS.map((s) => (
              <div key={s.label} className="flex flex-col-reverse border-r-2 border-fg p-4 text-center last:border-r-0">
                <dt className="mt-2 font-mono text-xs text-muted">{s.label}</dt>
                <dd className="font-display text-[clamp(2.4rem,5vw,3.6rem)] leading-none">{s.n}</dd>
              </div>
            ))}
          </dl>
          <ul className="mt-6 flex flex-wrap gap-2 font-mono text-xs">
            {luma.stack.map((s) => (
              <li key={s} className="border border-line px-3 py-1 text-muted">
                {s}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-label="Title screen" className="mx-auto mt-28 max-w-[1200px] px-5 md:px-10">
        <div className="relative overflow-hidden border-4 border-fg">
          <div className="relative aspect-[3/2]">
            <PrintImage src={title.src} alt="LUMA title screen" mode="shapes" cell={8} warm={1} sizes="(max-width: 1200px) 92vw, 1100px" />
          </div>
        </div>
        <p className="mt-4 font-mono text-xs text-muted">Title screen. Move the pointer across it to bring the colour back.</p>
      </section>

      <section aria-labelledby="browser" className="mx-auto mt-28 max-w-[1200px] px-5 md:px-10">
        <h2 id="browser" className="font-display text-[clamp(2rem,5vw,3.6rem)]">
          More games
        </h2>
        <ul className="mt-10 grid gap-x-8 gap-y-12 md:grid-cols-2">
          {byDiscipline("game")
            .filter((p) => p.slug !== luma.slug && !p.live)
            .map((p) => (
              <li key={p.slug} className="md:first:col-span-2">
                <Link href={projectPath(p.slug)} className="group block">
                  <div className="relative aspect-[3/2] overflow-hidden border-4 border-fg">
                    <PrintImage src={p.cover} alt={`${p.title} in play`} mode="bitmap" cell={2} warm={1} brightness={0.14} sizes="(max-width: 768px) 92vw, 1100px" />
                  </div>
                  <h3 className="mt-5 font-display text-2xl group-hover:text-gold">{p.title}</h3>
                </Link>
                <p className="mt-2 max-w-[52ch] text-muted">{p.summary}</p>
              </li>
            ))}
        </ul>
      </section>

      <section aria-labelledby="roblox" className="mx-auto mt-28 max-w-[1200px] px-5 md:px-10">
        <h2 id="roblox" className="font-display text-[clamp(2rem,5vw,3.6rem)]">
          On Roblox
        </h2>
        <ul className="mt-10 grid gap-10 md:grid-cols-[1.35fr_1fr] md:items-end">
          {byDiscipline("game")
            .filter((p) => p.live)
            .map((p) => (
              <li key={p.slug}>
                <Link href={projectPath(p.slug)} className="block border-4 border-fg">
                  <div className="relative aspect-[3/2] overflow-hidden">
                    <PrintImage src={p.cover} alt={`${p.title} in play`} mode="bitmap" cell={2} warm={1} brightness={p.slug === "edufun-obby" ? 0.22 : 0.04} sizes="(max-width: 768px) 92vw, 640px" />
                  </div>
                </Link>
                <h3 className="mt-5 font-display text-2xl">{p.title}</h3>
                <p className="mt-2 max-w-[46ch] text-muted">{p.summary}</p>
                <a
                  href={p.live}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-5 inline-flex items-center gap-2 border-2 border-fg px-5 py-2.5 font-mono text-sm transition-colors hover:bg-fg hover:text-bg"
                >
                  Play on Roblox <ArrowUpRight size={14} />
                </a>
              </li>
            ))}
        </ul>
      </section>

      <section className="mx-auto mt-28 max-w-[1200px] px-5 text-center md:px-10">
        <p className="font-display text-[clamp(2rem,5vw,3.6rem)]">Insert coin</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href={projectPath(luma.slug)} className="border-2 border-fg bg-fg px-6 py-3 font-mono text-sm text-bg">
            Project notes
          </Link>
          <a
            href={luma.repo}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 border-2 border-fg px-6 py-3 font-mono text-sm transition-colors hover:bg-fg hover:text-bg"
          >
            <GithubLogo size={16} /> Source
          </a>
        </div>
      </section>
      <DitherEdge flip className="mt-24" />
    </main>
  );
}
