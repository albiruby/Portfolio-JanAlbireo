"use client";

import Link from "next/link";
import { content } from "@/lib/i18n";
import { useAppContext } from "@/components/Providers";
import { PageFrame } from "@/components/PageFrame";
import { PageHeader } from "@/components/PageHeader";
import { BitmapIcon, type BitmapIconName } from "@/components/ascii/BitmapIcon";

// Order follows t.skills.categories: game, web/app, wearable, design, workflow.
const CATEGORY_ICONS: BitmapIconName[] = ["game", "web", "watch", "eye", "chip"];

export function SkillsView() {
  const { lang } = useAppContext();
  const t = content[lang];
  const en = lang === "en";

  const extras = [
    { k: t.skills.languagesLbl, v: t.skills.languagesVal },
    { k: t.skills.softSkillsLbl, v: t.skills.softSkillsVal },
    { k: t.skills.relevantInterestsLbl, v: t.skills.relevantInterestsVal },
  ];

  return (
    <PageFrame>
      <PageHeader
        index={en ? "03 / SKILLS" : "03 / KEAHLIAN"}
        title={
          en ? (
            <>
              Tools &amp; <em>toolkit</em>
            </>
          ) : (
            <>
              Alat &amp; <em>keahlian</em>
            </>
          )
        }
        aside={en ? "TOOLKIT" : "PERANGKAT"}
        icon="chip"
      />

      <section className="mx-auto w-full max-w-[1400px] px-5 py-12 sm:px-8 md:py-16 lg:px-12">
        <h2 className="sr-only">{t.skills.title}</h2>
        <ol className="border-t border-ink">
          {t.skills.categories.map((cat, idx) => (
            <li
              key={cat.name}
              className="grid gap-4 border-b border-ink py-7 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.4fr)] md:gap-10"
            >
              <div className="flex items-start gap-4">
                <span className="font-pixel text-4xl leading-none text-accent sm:text-5xl">{String(idx + 1).padStart(2, "0")}</span>
                <div>
                  <h3 className="display-sm text-[1.8rem] sm:text-[2.1rem]">{cat.name}</h3>
                  <p className="meta mt-1 flex items-center gap-2 text-muted">
                    <BitmapIcon name={CATEGORY_ICONS[idx] ?? "chip"} className="h-3 w-3 text-accent" />
                    {cat.items.length} {en ? "ITEMS" : "ITEM"}
                  </p>
                </div>
              </div>
              <ul className="flex flex-wrap content-start gap-1.5">
                {cat.items.map((item) => (
                  <li key={item} className="chip bg-surface py-2 text-[11px]">
                    {item}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </section>

      <section className="dot-field border-y border-ink">
        <div className="mx-auto w-full max-w-[1400px] px-5 py-12 sm:px-8 md:py-16 lg:px-12">
          <dl className="grid gap-px border border-ink bg-ink md:grid-cols-3">
            {extras.map((row) => (
              <div key={row.k} className="bg-surface p-6">
                <dt className="meta text-ink">{row.k}</dt>
                <dd className="mt-3 text-[15px] leading-relaxed text-muted">{row.v}</dd>
              </div>
            ))}
          </dl>
          <Link href="/education" className="btn btn-outline mt-8">
            {en ? "Next: education" : "Berikutnya: pendidikan"}
          </Link>
        </div>
      </section>
    </PageFrame>
  );
}
