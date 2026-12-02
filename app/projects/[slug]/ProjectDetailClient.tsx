"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut, RefreshCcw, Maximize, ArrowUpRight } from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { useAppContext } from "@/components/Providers";
import { projectsData } from "@/lib/projects-data";
import { useEffect, useState } from "react";
import { TransformWrapper, TransformComponent } from "react-zoom-pan-pinch";

type Project = typeof projectsData[0];

export function ProjectDetailClient({ project, relatedProjects }: { project: Project; relatedProjects: Project[] }) {
  const { lang } = useAppContext();
  const [mounted, setMounted] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const [touchEnd, setTouchEnd] = useState<number | null>(null);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!lightboxOpen) return;
    const galleryLen =
      project.gallery && project.gallery.length > 0 ? project.gallery.length : 1;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setLightboxOpen(false);
        document.body.style.overflow = "";
      } else if (event.key === "ArrowRight") {
        setLightboxIndex((prev) => (prev + 1) % galleryLen);
      } else if (event.key === "ArrowLeft") {
        setLightboxIndex((prev) => (prev - 1 + galleryLen) % galleryLen);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxOpen, project.gallery]);

  if (!mounted) {
    return <div className="min-h-screen bg-paper" />;
  }

  const c = project.content[lang];
  const tags = project.tags[lang];
  const gallery = project.gallery && project.gallery.length > 0 ? project.gallery : [project.image];

  const nextImage = () => {
    setCurrentImageIndex((prev) => (prev + 1) % gallery.length);
  };

  const prevImage = () => {
    setCurrentImageIndex((prev) => (prev - 1 + gallery.length) % gallery.length);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchEnd(null);
    setTouchStart(e.targetTouches[0].clientX);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    setTouchEnd(e.targetTouches[0].clientX);
  };

  const handleTouchEnd = () => {
    if (!touchStart || !touchEnd) return;
    const distance = touchStart - touchEnd;
    const isLeftSwipe = distance > 50;
    const isRightSwipe = distance < -50;

    if (isLeftSwipe) {
      nextImage();
    } else if (isRightSwipe) {
      prevImage();
    }
  };

  const openLightbox = (index: number) => {
    setLightboxIndex(index);
    setLightboxOpen(true);
    // eslint-disable-next-line react-hooks/immutability
    document.body.style.overflow = "hidden";
  };

  const closeLightbox = () => {
    setLightboxOpen(false);
    document.body.style.overflow = "";
  };

  const nextLightboxImage = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setLightboxIndex((prev) => (prev + 1) % gallery.length);
  };

  const prevLightboxImage = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setLightboxIndex((prev) => (prev - 1 + gallery.length) % gallery.length);
  };

  const dict = {
    en: {
      back: "Back to complete work",
      role: "Role",
      period: "Period",
      category: "Category",
      status: "Status",
      related: "Related Projects",
      overview: "Overview",
      context: "Context",
      contribution: "Contribution",
      keyFeatures: "Key Features",
      process: "Process",
      tools: "Tools & Tech",
      outcome: "Outcome",
      learning: "Learning",
      viewCase: "View case study →"
    },
    id: {
      back: "Kembali ke semua karya",
      role: "Peran",
      period: "Periode",
      category: "Kategori",
      status: "Status",
      related: "Proyek Terkait",
      overview: "Ringkasan",
      context: "Konteks",
      contribution: "Kontribusi",
      keyFeatures: "Fitur Utama",
      process: "Proses",
      tools: "Alat & Teknologi",
      outcome: "Hasil",
      learning: "Pembelajaran",
      viewCase: "Lihat detail proyek →"
    }
  };

  const t = dict[lang];

  const renderSection = (title: string, content?: string | string[]) => {
    if (!content) return null;
    return (
      <div className="mb-10">
        <h3 className="display-sm text-base sm:text-lg text-ink uppercase pb-2 border-b border-line mb-4 flex items-center justify-between">
          <span>{title}</span>
          <span className="w-2 h-2 rounded-full bg-accent" />
        </h3>
        {Array.isArray(content) ? (
          <ul className="space-y-2.5 text-sm sm:text-base text-muted leading-relaxed">
            {content.map((item, i) => (
              <li key={i} className="flex items-start gap-2.5">
                <span className="w-1.5 h-1.5 bg-accent mt-2 shrink-0 rounded-full" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        ) : (
          <div className="text-sm sm:text-base text-muted leading-relaxed whitespace-pre-wrap">
            {content}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen w-full bg-paper font-sans text-ink selection:bg-accent selection:text-accent-ink">
      <Header />

      <main className="pb-20">
        {/* Top Breadcrumb & Presentation Bar */}
        <div className="mx-auto w-full max-w-[1400px] px-5 sm:px-8 lg:px-12 py-6 border-b border-line flex items-center justify-between">
          <Link
            href="/projects"
            className="meta inline-flex items-center gap-2 text-ink font-bold hover:underline group"
          >
            <ArrowLeft className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-1" />
            {t.back}
          </Link>
          <span className="meta text-muted hidden sm:inline">
            ARCHIVE // {project.slug.toUpperCase()}
          </span>
        </div>

        {/* Hero Title */}
        <div className="mx-auto w-full max-w-[1400px] px-5 sm:px-8 lg:px-12 pt-10 pb-8 border-b border-line">
          <div className="max-w-4xl space-y-3">
            <span className="meta text-ink font-bold block">
              {c.category} · {c.period}
            </span>
            <h1 className="display text-4xl sm:text-5xl md:text-6xl text-ink leading-[0.88]">
              {c.title}
            </h1>
            <p className="text-lg sm:text-xl text-muted font-normal pt-1">
              {c.subtitle}
            </p>
          </div>
        </div>

        {/* Hero Image Carousel - Full Vivid Color */}
        <div className="mx-auto w-full max-w-[1400px] px-5 sm:px-8 lg:px-12 py-10 border-b border-line">
          <div
            className="w-full aspect-video sm:aspect-[21/9] bg-surface border border-line overflow-hidden relative group"
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
          >
            <div
              className="flex w-full h-full transition-transform duration-500 ease-out"
              style={{ transform: `translateX(-${currentImageIndex * 100}%)` }}
            >
              {gallery.map((img, idx) => (
                <div
                  key={idx}
                  className="w-full h-full shrink-0 relative cursor-pointer"
                  onClick={() => openLightbox(idx)}
                >
                  <Image
                    src={img}
                    alt={`${c.title} - Plate ${idx + 1}`}
                    fill
                    className={`object-cover ${
                      ["trackstudio-tracklabid", "university-website-redesign-android-app", "runcard-studio"].includes(project.slug) && idx === 0
                        ? "object-left"
                        : "object-center"
                    }`}
                    referrerPolicy="no-referrer"
                    priority={idx === 0}
                  />
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/15 transition-colors flex items-center justify-center">
                    <Maximize className="w-8 h-8 text-white opacity-0 group-hover:opacity-100 scale-50 group-hover:scale-100 transition-all duration-300" />
                  </div>
                </div>
              ))}
            </div>

            {/* Navigation Arrows */}
            {gallery.length > 1 && (
              <>
                <button
                  onClick={prevImage}
                  className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center border border-line bg-surface/90 text-ink hover:bg-ink hover:text-paper transition-colors opacity-0 group-hover:opacity-100 rounded-none"
                  aria-label="Previous image"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  onClick={nextImage}
                  className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center border border-line bg-surface/90 text-ink hover:bg-ink hover:text-paper transition-colors opacity-0 group-hover:opacity-100 rounded-none"
                  aria-label="Next image"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>

                {/* Counter Tag */}
                <div className="absolute bottom-4 left-4 meta border border-line bg-surface/95 px-3 py-1.5 text-ink font-bold rounded-none">
                  PLATE {currentImageIndex + 1} / {gallery.length}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Content Layout (Metadata Left, Details Right) */}
        <div className="mx-auto w-full max-w-[1400px] px-5 sm:px-8 lg:px-12 py-12 grid lg:grid-cols-[1fr_2.4fr] gap-12 lg:gap-16">
          {/* Metadata Sidebar */}
          <div>
            <div className="sticky top-28 space-y-6 border border-line p-6 bg-surface">
              <span className="meta text-ink font-bold block border-b border-line pb-2">
                PROJECT METRICS
              </span>

              <div>
                <p className="meta text-muted mb-1">{t.role}</p>
                <p className="display-sm text-base text-ink">{c.role}</p>
              </div>

              <div>
                <p className="meta text-muted mb-1">{t.category}</p>
                <p className="display-sm text-base text-ink">{c.category}</p>
              </div>

              <div>
                <p className="meta text-muted mb-1">{t.period}</p>
                <p className="display-sm text-base text-ink">{c.period}</p>
              </div>

              <div>
                <p className="meta text-muted mb-1">{t.status}</p>
                <span className="meta border border-line bg-surface px-2.5 py-0.5 text-ink font-bold inline-block mt-1 rounded-none">
                  {c.status}
                </span>
              </div>

              {"link" in project && project.link && (
                <div className="pt-2 border-t border-line">
                  <p className="meta text-ink font-bold mb-2">EXPERIENCE LINK</p>
                  <a
                    href={project.link}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-solid w-full text-center"
                  >
                    <span>
                      {project.link.includes("roblox.com")
                        ? "PLAY EXPERIENCE"
                        : "VISIT PROJECT"}
                    </span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}

              <div className="pt-2 border-t border-line">
                <p className="meta text-muted mb-2">{t.tools}</p>
                <div className="flex flex-wrap gap-1.5">
                  {tags.map((tag, i) => (
                    <span
                      key={i}
                      className="meta px-2.5 py-1 border border-line bg-surface text-muted text-[10px] rounded-none font-semibold"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Main Content Area */}
          <div>
            <h2 className="sr-only">{lang === "en" ? "Project details" : "Detail proyek"}</h2>
            {renderSection(t.overview, c.overview)}
            {renderSection(t.context, c.context)}
            {renderSection(t.contribution, c.contribution)}
            {renderSection(t.keyFeatures, c.keyFeatures)}
            {renderSection(t.process, c.process)}

            {/* Gallery Grid - Full Color */}
            {project.gallery && project.gallery.length > 0 && (
              <div className="mb-12">
                <h3 className="display-sm text-base sm:text-lg text-ink uppercase pb-2 border-b border-line mb-4 flex items-center justify-between">
                  <span>GALLERY PLATES</span>
                  <span className="w-2 h-2 rounded-full bg-accent" />
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {project.gallery.map((img, i) => (
                    <div
                      key={i}
                      className="relative aspect-video border border-line bg-surface overflow-hidden cursor-pointer group hover:border-ink transition-colors"
                      onClick={() => openLightbox(i)}
                    >
                      <Image
                        src={img}
                        alt="Project plate"
                        fill
                        className={`object-cover group-hover:scale-105 transition-transform duration-500 ${
                          ["trackstudio-tracklabid", "university-website-redesign-android-app", "runcard-studio"].includes(project.slug) && i === 0
                            ? "object-left"
                            : "object-center"
                        }`}
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/15 transition-colors flex items-center justify-center">
                        <Maximize className="w-6 h-6 text-white opacity-0 group-hover:opacity-100 scale-50 group-hover:scale-100 transition-all duration-300" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {renderSection(t.outcome, c.outcome)}
            {renderSection(t.learning, c.learning)}
          </div>
        </div>
      </main>

      {/* Related Projects - Full Color */}
      {relatedProjects.length > 0 && (
        <section className="bg-surface py-16 md:py-20 border-t border-line">
          <div className="mx-auto w-full max-w-[1400px] px-5 sm:px-8 lg:px-12">
            <div className="flex items-center justify-between pb-3 mb-8 border-b border-line">
              <span className="meta text-ink font-bold">
                {t.related}
              </span>
              <span className="meta text-muted">
                EXPLORE MORE
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {relatedProjects.map((rp) => {
                const rpC = rp.content[lang];
                return (
                  <Link
                    href={`/projects/${rp.slug}`}
                    key={rp.id}
                    className="group flex flex-col border border-line bg-surface hover:border-ink transition-colors"
                  >
                    <div className="relative aspect-[16/10] w-full bg-surface overflow-hidden border-b border-line">
                      <Image
                        src={rp.image}
                        alt={rpC.title}
                        fill
                        className={`object-cover transition duration-700 ease-out group-hover:scale-105 ${
                          ["trackstudio-tracklabid", "university-website-redesign-android-app", "runcard-studio"].includes(rp.slug)
                            ? "object-left"
                            : "object-center"
                        }`}
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <div className="p-5 flex flex-col flex-1">
                      <p className="meta text-muted text-[10px] mb-1">
                        {rpC.category}
                      </p>
                      <h3 className="display-sm text-lg text-ink line-clamp-2 leading-snug mb-3 group-hover:underline transition-colors">
                        {rpC.title}
                      </h3>
                      <span className="mt-auto meta text-ink font-bold inline-flex items-center gap-1 group-hover:underline">
                        {t.viewCase}
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      )}

      <Footer />

      {/* Lightbox Modal */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95"
          role="dialog"
          aria-modal="true"
          aria-label="Project image viewer"
        >
          {/* Top Controls */}
          <div className="absolute top-0 left-0 w-full p-4 flex items-center justify-between z-[110]">
            <div className="meta text-white text-xs opacity-75">
              PLATE {lightboxIndex + 1} / {gallery.length}
            </div>
            <button
              onClick={closeLightbox}
              className="p-2 text-white/70 hover:text-white border border-white/20 hover:border-white transition-colors"
              aria-label="Close lightbox"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          <TransformWrapper
            initialScale={1}
            minScale={1}
            maxScale={4}
            centerOnInit
            centerZoomedOut
          >
            {({ zoomIn, zoomOut, resetTransform }) => (
              <>
                {/* Bottom Zoom Controls */}
                <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-4 px-4 py-2 bg-black/70 border border-white/20 z-[110]">
                  <button onClick={() => zoomOut()} className="p-2 text-white/80 hover:text-white transition-colors" aria-label="Zoom out">
                    <ZoomOut className="w-5 h-5" />
                  </button>
                  <button onClick={() => resetTransform()} className="p-2 text-white/80 hover:text-white transition-colors" aria-label="Reset zoom">
                    <RefreshCcw className="w-4 h-4" />
                  </button>
                  <button onClick={() => zoomIn()} className="p-2 text-white/80 hover:text-white transition-colors" aria-label="Zoom in">
                    <ZoomIn className="w-5 h-5" />
                  </button>
                </div>

                <div className="absolute inset-0 w-full h-full flex items-center justify-center text-center cursor-grab active:cursor-grabbing">
                  <TransformComponent wrapperStyle={{ width: "100%", height: "100%" }} contentStyle={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <div className="relative w-screen h-screen">
                      <Image
                        src={gallery[lightboxIndex]}
                        alt="Enlarged view"
                        fill
                        className="object-contain"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                  </TransformComponent>
                </div>
              </>
            )}
          </TransformWrapper>

          {/* Navigation */}
          {gallery.length > 1 && (
            <>
              <button
                onClick={prevLightboxImage}
                className="absolute left-4 top-1/2 -translate-y-1/2 p-3 text-white/70 hover:text-white border border-white/20 hover:border-white transition-colors z-[110]"
                aria-label="Previous image"
              >
                <ChevronLeft className="w-8 h-8" />
              </button>
              <button
                onClick={nextLightboxImage}
                className="absolute right-4 top-1/2 -translate-y-1/2 p-3 text-white/70 hover:text-white border border-white/20 hover:border-white transition-colors z-[110]"
                aria-label="Next image"
              >
                <ChevronRight className="w-8 h-8" />
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
