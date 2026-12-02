"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Download } from "lucide-react";
import { content } from "@/lib/i18n";
import { projectsData } from "@/lib/projects-data";
import { useAppContext } from "@/components/Providers";
import { PageFrame } from "@/components/PageFrame";
import { ProjectCard } from "@/components/ProjectCard";

const CV_URL =
  "https://drive.google.com/file/d/1sBHN8_QaZRGmizCfE9HebSMYU1p-yPzo/view?usp=drive_link";

export function HomeView() {
  const { lang } = useAppContext();
  const t = content[lang];
  const en = lang === "en";

  const specs = [
    { label: en ? "DISCIPLINE" : "DISIPLIN", value: t.hero.role2 },
    { label: en ? "BASED IN" : "DOMISILI", value: "Bogor · Depok · Jakarta" },
    { label: en ? "INSTITUTION" : "INSTITUSI", value: "Politeknik Negeri Jakarta" },
    {
      label: en ? "INDUSTRY PLACEMENT" : "PENEMPATAN INDUSTRI",
      value: "Samsara Group / INFIA Pariwara",
    },
  ];

  const indexItems = [
    { num: "01", label: en ? "RECENT PROJECTS" : "KARYA TERPILIH", href: "/projects" },
    { num: "02", label: en ? "ABOUT ME" : "TENTANG SAYA", href: "/about" },
    {
      num: "03",
      label: en ? "INTERNSHIP EXPERIENCE" : "PENGALAMAN MAGANG",
      href: "/about#experience",
    },
    { num: "04", label: en ? "TECHNICAL SKILLS" : "KEAHLIAN TEKNIS", href: "/skills" },
    {
      num: "05",
      label: en ? "EDUCATION & CERTIFICATION" : "PENDIDIKAN & SERTIFIKASI",
      href: "/education",
    },
    { num: "06", label: en ? "CONTACT" : "KONTAK", href: "/contact" },
  ];

  const featured = projectsData.slice(0, 6);
  const teaser = en
    ? "I build digital multimedia projects that combine visual design, technical implementation, documentation, and user experience. Currently on a three-month industry placement at Samsara Group / INFIA Pariwara."
    : "Saya mengerjakan proyek multimedia digital yang menggabungkan desain visual, implementasi teknis, dokumentasi, dan pengalaman pengguna. Saat ini sedang menjalani magang industri tiga bulan di Samsara Group / INFIA Pariwara.";

  return (
    <PageFrame>
      {/* HERO */}
      <section
        id="home"
        className="mx-auto w-full max-w-[1400px] scroll-mt-28 border-b border-line px-5 pt-10 pb-14 sm:px-8 md:pt-14 md:pb-20 lg:px-12"
      >
        <div className="mb-10 flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-line pb-4">
          <span className="meta text-muted">{t.hero.intro}</span>
          <span className="meta hidden text-muted sm:inline">PORTFOLIO 2026</span>
          <span className="meta ml-auto inline-flex items-center gap-2 text-ink">
            <span className="h-1.5 w-1.5 shrink-0 bg-accent" aria-hidden="true" />
            {t.hero.badge}
          </span>
        </div>

        <div className="grid items-start gap-12 lg:grid-cols-[1.15fr_0.85fr] lg:gap-16">
          <div>
            <p className="label text-muted">{t.hero.role2}</p>
            <h1 className="display mt-4 text-[clamp(3.4rem,10vw,8.5rem)]">
              JAN
              <br />
              ALBIREO
            </h1>

            <p className="mt-8 max-w-[54ch] text-[15px] leading-relaxed text-muted sm:text-base">
              {t.hero.description}
            </p>

            <dl className="mt-10 grid border-t border-line sm:grid-cols-2">
              {specs.map((spec, i) => (
                <div
                  key={spec.label}
                  className={`border-b border-line py-4 ${
                    i % 2 === 0 ? "sm:border-r sm:pr-6" : "sm:pl-6"
                  }`}
                >
                  <dt className="meta text-muted">{spec.label}</dt>
                  <dd className="display-sm mt-1.5 text-[15px] leading-snug sm:text-base">
                    {spec.value}
                  </dd>
                </div>
              ))}
            </dl>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/projects" className="btn btn-solid">
                {t.hero.primaryCta}
              </Link>
              <a href={CV_URL} target="_blank" rel="noreferrer" className="btn btn-outline">
                {t.hero.secondaryCta}
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>

            <p className="meta mt-8 leading-relaxed text-muted">{t.hero.pills.join(" / ")}</p>
          </div>

          <div className="mx-auto w-full max-w-[420px] lg:mx-0">
            <div className="relative aspect-[4/5] overflow-hidden border border-line bg-surface">
              <Image
                src="/fotodiri2.png"
                alt="Jan Albireo"
                fill
                priority
                sizes="(min-width: 1024px) 420px, 90vw"
                className="object-cover object-[center_20%]"
                referrerPolicy="no-referrer"
              />
            </div>
            <div className="mt-3 flex flex-col gap-1">
              <span className="meta text-muted">PRESENTED BY: JAN ALBIREO</span>
              <span className="meta text-muted">{t.hero.portfolioYear}</span>
            </div>
          </div>
        </div>
      </section>

      {/* PROFILE STATEMENT */}
      <section className="border-b border-line bg-surface">
        <div className="mx-auto grid w-full max-w-[1400px] gap-6 px-5 py-16 sm:px-8 md:py-24 lg:grid-cols-[0.3fr_1fr] lg:gap-12 lg:px-12">
          <p className="meta text-muted">02 / {en ? "PROFILE" : "PROFIL"}</p>
          <p className="font-display max-w-[26ch] text-2xl font-semibold leading-[1.2] tracking-[-0.01em] sm:text-3xl lg:max-w-none lg:text-[2.5rem]">
            {en ? (
              <>
                A seventh-semester Multimedia Digital student at{" "}
                <span className="bg-accent px-1 text-accent-ink">Politeknik Negeri Jakarta</span>,
                blending Lua scripting, UI/UX systems, and interactive media. Focused on immersive{" "}
                <span className="bg-accent px-1 text-accent-ink">3D environments</span>, educational
                gameplay, and production web platforms.
              </>
            ) : (
              <>
                Mahasiswa semester 7 Teknik Multimedia Digital di{" "}
                <span className="bg-accent px-1 text-accent-ink">Politeknik Negeri Jakarta</span>{" "}
                dengan pengalaman berbasis proyek di{" "}
                <span className="bg-accent px-1 text-accent-ink">Roblox interactive media</span>,
                UI/UX, web platform, aplikasi Android, pengujian, dan dokumentasi riset akademik.
              </>
            )}
          </p>
        </div>
      </section>

      {/* INDEX */}
      <section className="mx-auto w-full max-w-[1400px] border-b border-line px-5 py-16 sm:px-8 md:py-20 lg:px-12">
        <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
          <div>
            <p className="meta text-muted">03 / {en ? "INDEX" : "INDEKS"}</p>
            <h2 className="display mt-3 text-4xl sm:text-5xl">{en ? "DIRECTORY" : "DAFTAR"}</h2>
            <p className="mt-4 max-w-[42ch] text-sm leading-relaxed text-muted sm:text-base">
              {en
                ? "A structured directory of selected projects, background, technical skills, education, and direct contact channels."
                : "Daftar navigasi terstruktur untuk karya terpilih, latar belakang, keahlian teknis, rekam jejak akademik, dan kanal kontak langsung."}
            </p>
          </div>

          <nav aria-label={en ? "Site index" : "Indeks situs"}>
            <ul className="border-t border-line">
              {indexItems.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="group flex items-center gap-4 border-b border-line py-4 transition-colors hover:bg-surface"
                  >
                    <span className="meta w-8 shrink-0 text-muted">{item.num}</span>
                    <span className="label flex-1 text-ink">{item.label}</span>
                    <ArrowRight
                      className="h-4 w-4 shrink-0 text-muted transition-colors group-hover:text-ink"
                      aria-hidden="true"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </section>

      {/* FEATURED PROJECTS */}
      <section className="mx-auto w-full max-w-[1400px] border-b border-line px-5 py-16 sm:px-8 md:py-24 lg:px-12">
        <div className="mb-10 border-b border-line pb-5">
          <div className="flex items-baseline justify-between gap-4">
            <p className="meta text-muted">{t.work.section}</p>
            <span className="meta text-muted">
              {String(projectsData.length).padStart(2, "0")} {en ? "PROJECTS" : "PROYEK"}
            </span>
          </div>
          <h2 className="display mt-3 text-4xl sm:text-5xl md:text-6xl">
            {en ? "SELECTED WORK" : "KARYA PILIHAN"}
          </h2>
          <p className="mt-3 max-w-[56ch] text-sm leading-relaxed text-muted sm:text-base">
            {t.work.subtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-x-6 gap-y-12 md:grid-cols-2 xl:grid-cols-3">
          {featured.map((project, index) => (
            <ProjectCard key={project.id} project={project} index={index} lang={lang} />
          ))}
        </div>

        <div className="mt-10">
          <Link href="/projects" className="btn btn-outline">
            {en
              ? `VIEW ALL ${projectsData.length} PROJECTS`
              : `LIHAT SEMUA ${projectsData.length} PROYEK`}
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </section>

      {/* ABOUT TEASER */}
      <section className="border-b border-line bg-surface">
        <div className="mx-auto grid w-full max-w-[1400px] items-center gap-10 px-5 py-16 sm:px-8 md:py-20 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16 lg:px-12">
          <div className="relative aspect-[4/5] w-full max-w-[360px] overflow-hidden border border-line bg-paper">
            <Image
              src="/fotodiri2.png"
              alt="Jan Albireo"
              fill
              sizes="(min-width: 1024px) 360px, 90vw"
              className="object-cover object-[center_20%]"
              referrerPolicy="no-referrer"
            />
          </div>
          <div>
            <p className="meta text-muted">ABOUT</p>
            <h2 className="display mt-3 text-3xl sm:text-4xl">HELLO, I&apos;M JAN ALBIREO</h2>
            <p className="mt-4 max-w-[58ch] text-sm leading-relaxed text-muted sm:text-base">
              {teaser}
            </p>
            <Link href="/about" className="btn btn-outline mt-6">
              {en ? "MORE ABOUT ME" : "SELENGKAPNYA"}
            </Link>
          </div>
        </div>
      </section>

      {/* CONTACT CTA */}
      <section className="mx-auto w-full max-w-[1400px] px-5 py-16 sm:px-8 md:py-20 lg:px-12">
        <div className="flex flex-col gap-6 border border-line bg-surface p-6 sm:p-10 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="meta text-muted">CONTACT</p>
            <h2 className="display mt-3 text-4xl sm:text-5xl">{t.contact.title}</h2>
            <p className="mt-3 max-w-[46ch] text-sm leading-relaxed text-muted sm:text-base">
              {t.contact.subtitle}
            </p>
          </div>
          <Link href="/contact" className="btn btn-solid w-fit">
            {en ? "CONTACT ME" : "HUBUNGI SAYA"}
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </PageFrame>
  );
}
