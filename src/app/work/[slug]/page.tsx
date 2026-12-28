import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, ArrowUpRight, GithubLogo } from "@phosphor-icons/react/dist/ssr";
import {
  CRAFT,
  PROJECTS,
  byDiscipline,
  disciplineLabel,
  getProject,
  inSentence,
  liveLabel,
  projectPath,
  type Discipline,
  type Theme,
  GITHUB_OPEN,
} from "@/data/projects";
import { Scramble } from "@/components/Scramble";
import { PrintImage } from "@/components/fx/PrintImage";
import { Gallery } from "@/components/pages/Gallery";
import { shotsOf } from "@/data/shots";
import type { PrintMode } from "@/lib/print";

// No shared shell to show first: the slug picks the theme, the content and the 404.
// Every page is prerendered, and PageTransition covers the screen until it arrives.
export const instant = false;

export function generateStaticParams() {
  return PROJECTS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/work/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const p = getProject(slug);
  return p ? { title: p.title, description: p.summary } : {};
}

/** The style the pointer paints into the cover, and how the neighbours below are printed. */
const STYLE: Record<Discipline, PrintMode> = { web: "ascii", watch: "bitmap", "3d": "lines", game: "shapes" };

const GALLERY: Record<Discipline, string> = { web: "Page by page", watch: "On the watch", "3d": "More views", game: "In the game" };

/** How each theme frames the cover: always the real picture first, print on touch. */
function Cover({ theme, trail, src, alt }: { theme: Theme; trail: PrintMode; src: string; alt: string }) {
  const img = (extra: Partial<Parameters<typeof PrintImage>[0]> = {}) => (
    <PrintImage
      src={src}
      alt={alt}
      priority
      mode="photo"
      trailMode={trail}
      cell={trail === "bitmap" ? 3 : 7}
      brightness={trail === "ascii" ? 0.22 : 0.04}
      warm={1}
      sizes="(max-width: 1200px) 92vw, 1150px"
      {...extra}
    />
  );
  if (theme === "terminal")
    return (
      <div className="crt-host rounded-[30px] bg-[#111] p-3 md:p-5" tabIndex={0}>
        <div className="crt relative aspect-[3/2]">{img({ anchor: 0 })}</div>
      </div>
    );
  if (theme === "arcade")
    return (
      <div className="border-4 border-fg">
        <div className="relative aspect-[3/2] overflow-hidden">{img()}</div>
      </div>
    );
  if (theme === "blueprint")
    return (
      <div className="border border-line p-4 md:p-8">
        <div className="relative aspect-[3/2]">{img({ fit: "contain", hue: 0.11, className: "mix-blend-screen" })}</div>
      </div>
    );
  return <div className="relative aspect-[3/2] overflow-hidden rounded-md border border-line">{img()}</div>;
}

/** One project, dressed in the theme of its craft, with paging to its neighbours. */
export default async function ProjectPage({ params }: PageProps<"/work/[slug]">) {
  const { slug } = await params;
  const p = getProject(slug);
  if (!p) notFound();

  const i = PROJECTS.indexOf(p);
  const prev = PROJECTS[(i - 1 + PROJECTS.length) % PROJECTS.length];
  const next = PROJECTS[(i + 1) % PROJECTS.length];
  const craft = CRAFT[p.discipline];
  const siblings = byDiscipline(p.discipline).filter((x) => x.slug !== p.slug).slice(0, 3);

  return (
    <main data-theme={craft.theme} className={`min-h-dvh pb-28 ${craft.theme === "blueprint" ? "blueprint-grid" : ""}`}>
      <article id="top" className="mx-auto max-w-[1200px] px-5 pt-28 md:px-10 md:pt-32">
        <nav aria-label="Breadcrumb" className="font-mono text-xs text-muted">
          <ol className="flex flex-wrap items-center gap-2">
            <li>
              <Link href="/work" className="hover:text-fg">
                Work
              </Link>
            </li>
            <li aria-hidden>/</li>
            <li>
              <Link href={craft.path} className="hover:text-fg">
                {disciplineLabel(p.discipline)}
              </Link>
            </li>
            <li aria-hidden>/</li>
            <li aria-current="page" className="text-fg">
              {p.title}
            </li>
          </ol>
        </nav>

        <h1 className="mt-6 max-w-[18ch] font-display text-[clamp(2.4rem,6vw,5.6rem)] leading-[1]">
          <Scramble trigger="view" text={p.title} />
        </h1>
        <p className="mt-6 max-w-[55ch] text-lg leading-relaxed text-muted">{p.summary}</p>

        <div className="mt-8 flex flex-wrap gap-3">
          {p.live && (
            <a
              href={p.live}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-gold px-5 py-2.5 text-sm font-medium text-bg [text-shadow:none] active:scale-[0.98]"
            >
              {liveLabel(p)} <ArrowUpRight size={14} weight="bold" />
            </a>
          )}
          {p.page && (
            <Link
              href={p.page}
              className="inline-flex items-center gap-1.5 rounded-full bg-gold px-5 py-2.5 text-sm font-medium text-bg [text-shadow:none] active:scale-[0.98]"
            >
              {p.enter} <ArrowRight size={14} weight="bold" />
            </Link>
          )}
          {p.repo && (
            <a
              href={p.repo}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-line px-5 py-2.5 text-sm transition-colors hover:border-fg/40 active:scale-[0.98]"
            >
              <GithubLogo size={14} /> Source
            </a>
          )}
        </div>

        <figure className="mt-14">
          <Cover theme={craft.theme} trail={STYLE[p.discipline]} src={p.cover} alt={`${p.title}`} />
        </figure>

        <dl className="mt-14 grid gap-8 border-t border-line pt-8 md:grid-cols-3">
          <div>
            <dt className="font-mono text-xs text-muted">Craft</dt>
            <dd className="mt-2">
              <Link href={craft.path} className="underline decoration-line underline-offset-4 hover:decoration-current">
                {disciplineLabel(p.discipline)}
              </Link>
            </dd>
          </div>
          {p.stack.length > 0 && (
            <div>
              <dt className="font-mono text-xs text-muted">Stack</dt>
              <dd className="mt-2">{p.stack.join(", ")}</dd>
            </div>
          )}
          {GITHUB_OPEN && p.repo && (
            <div>
              <dt className="font-mono text-xs text-muted">Source</dt>
              <dd className="mt-2 break-all">{decodeURI(p.repo.replace("https://", ""))}</dd>
            </div>
          )}
        </dl>

        <Gallery shots={shotsOf(p)} title={GALLERY[p.discipline]} />

        {siblings.length > 0 && (
          <section aria-labelledby="more" className="mt-24">
            <h2 id="more" className="font-display text-[clamp(1.6rem,3vw,2.4rem)]">
              More {inSentence(disciplineLabel(p.discipline))}
            </h2>
            <ul className="mt-8 grid gap-6 md:grid-cols-3">
              {siblings.map((s) => (
                <li key={s.slug}>
                  <Link href={projectPath(s.slug)} className="group block">
                    <div className="relative aspect-[4/3] overflow-hidden rounded-md border border-line">
                      <PrintImage
                        src={s.card}
                        alt=""
                        mode={STYLE[p.discipline]}
                        cell={p.discipline === "watch" ? 2 : 5}
                        warm={1}
                        sizes="(max-width: 768px) 92vw, 360px"
                        className={craft.theme === "blueprint" ? "mix-blend-screen" : ""}
                      />
                    </div>
                    <p className="mt-3 text-sm">{s.title}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <nav aria-label="Project pagination" className="mt-24 grid grid-cols-2 border-y border-line">
          <Link href={projectPath(prev.slug)} rel="prev" className="group border-r border-line py-8 pr-4">
            <span className="flex items-center gap-2 font-mono text-xs text-muted">
              <ArrowLeft size={14} className="transition-transform group-hover:-translate-x-1" /> Previous
            </span>
            <span className="mt-3 block font-display text-[clamp(1.2rem,2.6vw,2.2rem)] leading-[1.05]">{prev.title}</span>
          </Link>
          <Link href={projectPath(next.slug)} rel="next" className="group py-8 pl-4 text-right">
            <span className="flex items-center justify-end gap-2 font-mono text-xs text-muted">
              Next <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" />
            </span>
            <span className="mt-3 block font-display text-[clamp(1.2rem,2.6vw,2.2rem)] leading-[1.05]">{next.title}</span>
          </Link>
        </nav>
        <p className="mt-4 text-center font-mono text-xs text-muted">
          {String(i + 1).padStart(2, "0")} / {String(PROJECTS.length).padStart(2, "0")}
          <Link href="/work" className="ml-4 underline decoration-line underline-offset-4 hover:text-fg">
            All projects
          </Link>
        </p>
      </article>
    </main>
  );
}
