"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { projectsData } from "@/lib/projects-data";

type Project = (typeof projectsData)[number];

type ProjectCardProps = {
  project: Project;
  index: number;
  lang: "en" | "id";
};

export function ProjectCard({ project, index, lang }: ProjectCardProps) {
  const content = project.content[lang];
  const displayTags = project.tags[lang].slice(0, 3).join(" · ");
  const en = lang === "en";

  return (
    <Link href={`/projects/${project.slug}`} className="group block h-full">
      <div className="relative aspect-[16/10] w-full overflow-hidden border border-line bg-surface">
        <Image
          src={project.image}
          alt={content.title}
          fill
          sizes="(min-width: 1280px) 30vw, (min-width: 768px) 45vw, 92vw"
          className={`object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03] ${
            ["trackstudio-tracklabid", "university-website-redesign-android-app", "runcard-studio"].includes(
              project.slug
            )
              ? "object-left"
              : project.slug === "iot-simulation-arduino-esp32"
                ? "object-[15%_center]"
                : "object-center"
          }`}
          referrerPolicy="no-referrer"
        />
      </div>

      <div className="mt-4 border-t border-line pt-3">
        <div className="flex items-center justify-between gap-3">
          <span className="meta text-muted">
            {String(index + 1).padStart(2, "0")} / {content.category}
          </span>
          <span className="meta shrink-0 text-muted">{content.period}</span>
        </div>

        <h3 className="display-sm mt-2 text-[1.35rem] leading-tight underline-offset-4 group-hover:underline">
          {content.title}
        </h3>

        <p className="meta mt-2 text-muted">{displayTags}</p>

        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted">{content.overview}</p>

        <div className="mt-3 flex items-center justify-between gap-3">
          <span className="label inline-flex items-center gap-1 text-ink">
            {en ? "CASE STUDY" : "STUDI KASUS"}
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <span className="meta text-muted">{content.status}</span>
        </div>
      </div>
    </Link>
  );
}
