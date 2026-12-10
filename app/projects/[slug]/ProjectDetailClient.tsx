"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, RefreshCcw, X, ZoomIn, ZoomOut } from "lucide-react";
import { TransformComponent, TransformWrapper } from "react-zoom-pan-pinch";
import { PageFrame } from "@/components/PageFrame";
import { ProjectCard } from "@/components/ProjectCard";
import { useAppContext } from "@/components/Providers";
import { AsciiRule } from "@/components/ascii/AsciiRule";
import { BitmapIcon } from "@/components/ascii/BitmapIcon";
import { projectVisual } from "@/lib/project-visuals";
import { projectsData } from "@/lib/projects-data";

type Project = (typeof projectsData)[number];

const DICT = {
  en: {
    back: "All work",
    role: "Role",
    period: "Period",
    category: "Category",
    status: "Status",
    tools: "Tools & tech",
    related: "More work",
    overview: "Overview",
    context: "Context",
    contribution: "Contribution",
    keyFeatures: "Key features",
    process: "Process",
    gallery: "Plates",
    outcome: "Outcome",
    learning: "Learning",
    specs: "Spec sheet",
    play: "Play on Roblox",
    visit: "Visit live site",
    openPlate: "Open plate",
    plate: "Plate",
  },
  id: {
    back: "Semua karya",
    role: "Peran",
    period: "Periode",
    category: "Kategori",
    status: "Status",
    tools: "Alat & teknologi",
    related: "Karya lainnya",
    overview: "Ringkasan",
    context: "Konteks",
    contribution: "Kontribusi",
    keyFeatures: "Fitur utama",
    process: "Proses",
    gallery: "Pelat",
    outcome: "Hasil",
    learning: "Pembelajaran",
    specs: "Lembar spesifikasi",
    play: "Main di Roblox",
    visit: "Kunjungi situs",
    openPlate: "Buka pelat",
    plate: "Pelat",
  },
} as const;

const pad = (n: number) => String(n).padStart(2, "0");

export function ProjectDetailClient({
  project,
  relatedProjects,
}: {
  project: Project;
  relatedProjects: Project[];
}) {
  const { lang } = useAppContext();
  const [current, setCurrent] = useState(0);
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const [lightbox, setLightbox] = useState<number | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);

  const c = project.content[lang];
  const t = DICT[lang];
  const visual = projectVisual(project.slug);
  const gallery: readonly string[] =
    project.gallery && project.gallery.length > 0 ? project.gallery : [project.image];
  const fileNo = pad(projectsData.findIndex((p) => p.id === project.id) + 1);

  const step = (delta: number) => setCurrent((prev) => (prev + delta + gallery.length) % gallery.length);

  const closeLightbox = useCallback(() => {
    setLightbox(null);
    openerRef.current?.focus();
  }, []);

  const openLightbox = (index: number, opener: HTMLElement) => {
    openerRef.current = opener;
    setLightbox(index);
  };

  // Lightbox: lock page scroll, focus the close control, keyboard navigation.
  useEffect(() => {
    if (lightbox === null) return;
    const len = gallery.length;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeLightbox();
      else if (event.key === "ArrowRight") setLightbox((i) => (i === null ? i : (i + 1) % len));
      else if (event.key === "ArrowLeft") setLightbox((i) => (i === null ? i : (i - 1 + len) % len));
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [lightbox, gallery.length, closeLightbox]);

  const sections: { title: string; body?: string | readonly string[] }[] = [
    { title: t.overview, body: c.overview },
    { title: t.context, body: "context" in c ? c.context : undefined },
    { title: t.contribution, body: "contribution" in c ? c.contribution : undefined },
    { title: t.keyFeatures, body: "keyFeatures" in c ? c.keyFeatures : undefined },
    { title: t.process, body: "process" in c ? c.process : undefined },
  ];
  const closing: { title: string; body?: string | readonly string[] }[] = [
    { title: t.outcome, body: "outcome" in c ? c.outcome : undefined },
    { title: t.learning, body: "learning" in c ? c.learning : undefined },
  ];

  let sectionNo = 0;
  const renderSection = ({ title, body }: { title: string; body?: string | readonly string[] }) => {
    if (!body || (Array.isArray(body) && body.length === 0)) return null;
    sectionNo += 1;
    return (
      <section key={title} className="grid gap-3 border-t border-ink py-8 md:grid-cols-[180px_minmax(0,1fr)] md:gap-8">
        <h2 className="meta text-ink">
          <span className="text-accent">§{pad(sectionNo)}</span> {title}
        </h2>
        {Array.isArray(body) ? (
          <ul className="space-y-2.5 text-[15px] leading-relaxed text-muted sm:text-base">
            {body.map((item, i) => (
              <li key={i} className="grid grid-cols-[1.25rem_1fr]">
                <span className="meta pt-1 text-accent" aria-hidden="true">
                  +
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="max-w-[68ch] whitespace-pre-line text-[15px] leading-relaxed text-muted sm:text-base">
            {body as string}
          </p>
        )}
      </section>
    );
  };

  const imageFocus = { objectPosition: `${visual.focusX * 100}% ${visual.focusY * 100}%` };
  const link = "link" in project ? project.link : undefined;

  return (
    <PageFrame>
      {/* Slug line */}
      <div className="border-b border-ink">
        <div className="mx-auto flex w-full max-w-[1400px] items-center justify-between gap-4 px-5 sm:px-8 lg:px-12">
          <Link href="/projects" className="label inline-flex min-h-11 items-center gap-2 text-ink hover:text-accent">
            <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
            {t.back}
          </Link>
          <span className="meta hidden text-muted sm:inline">
            FILE NO. {fileNo} / {project.slug.toUpperCase()}
          </span>
        </div>
      </div>

      {/* Title */}
      <header className="dot-field border-b border-ink">
        <div className="mx-auto w-full max-w-[1400px] px-5 pt-10 pb-10 sm:px-8 md:pt-14 lg:px-12">
          <p className="meta flex flex-wrap items-center gap-x-3 gap-y-1 text-ink">
            <BitmapIcon name={visual.icon} className="h-3.5 w-3.5 text-accent" />
            <span>{visual.medium}</span>
            <span className="text-muted">/</span>
            <span>{c.category}</span>
            <span className="text-muted">/</span>
            <span>{c.period}</span>
          </p>
          <h1 className="display mt-6 max-w-[14ch] text-[clamp(3.2rem,9vw,8rem)]">{c.title}</h1>
          <p className="mt-5 max-w-[56ch] text-lg leading-snug text-muted sm:text-xl">{c.subtitle}</p>
        </div>
      </header>

      {/* Carousel */}
      <section
        aria-roledescription="carousel"
        aria-label={`${c.title}, ${t.gallery}`}
        className="mx-auto w-full max-w-[1400px] px-5 py-10 sm:px-8 lg:px-12"
      >
        <div className="border border-ink bg-surface">
          <div className="flex items-center justify-between gap-3 border-b border-ink px-3 py-2">
            <span className="meta text-ink" aria-live="polite">
              {t.plate.toUpperCase()} {pad(current + 1)} / {pad(gallery.length)}
            </span>
            {gallery.length > 1 && (
              <div className="flex">
                <button
                  onClick={() => step(-1)}
                  aria-label="Previous image"
                  className="flex h-11 w-11 items-center justify-center border border-ink text-ink transition-colors hover:bg-ink hover:text-paper"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  onClick={() => step(1)}
                  aria-label="Next image"
                  className="-ml-px flex h-11 w-11 items-center justify-center border border-ink text-ink transition-colors hover:bg-ink hover:text-paper"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>

          <div
            className="relative aspect-video w-full overflow-hidden sm:aspect-[21/9]"
            onTouchStart={(e) => setTouchStart(e.targetTouches[0].clientX)}
            onTouchEnd={(e) => {
              if (touchStart === null) return;
              const distance = touchStart - e.changedTouches[0].clientX;
              if (distance > 50) step(1);
              else if (distance < -50) step(-1);
              setTouchStart(null);
            }}
          >
            <div
              className="flex h-full w-full transition-transform duration-500 ease-out"
              style={{ transform: `translateX(-${current * 100}%)` }}
            >
              {gallery.map((img, idx) => (
                <button
                  key={img}
                  type="button"
                  onClick={(e) => openLightbox(idx, e.currentTarget)}
                  aria-label={`${t.openPlate} ${idx + 1}`}
                  tabIndex={idx === current ? 0 : -1}
                  className="relative h-full w-full shrink-0 cursor-zoom-in"
                >
                  <Image
                    src={img}
                    alt={`${c.title}, ${t.plate.toLowerCase()} ${idx + 1}`}
                    fill
                    sizes="(min-width: 1400px) 1300px, 100vw"
                    priority={idx === 0}
                    className="object-cover"
                    style={idx === 0 ? imageFocus : undefined}
                  />
                </button>
              ))}
            </div>
          </div>

          {gallery.length > 1 && (
            <div className="flex gap-px overflow-x-auto border-t border-ink bg-ink">
              {gallery.map((img, idx) => (
                <button
                  key={img}
                  type="button"
                  onClick={() => setCurrent(idx)}
                  aria-label={`${t.plate} ${idx + 1}`}
                  aria-current={idx === current ? "true" : undefined}
                  className={`relative h-16 w-24 shrink-0 bg-surface transition-opacity sm:h-20 sm:w-32 ${
                    idx === current ? "opacity-100" : "opacity-45 hover:opacity-80"
                  }`}
                >
                  <Image src={img} alt="" fill sizes="128px" className="object-cover" />
                  {idx === current && (
                    <span className="absolute inset-x-0 bottom-0 h-1 bg-accent" aria-hidden="true" />
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Body */}
      <div className="mx-auto grid w-full max-w-[1400px] gap-10 px-5 pb-20 sm:px-8 lg:grid-cols-[320px_minmax(0,1fr)] lg:gap-14 lg:px-12">
        <aside>
          <div className="border border-ink bg-surface lg:sticky lg:top-28">
            <p className="meta border-b border-ink px-4 py-2 text-ink">{t.specs}</p>
            <dl className="px-4">
              {[
                { k: t.role, v: c.role },
                { k: t.category, v: c.category },
                { k: t.period, v: c.period },
                { k: t.status, v: c.status },
              ].map((row) => (
                <div key={row.k} className="border-b border-dashed border-line py-3 last:border-b-0">
                  <dt className="meta text-muted">{row.k}</dt>
                  <dd className="mt-1 text-sm leading-snug text-ink">{row.v}</dd>
                </div>
              ))}
            </dl>
            <div className="border-t border-ink px-4 py-4">
              <p className="meta mb-2 text-muted">{t.tools}</p>
              <ul className="flex flex-wrap gap-1.5">
                {project.tags[lang].map((tag) => (
                  <li key={tag} className="chip">
                    {tag}
                  </li>
                ))}
              </ul>
            </div>
            {link && (
              <div className="border-t border-ink p-4">
                <a href={link} target="_blank" rel="noreferrer" className="btn btn-solid w-full">
                  {link.includes("roblox.com") ? t.play : t.visit} ↗
                </a>
              </div>
            )}
          </div>
        </aside>

        <article>
          {sections.map(renderSection)}

          {project.gallery && project.gallery.length > 1 && (
            <section className="grid gap-3 border-t border-ink py-8 md:grid-cols-[180px_minmax(0,1fr)] md:gap-8">
              <h2 className="meta text-ink">
                <span className="text-accent">§{pad(++sectionNo)}</span> {t.gallery}
              </h2>
              <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {project.gallery.map((img, i) => (
                  <li key={img}>
                    <button
                      type="button"
                      onClick={(e) => openLightbox(i, e.currentTarget)}
                      aria-label={`${t.openPlate} ${i + 1}`}
                      className="group relative block aspect-video w-full cursor-zoom-in overflow-hidden border border-ink bg-surface"
                    >
                      <Image
                        src={img}
                        alt=""
                        fill
                        sizes="(min-width: 1024px) 35vw, 92vw"
                        className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                      <span className="meta absolute top-0 left-0 bg-ink px-2 py-1 text-paper">
                        {pad(i + 1)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {closing.map(renderSection)}
          <AsciiRule className="text-line" />
        </article>
      </div>

      {relatedProjects.length > 0 && (
        <section className="dot-field border-t border-ink">
          <div className="mx-auto w-full max-w-[1400px] px-5 py-16 sm:px-8 md:py-20 lg:px-12">
            <div className="mb-8 flex items-end justify-between gap-4">
              <h2 className="display text-[clamp(2.6rem,6vw,4.5rem)]">{t.related}</h2>
              <Link href="/projects" className="label inline-flex min-h-11 items-center text-ink underline-offset-4 hover:underline">
                {t.back}
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {relatedProjects.map((rp) => (
                <ProjectCard
                  key={rp.id}
                  project={rp}
                  index={projectsData.findIndex((p) => p.id === rp.id)}
                  lang={lang}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {lightbox !== null && (
        <div
          className="fixed inset-0 z-[100] bg-black/95"
          role="dialog"
          aria-modal="true"
          aria-label={`${c.title}, ${t.plate.toLowerCase()} ${lightbox + 1}`}
        >
          <div className="absolute top-0 left-0 z-[110] flex w-full items-center justify-between p-4">
            <p className="meta text-white/80">
              {t.plate.toUpperCase()} {pad(lightbox + 1)} / {pad(gallery.length)}
            </p>
            <button
              ref={closeRef}
              onClick={closeLightbox}
              className="flex h-11 w-11 items-center justify-center border border-white/30 text-white transition-colors hover:border-white"
              aria-label="Close image viewer"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <TransformWrapper key={lightbox} initialScale={1} minScale={1} maxScale={4} centerOnInit centerZoomedOut>
            {({ zoomIn, zoomOut, resetTransform }) => (
              <>
                <div className="absolute bottom-6 left-1/2 z-[110] flex -translate-x-1/2 items-center border border-white/30 bg-black/70">
                  <button onClick={() => zoomOut()} className="flex h-11 w-11 items-center justify-center text-white/80 hover:text-white" aria-label="Zoom out">
                    <ZoomOut className="h-5 w-5" aria-hidden="true" />
                  </button>
                  <button onClick={() => resetTransform()} className="flex h-11 w-11 items-center justify-center text-white/80 hover:text-white" aria-label="Reset zoom">
                    <RefreshCcw className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button onClick={() => zoomIn()} className="flex h-11 w-11 items-center justify-center text-white/80 hover:text-white" aria-label="Zoom in">
                    <ZoomIn className="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>
                <TransformComponent
                  wrapperStyle={{ width: "100%", height: "100%" }}
                  contentStyle={{ width: "100%", height: "100%" }}
                >
                  <div className="relative h-screen w-screen">
                    <Image
                      src={gallery[lightbox]}
                      alt={`${c.title}, ${t.plate.toLowerCase()} ${lightbox + 1}`}
                      fill
                      sizes="100vw"
                      className="object-contain"
                    />
                  </div>
                </TransformComponent>
              </>
            )}
          </TransformWrapper>

          {gallery.length > 1 && (
            <>
              <button
                onClick={() => setLightbox((i) => (i === null ? i : (i - 1 + gallery.length) % gallery.length))}
                className="absolute top-1/2 left-4 z-[110] flex h-12 w-12 -translate-y-1/2 items-center justify-center border border-white/30 text-white transition-colors hover:border-white"
                aria-label="Previous image"
              >
                <ChevronLeft className="h-6 w-6" aria-hidden="true" />
              </button>
              <button
                onClick={() => setLightbox((i) => (i === null ? i : (i + 1) % gallery.length))}
                className="absolute top-1/2 right-4 z-[110] flex h-12 w-12 -translate-y-1/2 items-center justify-center border border-white/30 text-white transition-colors hover:border-white"
                aria-label="Next image"
              >
                <ChevronRight className="h-6 w-6" aria-hidden="true" />
              </button>
            </>
          )}
        </div>
      )}
    </PageFrame>
  );
}
