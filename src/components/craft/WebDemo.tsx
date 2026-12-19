"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { getProject, projectPath } from "@/data/projects";
import { useReducedMotion } from "@/lib/motion";
import { Bar, Segmented } from "./Bar";

const project = getProject("samsaragroup")!;

type Ink = "tag" | "attr" | "text";
const CODE: [string, Ink][][] = [
  [["<article ", "tag"], ["className=", "attr"], ['"card"', "text"], [">", "tag"]],
  [["  <Image ", "tag"], ["src=", "attr"], ["{project.cover}", "text"], [" />", "tag"]],
  [["  <h3>", "tag"], ["{project.title}", "text"], ["</h3>", "tag"]],
  [["  <p>", "tag"], ["{project.summary}", "text"], ["</p>", "tag"]],
  [["  <Link ", "tag"], ["href=", "attr"], ["{path}", "text"], [">Open project</Link>", "tag"]],
  [["</article>", "tag"]],
];
const INK: Record<Ink, string> = { tag: "text-fg", attr: "text-muted", text: "text-gold" };
const CHAR_MS = 17;

/** Every letter with its place in the queue, and when each line is finished. */
const LINES = (() => {
  let n = 0;
  return CODE.map((line) => {
    const chars = line.flatMap(([text, ink]) => [...text].map((ch) => ({ ch, ink, at: n++ })));
    n += 5;
    return { chars, done: n * CHAR_MS };
  });
})();
const FINISHED = LINES[LINES.length - 1].done;

const after = (line: number) => ({ "--at": `${LINES[line].done}ms` }) as React.CSSProperties;

/** Types the code of a real project card, builds its wireframe line by line, then styles it. */
export function WebDemo() {
  const reduce = useReducedMotion();
  const [picked, setPicked] = useState<"wire" | "styled" | null>(null);
  const [finished, setFinished] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setFinished(true), FINISHED + 500);
    return () => clearTimeout(id);
  }, []);
  const look = picked ?? (finished || reduce ? "styled" : "wire");

  return (
    <>
      <div className="flex aspect-square flex-col">
        <pre aria-hidden className="overflow-hidden px-3.5 pt-4 font-mono @xs:px-4 text-[clamp(10px,3.4cqw,16px)] leading-[1.75] @md:px-6 @md:pt-6">
          {LINES.map((line, i) => (
            <span key={i} className="block whitespace-pre">
              {line.chars.map((c) => (
                <span key={c.at} className={`typed ${INK[c.ink]}`} style={{ "--at": `${c.at * CHAR_MS}ms` } as React.CSSProperties}>
                  {c.ch}
                </span>
              ))}
            </span>
          ))}
        </pre>
        <div className="flex min-h-0 flex-1 items-center px-4 py-3 @md:px-6">
          <article
            data-look={look}
            style={after(0)}
            className="lands grid w-full grid-cols-[1.15fr_1fr] gap-3 rounded border border-line bg-bg p-3 @md:gap-5 @md:p-4"
          >
            <div className="lands wire-box aspect-[4/3] overflow-hidden rounded-sm" style={after(1)}>
              <Image src={project.card} alt={`${project.title} website`} fill sizes="280px" className="object-cover" />
            </div>
            <div className="flex min-w-0 flex-col items-start gap-2">
              <h3 className="lands wire-box text-sm font-medium leading-tight text-fg @md:text-lg" style={after(2)}>
                {project.title}
              </h3>
              <p className="lands wire-box line-clamp-1 text-xs text-muted @xs:line-clamp-3 @md:line-clamp-none @md:text-[13px] @md:leading-relaxed" style={after(3)}>
                {project.summary}
              </p>
              <Link
                href={projectPath(project.slug)}
                className="lands wire-box mt-auto whitespace-nowrap rounded bg-gold px-2.5 py-2 @md:px-3 text-xs font-medium text-bg transition-transform active:translate-y-px"
                style={after(4)}
              >
                Open project
              </Link>
            </div>
          </article>
        </div>
      </div>
      <Bar
        controls={
          <Segmented
            label="Card style"
            options={[["wire", "Wireframe"], ["styled", "Styled"]] as const}
            value={look}
            onChange={setPicked}
          />
        }
      >
        The code above builds this card.
      </Bar>
    </>
  );
}
