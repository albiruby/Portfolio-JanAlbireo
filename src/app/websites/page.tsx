import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "@phosphor-icons/react/dist/ssr";
import { DISCIPLINES, GITHUB_OPEN, byDiscipline, projectPath, type Project } from "@/data/projects";
import { Scramble } from "@/components/Scramble";
import { AsciiMorph } from "@/components/fx/AsciiMorph";
import { CraftHero } from "@/components/pages/CraftHero";
import { PrintImage } from "@/components/fx/PrintImage";

export const metadata: Metadata = {
  title: "Websites",
  description: "Brand sites, editorial platforms and member apps by Jan Albireo, built on Next.js, Sanity and Supabase.",
};

const craft = DISCIPLINES.find((d) => d.id === "web")!;

const status = (p: Project) => (p.live ? "online" : GITHUB_OPEN && p.repo ? "source only" : "offline");

/** Websites as an amber CRT terminal: a directory listing, then each site on its own glass. */
export default function WebsitesPage() {
  const sites = byDiscipline("web");
  return (
    <main data-theme="terminal" className="min-h-dvh pb-28">
      {/* The computer from the home page stands right of the title, or above it on an upright screen. */}
      <header id="top" className="relative">
        <CraftHero id="web" />
        <div className="relative mx-auto flex min-h-[100dvh] max-w-[1400px] flex-col justify-end px-5 pb-12 pt-24 md:px-10 md:pb-16 portrait:pt-[56dvh]">
          <p className="text-xs text-muted">albireo@studio:~/websites</p>
          <h1 className="mt-4 font-display text-[clamp(2.8rem,7.4vw,6.6rem)] leading-[0.95]">
            <Scramble trigger="view" text="Websites" />
          </h1>
          <p className="mt-6 max-w-[46ch] text-pretty text-sm leading-relaxed text-muted md:text-base landscape:max-w-[min(46ch,48vw)]">{craft.blurb}</p>
        </div>
      </header>

      <div className="mx-auto max-w-[1200px] px-5 md:px-10">
        <div className="overflow-x-auto rounded-lg border border-line bg-raised/60 p-5 text-xs md:p-7 md:text-sm">
          <p>
            <span className="text-muted">$</span> ls -l ./websites
          </p>
          <p className="mt-1 text-muted">total {sites.length}</p>
          <table className="mt-3 w-full min-w-[560px] border-separate border-spacing-y-1.5 text-left">
            <caption className="sr-only">Website projects</caption>
            <thead className="sr-only">
              <tr>
                <th>Mode</th>
                <th>Stack</th>
                <th>Status</th>
                <th>Project</th>
              </tr>
            </thead>
            <tbody>
              {sites.map((s) => (
                <tr key={s.slug}>
                  <td className="pr-5 text-muted">drwxr-xr-x</td>
                  <td className="pr-5">{s.stack[0] ?? "Browser"}</td>
                  <td className="pr-5 text-muted">{status(s)}</td>
                  <td>
                    <Link href={projectPath(s.slug)} className="underline decoration-line underline-offset-4 hover:decoration-current">
                      {s.slug}/
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="cursor mt-3">
            <span className="text-muted">$</span>
          </p>
        </div>
      </div>

      <ol className="mx-auto mt-24 max-w-[1200px] space-y-28 px-5 md:px-10">
        {sites.map((s, i) => (
          <li key={s.slug} className="scroll-mt-28">
            <p className="flex items-center gap-4 text-xs text-muted">
              <span>[{String(i + 1).padStart(2, "0")}]</span>
              <span className="h-px flex-1 bg-line" />
              <span>{status(s)}</span>
            </p>
            <h2 className="mt-4 font-display text-[clamp(2rem,4.4vw,3.6rem)] leading-[1]">{s.title}</h2>

            <Link href={projectPath(s.slug)} className="crt-host mt-8 block rounded-[30px] bg-[#111] p-3 md:p-5">
              <div className="crt relative aspect-[16/10]">
                <PrintImage
                  src={s.cover}
                  alt={`${s.title} home page`}
                  mode="photo"
                  trailMode="ascii"
                  cell={7}
                  brightness={0.22}
                  anchor={0}
                  sizes="(max-width: 1200px) 92vw, 1100px"
                />
              </div>
              <span className="sr-only">Open {s.title}</span>
            </Link>

            <div className="mt-8 grid gap-6 text-sm md:grid-cols-[1.4fr_1fr_auto] md:items-start">
              <p className="leading-relaxed">
                <span className="text-muted">&gt; </span>
                {s.summary}
              </p>
              <p className="text-muted">{s.stack.join(" / ")}</p>
              <div className="flex flex-wrap gap-3">
                <Link
                  href={projectPath(s.slug)}
                  className="rounded-md border border-line px-4 py-2 transition-colors hover:border-current"
                >
                  cat README
                </Link>
                {s.live && (
                  <a
                    href={s.live}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-md bg-gold px-4 py-2 text-bg [text-shadow:none]"
                  >
                    open <ArrowUpRight size={14} />
                  </a>
                )}
              </div>
            </div>
          </li>
        ))}
      </ol>

      <div className="mx-auto mt-28 max-w-[1200px] px-5 md:px-10">
        <AsciiMorph word="Websites" className="h-[260px] md:h-[440px]" />
      </div>
    </main>
  );
}
