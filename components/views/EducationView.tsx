"use client";

import Link from "next/link";
import { content } from "@/lib/i18n";
import { useAppContext } from "@/components/Providers";
import { PageFrame } from "@/components/PageFrame";
import { PageHeader } from "@/components/PageHeader";

export function EducationView() {
  const { lang } = useAppContext();
  const t = content[lang];
  const en = lang === "en";

  return (
    <PageFrame>
      <PageHeader
        index={en ? "04 / EDUCATION" : "04 / PENDIDIKAN"}
        title={t.education.title}
        aside={en ? "ACADEMIC" : "AKADEMIK"}
      />

      <section className="mx-auto w-full max-w-[1400px] px-5 py-12 sm:px-8 md:py-16 lg:px-12">
        <div className="grid gap-14 lg:grid-cols-2 lg:gap-20">
          <div>
            <div className="border-t border-line">
              {t.education.items.map((ed, i) => (
                <article key={i} className="border-b border-line py-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="meta text-muted">{ed.period}</span>
                    {ed.badge && <span className="meta text-muted">{ed.badge}</span>}
                  </div>
                  <h2 className="display-sm mt-2 text-lg">{ed.school}</h2>
                  <p className="mt-1 text-sm">{ed.degree}</p>
                  <p className="meta mt-1 text-muted">{ed.location}</p>
                  {ed.relevantCourseworkText && (
                    <p className="mt-3 text-sm leading-relaxed text-muted">
                      <span className="meta mr-2 text-ink">{ed.relevantCourseworkText}</span>
                      {ed.relevantCourseworkValue}
                    </p>
                  )}
                </article>
              ))}
            </div>

            <p className="meta mt-10 mb-3 text-muted">{t.certification.title}</p>
            <div className="border-t border-line">
              {t.certification.items.map((cert, i) => (
                <article key={i} className="border-b border-line py-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="meta text-muted">{cert.period}</span>
                    <span className="meta text-muted">{cert.organizer}</span>
                  </div>
                  <h3 className="display-sm mt-2 text-base">{cert.program}</h3>
                  <p className="meta mt-1 text-muted">{cert.location}</p>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{cert.description}</p>
                </article>
              ))}
            </div>
          </div>

          <div>
            <p className="meta mb-3 text-muted">{t.academicExperience.title}</p>
            <div className="border-t border-line">
              {t.academicExperience.items.map((exp, i) => (
                <article key={i} className="border-b border-line py-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="meta text-muted">{exp.period}</span>
                    <span className="meta text-muted">{exp.location}</span>
                  </div>
                  <h2 className="display-sm mt-2 text-lg">{exp.title}</h2>
                  <p className="meta mt-1 text-muted">{exp.role}</p>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{exp.description}</p>
                  <ul className="mt-3 space-y-1.5">
                    {exp.bullets.map((bullet, bIdx) => (
                      <li
                        key={bIdx}
                        className="flex items-start gap-2 text-sm leading-relaxed text-muted"
                      >
                        <span className="mt-2 h-1 w-1 shrink-0 bg-accent" aria-hidden="true" />
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>

            <Link href="/skills" className="btn btn-outline mt-8">
              {en ? "VIEW SKILLS" : "LIHAT KEAHLIAN"}
            </Link>
          </div>
        </div>
      </section>
    </PageFrame>
  );
}
