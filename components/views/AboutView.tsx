"use client";

import Image from "next/image";
import { content } from "@/lib/i18n";
import { useAppContext } from "@/components/Providers";
import { PageFrame } from "@/components/PageFrame";
import { PageHeader } from "@/components/PageHeader";

export function AboutView() {
  const { lang } = useAppContext();
  const t = content[lang];
  const en = lang === "en";

  return (
    <PageFrame>
      <PageHeader
        index={en ? "02 / ABOUT" : "02 / TENTANG"}
        title={en ? "ABOUT" : "TENTANG"}
        aside={en ? "PROFILE" : "PROFIL"}
      />

      <section className="mx-auto w-full max-w-[1400px] px-5 py-12 sm:px-8 md:py-16 lg:px-12">
        <div className="grid items-start gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:gap-20">
          <div className="space-y-6 lg:sticky lg:top-28">
            <div className="relative aspect-[4/5] w-full overflow-hidden border border-line bg-surface">
              <Image
                src="/fotodiri2.png"
                alt="Jan Albireo"
                fill
                priority
                sizes="(min-width: 1024px) 40vw, 90vw"
                className="object-cover object-[center_20%]"
                referrerPolicy="no-referrer"
              />
            </div>
            <p className="meta text-muted">PRESENTED BY: JAN ALBIREO</p>

            <dl className="border-t border-line text-sm">
              {[
                { k: "NAME", v: "Jan Albireo" },
                { k: "BASE", v: "Bogor · Depok · Jakarta" },
                { k: "FOCUS", v: "Interactive Media, Web, Wearables" },
                { k: "PLACEMENT", v: "Samsara Group / INFIA Pariwara" },
              ].map((row) => (
                <div
                  key={row.k}
                  className="grid grid-cols-[92px_1fr] gap-3 border-b border-line py-2.5"
                >
                  <dt className="meta text-muted">{row.k}</dt>
                  <dd className="leading-snug">{row.v}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div>
            <h2 className="display text-3xl sm:text-4xl">
              HELLO, I&apos;M
              <br />
              JAN ALBIREO
            </h2>

            <div className="mt-6 max-w-[62ch] space-y-4 text-[15px] leading-relaxed text-muted sm:text-base">
              {t.about.paragraphs.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>

            <div className="mt-10">
              <p className="meta mb-3 text-muted">CORE FOCUS AREAS</p>
              <div className="grid gap-px border border-line bg-line sm:grid-cols-2">
                {t.snapshot.map((snap, i) => (
                  <div key={i} className="bg-paper p-5">
                    <span className="meta text-muted">PILLAR 0{i + 1}</span>
                    <h3 className="display-sm mt-1.5 text-base">{snap.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted">{snap.description}</p>
                  </div>
                ))}
              </div>
            </div>

            <p className="meta mt-6 max-w-[62ch] leading-relaxed text-muted normal-case tracking-normal">
              {t.about.aiNote}
            </p>
          </div>
        </div>
      </section>

      {/* INTERNSHIP EXPERIENCE */}
      <section
        id="experience"
        className="scroll-mt-28 border-y border-line bg-accent text-accent-ink"
      >
        <div className="mx-auto grid w-full max-w-[1400px] items-start gap-10 px-5 py-14 sm:px-8 md:py-20 lg:grid-cols-[1fr_1fr] lg:gap-16 lg:px-12">
          <div>
            <p className="meta text-accent-ink/70">{t.internship.section}</p>
            <h2 className="display mt-3 text-3xl sm:text-4xl">{t.internship.title}</h2>
            <p className="mt-4 max-w-[46ch] text-sm leading-relaxed sm:text-base">
              {t.internship.description}
            </p>
          </div>

          <div className="border border-accent-ink/30 p-5 sm:p-6">
            <div className="grid grid-cols-2 gap-4 border-b border-accent-ink/30 pb-4">
              <div>
                <p className="meta text-accent-ink/70">PERIOD</p>
                <p className="display-sm mt-1 text-lg">2026</p>
              </div>
              <div>
                <p className="meta text-accent-ink/70">DURATION</p>
                <p className="display-sm mt-1 text-lg">3 MONTHS</p>
              </div>
            </div>

            <p className="meta mt-4 text-accent-ink/70">ORGANIZATION</p>
            <p className="display-sm mt-1 text-lg">Samsara Group / INFIA Pariwara</p>

            <p className="meta mt-4 text-accent-ink/70">WORKSTREAMS</p>
            <ul className="mt-2 flex flex-wrap gap-2">
              {t.internship.roles.map((role) => (
                <li key={role} className="meta border border-accent-ink/30 px-2 py-1 text-[10px]">
                  {role}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </PageFrame>
  );
}
