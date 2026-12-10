"use client";

import Link from "next/link";
import { content } from "@/lib/i18n";
import { useAppContext } from "@/components/Providers";
import { PageFrame } from "@/components/PageFrame";
import { PageHeader } from "@/components/PageHeader";

// A ledger: date column on the left, entry on the right, ruled like a logbook.
function LedgerRow({ period, children }: { period: string; children: React.ReactNode }) {
  return (
    <li className="grid gap-2 border-b border-ink py-6 sm:grid-cols-[150px_minmax(0,1fr)] sm:gap-8">
      <span className="meta text-accent">{period}</span>
      <div>{children}</div>
    </li>
  );
}

export function EducationView() {
  const { lang } = useAppContext();
  const t = content[lang];
  const en = lang === "en";

  return (
    <PageFrame>
      <PageHeader
        index={en ? "04 / EDUCATION" : "04 / PENDIDIKAN"}
        title={
          en ? (
            <>
              Study &amp; <em>training</em>
            </>
          ) : (
            <>
              Studi &amp; <em>pelatihan</em>
            </>
          )
        }
        aside={en ? "ACADEMIC" : "AKADEMIK"}
        icon="cap"
      />

      <section className="mx-auto w-full max-w-[1400px] px-5 py-12 sm:px-8 md:py-16 lg:px-12">
        <div className="grid gap-14 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:gap-16">
          <div>
            <h2 className="display text-[clamp(2.2rem,4vw,3.2rem)]">{t.education.title}</h2>
            <ol className="mt-6 border-t border-ink">
              {t.education.items.map((ed) => (
                <LedgerRow key={ed.school} period={ed.period}>
                  {ed.badge && <p className="meta text-muted">{ed.badge}</p>}
                  <h3 className="display-sm mt-1 text-[1.9rem]">{ed.school}</h3>
                  <p className="mt-1 text-[15px]">{ed.degree}</p>
                  <p className="meta mt-1 text-muted">{ed.location}</p>
                  {"relevantCourseworkText" in ed && ed.relevantCourseworkText && (
                    <p className="mt-4 text-sm leading-relaxed text-muted">
                      <span className="meta mr-1 text-ink">{ed.relevantCourseworkText}</span>
                      {ed.relevantCourseworkValue}
                    </p>
                  )}
                </LedgerRow>
              ))}
            </ol>

            <h2 className="display mt-16 text-[clamp(2.2rem,4vw,3.2rem)]">{t.academicExperience.title}</h2>
            <ol className="mt-6 border-t border-ink">
              {t.academicExperience.items.map((exp) => (
                <LedgerRow key={exp.title} period={exp.period}>
                  <p className="meta text-muted">{exp.location}</p>
                  <h3 className="display-sm mt-1 text-[1.9rem]">{exp.title}</h3>
                  <p className="meta mt-1 text-ink">{exp.role}</p>
                  <p className="mt-3 text-[15px] leading-relaxed text-muted">{exp.description}</p>
                  <ul className="mt-3 space-y-2">
                    {exp.bullets.map((bullet) => (
                      <li key={bullet} className="grid grid-cols-[1.25rem_minmax(0,1fr)] text-sm leading-relaxed text-muted">
                        <span className="meta pt-0.5 text-accent" aria-hidden="true">
                          +
                        </span>
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                </LedgerRow>
              ))}
            </ol>
          </div>

          <div>
            <h2 className="display text-[clamp(2.2rem,4vw,3.2rem)]">{t.certification.title}</h2>
            <ul className="mt-6 space-y-4">
              {t.certification.items.map((cert) => (
                <li key={cert.program} className="stamp bg-surface p-[10px]">
                  <article className="border border-ink/25 p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="meta text-accent">{cert.period}</span>
                      <span className="meta text-ink">{cert.organizer}</span>
                    </div>
                    <h3 className="display-sm mt-3 text-2xl">{cert.program}</h3>
                    <p className="meta mt-1 text-muted">{cert.location}</p>
                    <p className="mt-3 text-sm leading-relaxed text-muted">{cert.description}</p>
                  </article>
                </li>
              ))}
            </ul>

            <Link href="/contact" className="btn btn-outline mt-8">
              {en ? "Next: contact" : "Berikutnya: kontak"}
            </Link>
          </div>
        </div>
      </section>
    </PageFrame>
  );
}
