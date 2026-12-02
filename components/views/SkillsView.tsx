"use client";

import Link from "next/link";
import { content } from "@/lib/i18n";
import { useAppContext } from "@/components/Providers";
import { PageFrame } from "@/components/PageFrame";
import { PageHeader } from "@/components/PageHeader";

export function SkillsView() {
  const { lang } = useAppContext();
  const t = content[lang];
  const en = lang === "en";

  return (
    <PageFrame>
      <PageHeader
        index={en ? "03 / SKILLS" : "03 / KEAHLIAN"}
        title={t.skills.title}
        aside={en ? "TOOLKIT" : "PERANGKAT"}
      />

      <section className="mx-auto w-full max-w-[1400px] px-5 py-12 sm:px-8 md:py-16 lg:px-12">
        <div className="grid gap-14 lg:grid-cols-[1.1fr_0.9fr] lg:gap-20">
          <div>
            <div className="border-t border-line">
              {t.skills.categories.map((cat, idx) => (
                <div
                  key={cat.name}
                  className="grid gap-2 border-b border-line py-4 sm:grid-cols-[190px_1fr] sm:gap-6"
                >
                  <span className="meta text-muted">
                    0{idx + 1} / {cat.name}
                  </span>
                  <p className="text-sm leading-relaxed">{cat.items.join(" · ")}</p>
                </div>
              ))}
            </div>

            <Link href="/education" className="btn btn-outline mt-8">
              {en ? "VIEW EDUCATION" : "LIHAT PENDIDIKAN"}
            </Link>
          </div>

          <div>
            <dl className="space-y-5 border-t border-line pt-6 text-sm">
              {[
                { k: t.skills.languagesLbl, v: t.skills.languagesVal },
                { k: t.skills.softSkillsLbl, v: t.skills.softSkillsVal },
                { k: t.skills.relevantInterestsLbl, v: t.skills.relevantInterestsVal },
              ].map((row) => (
                <div key={row.k} className="border-b border-line pb-5">
                  <dt className="meta mb-2 text-muted">{row.k}</dt>
                  <dd className="leading-relaxed text-muted">{row.v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>
    </PageFrame>
  );
}
