import type { Metadata } from "next";
import Link from "next/link";
import { DownloadSimple, GithubLogo, LinkedinLogo } from "@phosphor-icons/react/dist/ssr";
import { GITHUB_OPEN, PROFILE } from "@/data/projects";
import { CV, EDUCATION, EXPERIENCE, INTERESTS, LANGUAGES, SELECTED, SKILLS, TRAINING } from "@/data/cv";
import { CvPortrait } from "@/components/pages/CvPortrait";

export const metadata: Metadata = {
  title: "CV",
  description: "CV of Jan Albireo: experience, projects, education and skills, with a PDF to download.",
};

const bare = (url: string) => url.replace(/^https?:\/\//, "");

function Block({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="cv-block">
      <h2 id={id} className="cv-h2 font-display">
        {title}
      </h2>
      {children}
    </section>
  );
}

/** `narrow` puts the date under the title, for the side column. */
function Entries({ items, narrow = false }: { items: typeof EXPERIENCE; narrow?: boolean }) {
  return (
    <ul className="cv-entries">
      {items.map((e) => (
        <li key={e.title} className="cv-entry">
          <div className={narrow ? "" : "grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-6"}>
            <h3 className="font-semibold">{e.title}</h3>
            {e.when && <p className="cv-small whitespace-nowrap font-mono text-muted">{e.when}</p>}
          </div>
          {e.role && <p>{e.role}</p>}
          {e.place && <p className="text-muted">{e.place}</p>}
          {e.points && (
            <ul className="cv-points">
              {e.points.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          )}
          {e.links && (
            <p className="cv-screen mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm">
              {e.links.map((l) => (
                <Link key={l.href} href={l.href} className="tap text-blue underline underline-offset-4 hover:no-underline">
                  See {l.label}
                </Link>
              ))}
            </p>
          )}
        </li>
      ))}
    </ul>
  );
}

/** The CV as a sheet of paper on a cutting mat. Printing the page gives the sheet alone, which is also how the PDF is made. */
export default function CvPage() {
  return (
    <main data-theme="mat" className="min-h-dvh overflow-x-clip pb-28">
      <div className="cv-layout mx-auto grid max-w-[1280px] gap-10 px-5 pt-28 md:px-10 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-14">
        <header id="top" className="cv-screen lg:sticky lg:top-28 lg:self-start">
          <h1 className="font-display text-[clamp(4rem,9vw,7rem)] leading-[0.85]">CV</h1>
          <p className="mt-6 max-w-[34ch] leading-relaxed text-muted">Read it here, or take the PDF with you.</p>
          <a
            href={PROFILE.cvFile}
            download
            className="mt-7 inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-gold px-6 py-3 text-sm font-medium text-bg transition-transform active:scale-[0.98]"
          >
            <DownloadSimple size={17} aria-hidden /> Download PDF
          </a>
          <p className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-sm">
            <a href={PROFILE.linkedin} target="_blank" rel="noreferrer" className="tap inline-flex items-center gap-1.5 underline-offset-4 hover:underline">
              <LinkedinLogo size={16} aria-hidden /> LinkedIn
            </a>
            <a href={PROFILE.github} target="_blank" rel="noreferrer" className="tap inline-flex items-center gap-1.5 underline-offset-4 hover:underline">
              <GithubLogo size={16} aria-hidden /> GitHub
            </a>
          </p>
        </header>

        <article className="cv-sheet" aria-label={`CV of ${PROFILE.name}`}>
          <div className="flex items-start justify-between gap-8">
            <div>
              <p className="cv-name font-display">{PROFILE.name}</p>
              <p className="mt-2 font-medium">{CV.headline}</p>
              <p className="cv-small mt-3 flex flex-wrap gap-x-5 gap-y-1 font-mono text-muted">
                <span>{CV.location}</span>
                <a href={PROFILE.site} className="tap min-w-0 wrap-anywhere hover:text-fg">{bare(PROFILE.site)}</a>
                <a href={PROFILE.linkedin} className="tap min-w-0 wrap-anywhere hover:text-fg">{bare(PROFILE.linkedin)}</a>
                {GITHUB_OPEN && <a href={PROFILE.github} className="tap min-w-0 wrap-anywhere hover:text-fg">{bare(PROFILE.github)}</a>}
              </p>
            </div>
            <CvPortrait />
          </div>
          <p className="cv-profile">{CV.profile}</p>

          <div className="cv-columns">
            <div>
              <Block id="experience" title="Experience">
                <Entries items={EXPERIENCE} />
              </Block>
              <Block id="projects" title="Projects">
                <Entries items={SELECTED} />
              </Block>
            </div>
            <div>
              <Block id="education" title="Education">
                <Entries items={EDUCATION} narrow />
              </Block>
              <Block id="skills" title="Skills">
                <dl className="cv-entries">
                  {SKILLS.map((s) => (
                    <div key={s.name} className="cv-entry">
                      <dt className="font-semibold">{s.name}</dt>
                      <dd className="text-muted">{s.items.join(", ")}</dd>
                    </div>
                  ))}
                </dl>
              </Block>
              <Block id="training" title="Training">
                <Entries items={TRAINING} narrow />
              </Block>
              <Block id="languages" title="Languages">
                <p>{LANGUAGES.join(". ")}.</p>
              </Block>
              <Block id="interests" title="Interests">
                <p>{INTERESTS.join(". ")}.</p>
              </Block>
            </div>
          </div>
        </article>
      </div>
    </main>
  );
}
