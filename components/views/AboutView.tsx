"use client";

import { content } from "@/lib/i18n";
import { useAppContext } from "@/components/Providers";
import { PageFrame } from "@/components/PageFrame";
import { PageHeader } from "@/components/PageHeader";
import { AsciiRule } from "@/components/ascii/AsciiRule";
import { PortraitPlate } from "@/components/ascii/PortraitPlate";

export function AboutView() {
  const { lang } = useAppContext();
  const t = content[lang];
  const en = lang === "en";

  const facts = [
    { k: en ? "NAME" : "NAMA", v: "Jan Albireo" },
    { k: en ? "BASE" : "DOMISILI", v: "Bogor · Depok · Jakarta" },
    { k: en ? "STUDY" : "STUDI", v: "Teknik Multimedia Digital, Politeknik Negeri Jakarta" },
    { k: "FOCUS", v: en ? "Interactive media, web, wearables" : "Media interaktif, web, wearable" },
    { k: en ? "PLACEMENT" : "MAGANG", v: "Samsara Group / INFIA Pariwara" },
  ];

  return (
    <PageFrame>
      <PageHeader
        index={en ? "02 / ABOUT" : "02 / TENTANG"}
        title={
          en ? (
            <>
              About <em>me</em>
            </>
          ) : (
            <>
              Tentang <em>saya</em>
            </>
          )
        }
        aside={en ? "PROFILE" : "PROFIL"}
        icon="eye"
      />

      <section className="mx-auto w-full max-w-[1400px] px-5 py-12 sm:px-8 md:py-16 lg:px-12">
        <div className="grid items-start gap-12 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-20">
          <div className="space-y-6 lg:sticky lg:top-28">
            <PortraitPlate
              figure="FIG. 02 / PORTRAIT"
              caption="JAN ALBIREO"
              hint={en ? "SWITCH VIEW ↑" : "GANTI TAMPILAN ↑"}
              fontSize={7}
            />

            <dl className="border border-ink bg-surface">
              {facts.map((row) => (
                <div
                  key={row.k}
                  className="grid grid-cols-[96px_minmax(0,1fr)] gap-3 border-b border-dashed border-line px-4 py-3 last:border-b-0"
                >
                  <dt className="meta text-muted">{row.k}</dt>
                  <dd className="text-sm leading-snug">{row.v}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div>
            <h2 className="display text-[clamp(2.6rem,5.5vw,4.6rem)]">
              {en ? "Hello, I'm" : "Halo, saya"}
              <br />
              <em className="text-accent">Jan Albireo.</em>
            </h2>

            <div className="mt-8 max-w-[62ch] space-y-5 text-base leading-relaxed text-muted sm:text-[17px]">
              {t.about.paragraphs.map((p, i) => (
                <p key={i} className={i === 0 ? "text-ink" : undefined}>
                  {p}
                </p>
              ))}
            </div>

            <AsciiRule className="mt-12 text-line" />

            <h3 className="meta mt-8 text-ink">{en ? "CORE FOCUS" : "FOKUS UTAMA"}</h3>
            <ol className="mt-4 border-t border-ink">
              {t.snapshot.map((snap, i) => (
                <li
                  key={snap.title}
                  className="grid grid-cols-[3rem_minmax(0,1fr)] gap-4 border-b border-ink py-5 sm:grid-cols-[3rem_minmax(0,0.9fr)_minmax(0,1.1fr)]"
                >
                  <span className="font-pixel text-3xl leading-none text-accent">{String(i + 1).padStart(2, "0")}</span>
                  <h4 className="display-sm text-2xl">{snap.title}</h4>
                  <p className="col-start-2 text-sm leading-relaxed text-muted sm:col-start-auto">
                    {snap.description}
                  </p>
                </li>
              ))}
            </ol>

            <p className="mt-6 max-w-[62ch] text-xs leading-relaxed text-muted">{t.about.aiNote}</p>
          </div>
        </div>
      </section>

      {/* INTERNSHIP */}
      <section id="experience" className="dot-field-accent scroll-mt-28 border-y border-ink bg-accent text-accent-ink">
        <div className="mx-auto grid w-full max-w-[1400px] items-start gap-10 px-5 py-14 sm:px-8 md:py-20 lg:grid-cols-2 lg:gap-16 lg:px-12">
          <div>
            <p className="meta">{t.internship.section}</p>
            <h2 className="display mt-4 text-[clamp(2.6rem,5.5vw,4.6rem)]">{t.internship.title}</h2>
            <p className="mt-5 max-w-[46ch] text-base leading-relaxed">{t.internship.description}</p>
          </div>

          <div className="stamp bg-paper p-[10px] text-ink">
            <div className="border border-ink/25 p-5 sm:p-6">
              <div className="grid grid-cols-2 gap-4 border-b border-ink pb-4">
                <div>
                  <p className="meta text-muted">{en ? "PERIOD" : "PERIODE"}</p>
                  <p className="display mt-1 text-4xl">2026</p>
                </div>
                <div>
                  <p className="meta text-muted">{en ? "DURATION" : "DURASI"}</p>
                  <p className="display mt-1 text-4xl">
                    3 <em>{en ? "months" : "bulan"}</em>
                  </p>
                </div>
              </div>

              <p className="meta mt-5 text-muted">{en ? "ORGANIZATION" : "ORGANISASI"}</p>
              <p className="display-sm mt-1 text-2xl">Samsara Group / INFIA Pariwara</p>

              <p className="meta mt-5 text-muted">{en ? "WORKSTREAMS" : "LINGKUP KERJA"}</p>
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {t.internship.roles.map((role) => (
                  <li key={role} className="chip border-ink">
                    {role}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>
    </PageFrame>
  );
}
