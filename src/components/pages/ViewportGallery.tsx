"use client";

import { useState } from "react";
import Link from "next/link";
import { Camera, Cube, Eye, FolderSimple } from "@phosphor-icons/react";
import { projectPath, type Project } from "@/data/projects";
import type { PrintMode } from "@/lib/print";
import { PrintImage } from "../fx/PrintImage";
import { useWebGL } from "../three/useInView";

type Shading = "solid" | "dots" | "bars" | "lines" | "shapes" | "rendered";

const SHADING: { id: Shading; label: string }[] = [
  { id: "solid", label: "Solid" },
  { id: "dots", label: "Halftone" },
  { id: "bars", label: "Bars" },
  { id: "lines", label: "Lines" },
  { id: "shapes", label: "Shapes" },
  { id: "rendered", label: "Rendered" },
];

// Solid is the clay look of Blender's default viewport; the print styles come from the print engine.
const CLAY = "grayscale brightness-115 contrast-85";
const modeOf = (s: Shading): PrintMode => (s === "solid" || s === "rendered" ? "photo" : s);

/**
 * 3D worlds laid out like a Blender editor: an outliner on the left and a viewport
 * whose shading mode reprints every render as clay, dots, bars, shapes or full colour.
 */
export function ViewportGallery({ projects }: { projects: Project[] }) {
  const [shading, setShading] = useState<Shading>("rendered");
  const [hot, setHot] = useState<string | null>(null);
  // The print styles come from the print engine, which needs WebGL2.
  const plain = useWebGL() === false;
  // One or two wide pictures first, so the pairs below always come out even.
  const wide = projects.length % 2 ? 1 : 2;

  return (
    <div className="mx-auto mt-14 grid max-w-[1400px] gap-3 px-5 md:px-10 lg:grid-cols-[260px_1fr]">
      <aside aria-label="Outliner" className="h-fit rounded-md border border-line bg-raised text-[13px] lg:sticky lg:top-24">
        <p className="border-b border-line px-3 py-2 font-mono text-xs text-muted">Outliner</p>
        <ul className="p-2">
          <li className="flex items-center gap-2 px-2 py-1 text-muted">
            <FolderSimple size={14} aria-hidden /> Scene Collection
          </li>
          {projects.map((p) => (
            <li key={p.slug}>
              <a
                href={`#${p.slug}`}
                onMouseEnter={() => setHot(p.slug)}
                onMouseLeave={() => setHot(null)}
                className={`flex items-center gap-2 rounded py-1 pl-6 pr-2 transition-colors pointer-coarse:min-h-11 ${
                  hot === p.slug ? "bg-gold/20 text-fg" : "text-muted hover:text-fg"
                }`}
              >
                <Cube size={14} className="shrink-0 text-gold" aria-hidden />
                <span className="truncate">{p.title}</span>
                <Eye size={13} className="ml-auto shrink-0 opacity-60" aria-hidden />
              </a>
            </li>
          ))}
          <li className="flex items-center gap-2 py-1 pl-6 pr-2 text-muted">
            <Camera size={14} aria-hidden /> Camera
          </li>
        </ul>
      </aside>

      <section aria-label="Viewport" className="viewport-grid rounded-md border border-line">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-raised/90 px-3 py-2">
          <p className="font-mono text-xs text-muted">User Perspective</p>
          <div role="group" aria-label="Viewport shading" className="inline-flex flex-wrap rounded border border-line p-0.5 font-mono text-xs">
            {SHADING.filter((s) => !plain || s.id === "solid" || s.id === "rendered").map((s) => (
              <button
                key={s.id}
                type="button"
                aria-pressed={shading === s.id}
                onClick={() => setShading(s.id)}
                className={`rounded-sm px-3 py-1 transition-colors ${
                  shading === s.id ? "bg-gold text-bg" : "text-muted hover:text-fg"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <ol className="grid gap-4 p-3 md:grid-cols-2 md:p-5">
          {projects.map((p, i) => (
            <li key={p.slug} id={p.slug} className={`scroll-mt-24 ${i < wide ? "md:col-span-2" : ""}`}>
              <Link
                href={projectPath(p.slug)}
                onMouseEnter={() => setHot(p.slug)}
                onMouseLeave={() => setHot(null)}
                className={`group block overflow-hidden rounded border bg-raised transition-colors ${
                  hot === p.slug ? "border-gold" : "border-line"
                }`}
              >
                <div className={`relative ${i < wide ? "aspect-[16/8]" : "aspect-[3/2]"} overflow-hidden`}>
                  <PrintImage
                    src={p.cover}
                    alt={`${p.title} render`}
                    mode={modeOf(shading)}
                    trailMode={modeOf(shading) === "photo" ? "shapes" : "photo"}
                    cell={shading === "shapes" || i < wide ? 6 : 5}
                    warm={1}
                    sizes={i < wide ? "(max-width: 1024px) 92vw, 1050px" : "(max-width: 768px) 92vw, 520px"}
                    className={shading === "solid" ? CLAY : ""}
                  />
                </div>
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-t border-line px-3 py-2.5">
                  <h2 className="text-sm font-medium text-fg">{p.title}</h2>
                  <p className="font-mono text-xs text-muted">{p.stack.join(" / ")}</p>
                </div>
                <p className="px-3 pb-3 text-sm leading-relaxed text-muted">{p.summary}</p>
              </Link>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
