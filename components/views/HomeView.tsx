"use client";

import Link from "next/link";
import { content } from "@/lib/i18n";
import { projectsData } from "@/lib/projects-data";
import { CV_URL } from "@/lib/site";
import { useAppContext } from "@/components/Providers";
import { PageFrame } from "@/components/PageFrame";
import { ProjectCard } from "@/components/ProjectCard";
import { AsciiBezel } from "@/components/ascii/AsciiBezel";
import { AsciiRule } from "@/components/ascii/AsciiRule";
import { BitmapIcon, type BitmapIconName } from "@/components/ascii/BitmapIcon";
import { MisregisteredTitle } from "@/components/ascii/MisregisteredTitle";
import { PortraitPlate } from "@/components/ascii/PortraitPlate";
import { RotatingSeal } from "@/components/ascii/RotatingSeal";
import { ScrambleText } from "@/components/ascii/ScrambleText";

// Semester -> cap, featured work (mostly Garmin) -> watch, Roblox focus -> game, agency placement -> web.
const STAMP_ICONS: BitmapIconName[] = ["cap", "watch", "game", "web"];

export function HomeView() {
  const { lang } = useAppContext();
  const t = content[lang];
  const en = lang === "en";

  const indexItems = [
    { label: en ? "Selected work" : "Karya terpilih", href: "/projects", icon: "watch" },
    { label: en ? "About me" : "Tentang saya", href: "/about", icon: "eye" },
    { label: en ? "Internship" : "Magang industri", href: "/about#experience", icon: "web" },
    { label: en ? "Technical skills" : "Keahlian teknis", href: "/skills", icon: "chip" },
    { label: en ? "Education" : "Pendidikan", href: "/education", icon: "cap" },
    { label: en ? "Contact" : "Kontak", href: "/contact", icon: "mail" },
  ] as const;

  const featured = projectsData.slice(0, 6);

  return (
    <PageFrame>
      {/* HERO */}
      <section id="home" className="border-b border-ink">
        <div className="mx-auto w-full max-w-[1400px] px-5 pt-8 pb-14 sm:px-8 md:pt-12 md:pb-20 lg:px-12">
          <div className="mb-8 flex flex-wrap items-center gap-x-5 gap-y-2">
            <span className="meta text-ink">{t.hero.intro}</span>
            <span className="meta hidden text-muted sm:inline">{t.hero.portfolioYear}</span>
            <span className="meta ml-auto inline-flex items-center gap-2 border border-ink px-2 py-1 text-ink">
              <span className="h-1.5 w-1.5 shrink-0 bg-accent" aria-hidden="true" />
              {t.hero.badge}
            </span>
          </div>

          <div className="grid items-start gap-12 lg:grid-cols-[1.25fr_0.75fr] lg:gap-14">
            <div>
              <MisregisteredTitle className="display text-[clamp(4.6rem,15vw,13.5rem)]">
                Jan
                <br />
                <em className="text-accent">Albireo</em>
              </MisregisteredTitle>

              <p className="label mt-8 text-[13px] text-ink">
                <ScrambleText text={t.hero.role2.toUpperCase()} onMount />
              </p>

              <p className="mt-5 max-w-[56ch] text-[15px] leading-relaxed text-muted sm:text-base">
                {t.hero.description}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link href="/projects" className="btn btn-solid">
                  {t.hero.primaryCta}
                </Link>
                <a href={CV_URL} target="_blank" rel="noreferrer" className="btn btn-outline">
                  {t.hero.secondaryCta} ↗
                </a>
              </div>

              <ul className="mt-10 flex flex-wrap gap-1.5" aria-label={en ? "Focus areas" : "Area fokus"}>
                {t.hero.pills.map((pill) => (
                  <li key={pill} className="chip">
                    {pill}
                  </li>
                ))}
              </ul>
            </div>

            <div className="crop-marks relative mx-auto w-full max-w-[460px] lg:mx-0 lg:mt-3">
              <RotatingSeal
                text={en ? "JAN ALBIREO · INTERACTIVE MEDIA · BOGOR · 2026 · " : "JAN ALBIREO · MEDIA INTERAKTIF · BOGOR · 2026 · "}
                className="absolute top-[58%] -left-4 z-10 w-24 sm:-left-12 sm:w-28"
              />
              <PortraitPlate
                figure="FIG. 01 / SELF PORTRAIT"
                caption={en ? "21 GLYPHS · 1 PHOTO" : "21 GLIF · 1 FOTO"}
                hint={en ? "MOVE CURSOR ↗" : "GERAKKAN KURSOR ↗"}
                priority
              />
            </div>
          </div>
        </div>
      </section>

      {/* STAMP STRIP */}
      <section className="dot-field border-b border-ink">
        <div className="mx-auto w-full max-w-[1400px] px-5 py-12 sm:px-8 md:py-16 lg:px-12">
          <div className="mb-6 flex items-baseline justify-between gap-4">
            <p className="meta text-ink">
              <ScrambleText onView text={`02 / ${en ? "AT A GLANCE" : "SEKILAS"}`} />
            </p>
            <p className="meta text-muted">{en ? "SERIES 2026" : "SERI 2026"}</p>
          </div>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {t.snapshot.map((snap, i) => {
              const hot = i === 3;
              return (
                <li
                  key={snap.title}
                  className={`stamp p-[10px] ${hot ? "bg-accent text-accent-ink" : "bg-surface text-ink"}`}
                >
                  <div
                    className={`flex h-full flex-col border p-4 ${hot ? "border-accent-ink/40" : "border-ink/25"}`}
                  >
                    <div className="flex items-start justify-between">
                      <BitmapIcon name={STAMP_ICONS[i]} className={`h-7 w-7 ${hot ? "" : "text-accent"}`} />
                      <span className="font-pixel text-3xl leading-none">{String(i + 1).padStart(2, "0")}</span>
                    </div>
                    <h2 className="display-sm mt-6 text-2xl">{snap.title}</h2>
                    <p className={`mt-2 text-sm leading-relaxed ${hot ? "" : "text-muted"}`}>
                      {snap.description}
                    </p>
                    <p className={`meta mt-auto pt-4 text-[10px] ${hot ? "" : "text-muted"}`}>
                      JA · 2026
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* PROFILE STATEMENT */}
      <section className="border-b border-ink">
        <div className="mx-auto grid w-full max-w-[1400px] gap-6 px-5 py-16 sm:px-8 md:py-24 lg:grid-cols-[0.25fr_1fr] lg:gap-12 lg:px-12">
          <p className="meta text-ink">
              <ScrambleText onView text={`03 / ${en ? "PROFILE" : "PROFIL"}`} />
            </p>
          <p className="display-sm text-[clamp(1.9rem,4.2vw,3.6rem)] leading-[1.08]">
            {en ? (
              <>
                A seventh-semester Multimedia Digital student at{" "}
                <em className="text-accent">Politeknik Negeri Jakarta</em>, blending Lua scripting, UI/UX
                systems and interactive media. Focused on immersive <em className="text-accent">3D
                environments</em>, educational gameplay, wearable apps and production web platforms.
              </>
            ) : (
              <>
                Mahasiswa semester 7 Teknik Multimedia Digital di{" "}
                <em className="text-accent">Politeknik Negeri Jakarta</em> dengan pengalaman berbasis proyek
                di <em className="text-accent">media interaktif Roblox</em>, UI/UX, platform web, aplikasi
                jam Garmin, Android, pengujian dan dokumentasi.
              </>
            )}
          </p>
        </div>
      </section>

      {/* FEATURED PROJECTS */}
      <section className="border-b border-ink">
        <div className="mx-auto w-full max-w-[1400px] px-5 py-16 sm:px-8 md:py-24 lg:px-12">
          <div className="mb-10 grid gap-4 md:grid-cols-[1fr_auto] md:items-end">
            <div>
              <p className="meta text-ink">
              <ScrambleText onView text={`04 / ${en ? "WORK" : "KARYA"}`} />
            </p>
              <h2 className="display mt-4 text-[clamp(3rem,8vw,6.5rem)]">
                {en ? (
                  <>
                    Selected <em>work</em>
                  </>
                ) : (
                  <>
                    Karya <em>pilihan</em>
                  </>
                )}
              </h2>
              <p className="mt-4 max-w-[56ch] text-sm leading-relaxed text-muted sm:text-base">
                {t.work.subtitle}
              </p>
            </div>
            <p className="meta text-muted md:text-right">
              {en ? "SHOWING" : "MENAMPILKAN"} {String(featured.length).padStart(2, "0")} /{" "}
              {String(projectsData.length).padStart(2, "0")}
              <br />
              {en ? "EACH COVER PRINTS AS IT SCROLLS IN" : "SETIAP SAMPUL TERCETAK SAAT MUNCUL"}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
            {featured.map((project, index) => (
              <ProjectCard key={project.id} project={project} index={index} lang={lang} />
            ))}
          </div>

          <div className="mt-10">
            <Link href="/projects" className="btn btn-outline">
              {en ? `All ${projectsData.length} projects` : `Semua ${projectsData.length} proyek`}
            </Link>
          </div>
        </div>
      </section>

      {/* DIRECTORY */}
      <section className="border-b border-ink">
        <div className="mx-auto grid w-full max-w-[1400px] gap-10 px-5 py-16 sm:px-8 md:py-20 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16 lg:px-12">
          <div>
            <p className="meta text-ink">
              <ScrambleText onView text={`05 / ${en ? "INDEX" : "INDEKS"}`} />
            </p>
            <h2 className="display mt-4 text-[clamp(2.8rem,6vw,4.8rem)]">
              {en ? (
                <>
                  Table of <em>contents</em>
                </>
              ) : (
                <>
                  Daftar <em>isi</em>
                </>
              )}
            </h2>
            <p className="mt-4 max-w-[42ch] text-sm leading-relaxed text-muted sm:text-base">
              {en
                ? "Every page of the portfolio, from projects to direct contact."
                : "Semua halaman portofolio, dari karya sampai kontak langsung."}
            </p>
            <AsciiBezel
              label={en ? "FIG. 03 / BEZEL" : "FIG. 03 / BEZEL"}
              hint={en ? "DRAG TO TURN" : "GESER UNTUK MEMUTAR"}
              className="mt-10 max-w-[420px]"
            />
          </div>

          <nav aria-label={en ? "Site index" : "Indeks situs"}>
            <ol className="border-t border-ink">
              {indexItems.map((item, i) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="group flex items-center gap-4 border-b border-ink py-4 transition-colors hover:bg-ink hover:text-paper"
                  >
                    <span className="font-pixel w-8 shrink-0 pl-1 text-lg text-muted group-hover:text-paper/70">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <BitmapIcon name={item.icon} className="h-4 w-4 shrink-0 text-accent" />
                    <span className="display-sm shrink-0 text-2xl sm:text-3xl">{item.label}</span>
                    <span
                      aria-hidden="true"
                      className="meta min-w-4 flex-1 overflow-hidden whitespace-nowrap text-line [contain:inline-size] group-hover:text-paper/40"
                    >
                      {".".repeat(200)}
                    </span>
                    <span className="label shrink-0 pr-1 transition-transform group-hover:translate-x-1">→</span>
                  </Link>
                </li>
              ))}
            </ol>
          </nav>
        </div>
      </section>

      {/* CONTACT CTA */}
      <section className="dot-field-accent bg-accent text-accent-ink">
        <div className="mx-auto w-full max-w-[1400px] px-5 py-16 sm:px-8 md:py-24 lg:px-12">
          <AsciiRule pattern="/\" className="text-accent-ink/30" />
          <div className="mt-10 flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="meta">
              <ScrambleText onView text={`06 / ${en ? "CONTACT" : "KONTAK"}`} />
            </p>
              <h2 className="display mt-4 text-[clamp(3rem,9vw,7.5rem)]">
                {en ? (
                  <>
                    Let&apos;s make
                    <br />
                    something <em>together.</em>
                  </>
                ) : (
                  <>
                    Mari bikin
                    <br />
                    sesuatu <em>bersama.</em>
                  </>
                )}
              </h2>
              <p className="mt-5 max-w-[46ch] text-sm leading-relaxed sm:text-base">{t.contact.subtitle}</p>
            </div>
            <Link
              href="/contact"
              className="press-black btn w-fit border-accent-ink bg-accent-ink text-accent hover:bg-transparent hover:text-accent-ink"
            >
              {en ? "Contact me" : "Hubungi saya"}
            </Link>
          </div>
        </div>
      </section>
    </PageFrame>
  );
}
