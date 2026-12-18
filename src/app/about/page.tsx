import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, FilePdf, GithubLogo, LinkedinLogo } from "@phosphor-icons/react/dist/ssr";
import { COUNTS, CRAFT, DISCIPLINES, PROFILE, PROJECTS } from "@/data/projects";
import { NoteStack } from "@/components/pages/NoteStack";
import { Thread } from "@/components/pages/Thread";
import { RisoPortrait } from "@/components/pages/RisoPortrait";

export const metadata: Metadata = {
  title: "About",
  description: "Jan Albireo builds brand websites, Garmin watch faces, Blender 3D worlds and games.",
};

/** Tools counted straight from the projects, most used first. */
function tools() {
  const count = new Map<string, number>();
  for (const p of PROJECTS) for (const s of p.stack) count.set(s, (count.get(s) ?? 0) + 1);
  return [...count.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

// Two inks: each craft block is printed in one of them.
const INK = ["bg-gold text-[#16181f]", "bg-blue text-[#e8e6e0]"];

/** About, printed as a two-colour riso zine on paper. */
export default function AboutPage() {
  return (
    <main data-theme="riso" className="relative isolate min-h-dvh bg-bg pb-28">
      <Thread />
      <section id="top" className="mx-auto grid max-w-[1400px] gap-14 px-5 pt-28 md:px-10 md:pt-32 lg:grid-cols-[1.15fr_1fr] lg:items-center">
        <div>
          <h1 className="riso-title font-display text-[clamp(3.2rem,9vw,8rem)] leading-[0.9]">Hi, I&apos;m Jan<span data-thread="start">.</span></h1>
          <p className="mt-10 max-w-[44ch] text-xl leading-relaxed">
            I&apos;m {PROFILE.name}. I work across four crafts that rarely share a desk: brand websites in
            Next.js, watch faces for Garmin in Monkey C, procedural Blender scenes driven by Python, and
            games, from a browser puzzle to worlds on Roblox.
          </p>
          <p className="mt-6 max-w-[44ch] text-lg leading-relaxed text-muted">
            The habits carry over between them: a clear brief, careful detail, and work that ships.
          </p>
        </div>
        <RisoPortrait />
      </section>

      <section aria-labelledby="make" className="mx-auto mt-32 max-w-[1400px] px-5 md:px-10">
        <h2 id="make" className="riso-title font-display text-[clamp(2.2rem,5vw,4rem)] leading-[1]">
          What I make
        </h2>
        <ul className="mt-10 grid gap-4 md:grid-cols-2">
          {DISCIPLINES.map((d, i) => (
            <li key={d.id}>
              <Link
                href={CRAFT[d.id].path}
                className={`group relative block overflow-hidden p-7 md:p-9 ${INK[(i + (i >> 1)) % 2]} mix-blend-multiply`}
              >
                <span className="flex items-baseline justify-between gap-4">
                  <span className="font-display text-[clamp(2rem,4vw,3.2rem)] leading-none">{d.label}</span>
                  <span className="font-mono text-sm">{COUNTS[d.id]}</span>
                </span>
                <span className="mt-5 block max-w-[40ch] text-base leading-relaxed opacity-85">{d.blurb}</span>
                <span className="mt-6 inline-flex items-center gap-2 font-mono text-xs">
                  Open the page <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="notes" className="mx-auto mt-32 grid max-w-[1400px] gap-14 overflow-x-clip px-5 pb-6 md:px-10 lg:grid-cols-[1fr_1.1fr] lg:items-center">
        <div>
          <h2 id="notes" className="riso-title font-display text-[clamp(2.2rem,5vw,4rem)] leading-[1]">
            Notes from the projects
          </h2>
          <p className="mt-6 max-w-[40ch] text-lg leading-relaxed text-muted">Take the top one and throw it aside to read the next.</p>
        </div>
        <NoteStack />
      </section>

      <section aria-labelledby="tools" className="mx-auto mt-32 grid max-w-[1400px] gap-10 px-5 md:px-10 lg:grid-cols-[1fr_2fr]">
        <div>
          <h2 id="tools" className="riso-title font-display text-[clamp(2.2rem,5vw,4rem)] leading-[1]">
            Tools
          </h2>
          <p className="mt-4 max-w-[32ch] text-muted">Counted from the projects on this site, most used first.</p>
        </div>
        <ul className="flex flex-wrap content-start gap-2">
          {tools().map(([name, n]) => (
            <li key={name} className="inline-flex items-center gap-2 rounded-full border border-fg/25 px-4 py-2 text-sm">
              {name}
              <span className="font-mono text-xs text-blue">{n}</span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="name" className="mx-auto mt-32 grid max-w-[1400px] gap-10 px-5 md:px-10 lg:grid-cols-[1fr_2fr]">
        <h2 id="name" className="riso-title font-display text-[clamp(2.2rem,5vw,4rem)] leading-[1]">
          Why Albireo
        </h2>
        <div>
          <p className="max-w-[52ch] text-xl leading-relaxed">
            Albireo is a double star in the constellation Cygnus. To the eye it is one point of light; through a
            small telescope it splits into a gold star and a blue one. Different work, best seen together.
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link href="/#contact" data-thread="end" className="rounded-full bg-fg px-6 py-3 text-sm font-medium text-bg active:scale-[0.98]">
              Get in touch
            </Link>
            <a
              href={PROFILE.github}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-fg/30 px-6 py-3 text-sm transition-colors hover:border-fg"
            >
              <GithubLogo size={16} /> GitHub
            </a>
            <a href={PROFILE.linkedin} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full border border-fg/30 px-6 py-3 text-sm transition-colors hover:border-fg">
              <LinkedinLogo size={16} /> LinkedIn
            </a>
            <a href={PROFILE.cv} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full border border-fg/30 px-6 py-3 text-sm transition-colors hover:border-fg">
              <FilePdf size={16} /> CV
            </a>
          </div>
        </div>
      </section>
    </main>
  );
}
