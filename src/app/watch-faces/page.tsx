import type { Metadata } from "next";
import Link from "next/link";
import { COUNTS, DISCIPLINES, byDiscipline, projectPath, type Project } from "@/data/projects";
import { Scramble } from "@/components/Scramble";
import { PrintImage } from "@/components/fx/PrintImage";
import { WatchHero } from "@/components/pages/WatchHero";
import { WatchMovement } from "@/components/pages/WatchMovement";

export const metadata: Metadata = {
  title: "Watch faces",
  description: "Garmin Connect IQ watch faces, data fields and device apps by Jan Albireo, written in Monkey C.",
};

const craft = DISCIPLINES.find((d) => d.id === "watch")!;

/** Registration ticks on the four corners of a drawing. */
function Ticks() {
  const t = "absolute size-3 border-fg/70";
  return (
    <span aria-hidden>
      <span className={`${t} -left-px -top-px border-l border-t`} />
      <span className={`${t} -right-px -top-px border-r border-t`} />
      <span className={`${t} -bottom-px -left-px border-b border-l`} />
      <span className={`${t} -bottom-px -right-px border-b border-r`} />
    </span>
  );
}

/** A dimension line with arrowheads and a label sitting on it. */
function Dimension({ label }: { label: string }) {
  return (
    <div aria-hidden className="relative mt-5 h-px bg-fg/45">
      <span className="absolute -left-px -top-[3.5px] border-y-[4px] border-r-[7px] border-y-transparent border-r-fg/70" />
      <span className="absolute -right-px -top-[3.5px] border-y-[4px] border-l-[7px] border-y-transparent border-l-fg/70" />
      <span className="absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap bg-bg px-2 font-mono text-xs text-muted">
        {label}
      </span>
    </div>
  );
}

function Drawing({ p, n, wide }: { p: Project; n: number; wide?: boolean }) {
  return (
    <Link
      href={projectPath(p.slug)}
      className={`group relative block border border-line p-5 transition-colors hover:border-fg/50 md:p-7 ${
        wide ? "lg:col-span-3" : ""
      }`}
    >
      <Ticks />
      <div className={`relative ${wide ? "aspect-[3/2] md:aspect-[2/1]" : "aspect-[3/2]"}`}>
        {/* The faces are drawn on black: screen-blending lets them glow on the sheet. */}
        <PrintImage
          src={p.cover}
          alt={`${p.title} watch faces`}
          mode="photo"
          trailMode="bitmap"
          cell={wide ? 3 : 2}
          hue={0.11}
          sizes={wide ? "(max-width: 1024px) 92vw, 1200px" : "(max-width: 1024px) 92vw, 400px"}
          className="mix-blend-screen"
        />
      </div>
      <Dimension label={p.stack.join(" / ")} />
      <div className="mt-6 flex items-baseline gap-3">
        <span className="font-mono text-xs text-gold">{String(n).padStart(2, "0")}</span>
        <h2 className={`font-display leading-[1.05] ${wide ? "text-[clamp(1.8rem,3.4vw,3rem)]" : "text-2xl"}`}>
          {p.title}
        </h2>
      </div>
      <p className="mt-3 max-w-[56ch] text-sm leading-relaxed text-muted">{p.summary}</p>
    </Link>
  );
}

/** Watch faces on a dark drawing sheet: every app is a drawing with its own dimension line. */
export default function WatchFacesPage() {
  const all = byDiscipline("watch");
  const featured = all.filter((p) => p.featured);
  const rest = all.filter((p) => !p.featured);

  return (
    <main data-theme="blueprint" className="blueprint-grid min-h-dvh pb-28">
      {/* The watch stands right of the title, or above it on an upright screen. WatchHero follows the same split. */}
      <header id="top" className="relative">
        <WatchHero />
        <div className="relative mx-auto flex min-h-[100dvh] max-w-[1400px] flex-col justify-end px-5 pb-10 pt-24 portrait:pt-[58dvh] md:px-10 md:pb-14">
          <h1 className="font-display text-[clamp(2.8rem,7.4vw,6.6rem)] leading-[0.95]">
            <Scramble trigger="view" text="Watch faces" />
          </h1>
          <p className="mt-6 max-w-[46ch] text-pretty text-lg leading-relaxed text-muted landscape:max-w-[min(46ch,50vw)]">{craft.blurb}</p>
          {/* The title block of an engineering drawing, with real facts only. */}
          <dl className="mt-8 grid w-full max-w-md grid-cols-2 border border-line font-mono text-xs landscape:max-w-[min(28rem,50vw)]">
            {[
              ["Drawn by", "Jan Albireo"],
              ["Platform", "Garmin Connect IQ"],
              ["Language", "Monkey C"],
              ["Projects", String(COUNTS.watch)],
            ].map(([k, v]) => (
              <div key={k} className="border-b border-r border-line p-3 [&:nth-child(2n)]:border-r-0 [&:nth-last-child(-n+2)]:border-b-0">
                <dt className="text-muted">{k}</dt>
                <dd className="mt-1 text-fg">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </header>

      <div className="mx-auto mt-10 grid max-w-[1400px] gap-6 px-5 md:px-10 lg:grid-cols-3">
        {featured.map((p, i) => (
          <Drawing key={p.slug} p={p} n={i + 1} wide />
        ))}
        {rest.map((p, i) => (
          <Drawing key={p.slug} p={p} n={featured.length + i + 1} />
        ))}
      </div>

      <section aria-labelledby="movement" className="mx-auto mt-28 max-w-[1400px] px-5 md:mt-36 md:px-10">
        <h2 id="movement" className="font-display text-[clamp(1.8rem,4vw,3.2rem)] leading-[1.05]">
          Inside a mechanical watch
        </h2>
        <p className="mb-10 mt-5 max-w-[56ch] text-lg leading-relaxed text-muted">
          My watch faces run on a chip. This is the older way to do it: one spring, a few wheels and 18,000 ticks an hour.
        </p>
        <WatchMovement />
      </section>
    </main>
  );
}
