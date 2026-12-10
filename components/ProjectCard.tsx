"use client";

import Link from "next/link";
import { projectsData } from "@/lib/projects-data";
import { projectVisual } from "@/lib/project-visuals";
import { BitmapIcon } from "./ascii/BitmapIcon";
import { HalftoneImage } from "./ascii/HalftoneImage";

type Project = (typeof projectsData)[number];

type ProjectCardProps = {
  project: Project;
  index: number;
  lang: "en" | "id";
};

export function ProjectCard({ project, index, lang }: ProjectCardProps) {
  const c = project.content[lang];
  const visual = projectVisual(project.slug);
  const en = lang === "en";

  return (
    <Link
      href={`/projects/${project.slug}`}
      className="group flex h-full flex-col border border-ink bg-surface transition-shadow duration-200 hover:shadow-[6px_6px_0_0_var(--accent)] focus-visible:shadow-[6px_6px_0_0_var(--accent)]"
    >
      <div className="flex items-center justify-between gap-3 border-b border-ink px-3 py-2">
        <span className="meta flex items-baseline gap-1 text-ink">
          No.<span className="font-pixel text-sm leading-none">{String(index + 1).padStart(2, "0")}</span>
        </span>
        <span className="meta flex items-center gap-1.5 text-muted">
          <BitmapIcon name={visual.icon} className="h-3 w-3 text-accent" />
          {visual.medium}
        </span>
      </div>

      <div className="relative aspect-[16/9] w-full border-b border-ink">
        <HalftoneImage
          src={project.image}
          alt={c.title}
          sizes="(min-width: 1280px) 30vw, (min-width: 768px) 45vw, 92vw"
          focusX={visual.focusX}
          focusY={visual.focusY}
          tone={index % 3 === 1 ? "accent" : "ink"}
        />
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-3">
          <span className="meta text-muted">{c.category}</span>
          <span className="meta shrink-0 text-muted">{c.period}</span>
        </div>

        <h3 className="display-sm mt-2 text-[1.9rem] leading-[1] underline-offset-[5px] decoration-1 group-hover:underline">
          {c.title}
        </h3>

        <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-muted">{c.overview}</p>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {project.tags[lang].slice(0, 3).map((tag) => (
            <span key={tag} className="chip">
              {tag}
            </span>
          ))}
        </div>

        <div className="mt-auto pt-4">
          <div className="flex items-center justify-between gap-3 border-t border-dashed border-line pt-3">
            <span className="meta text-muted">{c.status}</span>
            <span className="label text-ink transition-transform duration-200 group-hover:translate-x-1">
              {en ? "Case study" : "Studi kasus"} →
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
