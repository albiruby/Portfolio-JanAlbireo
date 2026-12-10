"use client";

import { content } from "@/lib/i18n";
import { projectsData } from "@/lib/projects-data";
import { useAppContext } from "@/components/Providers";
import { PageFrame } from "@/components/PageFrame";
import { PageHeader } from "@/components/PageHeader";
import { ProjectCard } from "@/components/ProjectCard";
import { Pagination } from "@/components/Pagination";

const PER_PAGE = 6;

export function ProjectsView({ page }: { page: number }) {
  const { lang } = useAppContext();
  const t = content[lang];
  const en = lang === "en";

  const total = projectsData.length;
  const totalPages = Math.max(1, Math.ceil(total / PER_PAGE));
  const current = Math.min(Math.max(1, page), totalPages);
  const start = (current - 1) * PER_PAGE;
  const items = projectsData.slice(start, start + PER_PAGE);

  return (
    <PageFrame>
      <PageHeader
        index={en ? "01 / WORK" : "01 / KARYA"}
        title={
          en ? (
            <>
              The <em>work</em>
            </>
          ) : (
            <>
              Arsip <em>karya</em>
            </>
          )
        }
        icon="watch"
        description={t.work.subtitle}
        aside={`${String(total).padStart(2, "0")} ${en ? "PROJECTS" : "PROYEK"}`}
      />

      <section className="mx-auto w-full max-w-[1400px] px-5 py-12 sm:px-8 md:py-16 lg:px-12">
        <h2 className="sr-only">{en ? "Project archive" : "Arsip proyek"}</h2>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          {items.map((project, i) => (
            <ProjectCard key={project.id} project={project} index={start + i} lang={lang} />
          ))}
        </div>

        <Pagination
          page={current}
          totalPages={totalPages}
          totalItems={total}
          perPage={PER_PAGE}
          lang={lang}
        />
      </section>
    </PageFrame>
  );
}
