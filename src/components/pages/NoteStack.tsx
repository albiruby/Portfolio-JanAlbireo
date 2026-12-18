"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "@phosphor-icons/react";
import { getProject, projectPath } from "@/data/projects";
import { gsap, useReducedMotion } from "@/lib/motion";
import { PrintImage } from "../fx/PrintImage";

// Facts taken from the projects themselves.
const NOTES = [
  { slug: "samsaragroup", text: "One codebase runs the websites of five hospitality brands." },
  { slug: "nusantara-batik", text: "This watch face draws more of its batik pattern with every step you take." },
  { slug: "luma", text: "A puzzle game with five heroes, six worlds and 60 stages. It runs in the browser." },
  { slug: "fish-tank", text: "Go for a run, earn coins, buy something nice for your fish." },
  { slug: "warna-kasih-abadi", text: "77 paint colours, each with its code and a data sheet to download." },
].map((n) => ({ ...n, project: getProject(n.slug)! }));

const TILT = [-1.5, 3, -4, 2, -2.5];
const PAPER = ["#f6f4ee", "#e9e2c9", "#dfe5f2", "#f6f4ee", "#f0dcc0"];

/** A pile of printed notes. Throw the top one aside and it goes to the bottom. */
export function NoteStack() {
  const [order, setOrder] = useState(() => NOTES.map((_, i) => i));
  const pile = useRef<HTMLUListElement>(null);
  const busy = useRef(false);
  const reduce = useReducedMotion();
  const top = order[0];

  const toss = (dir: number) => {
    if (busy.current) return;
    const el = pile.current?.querySelector<HTMLElement>("[data-top] > div");
    const next = () => {
      busy.current = false;
      setOrder(([first, ...rest]) => [...rest, first]);
    };
    if (!el || reduce) return next();
    busy.current = true;
    gsap.to(el, {
      x: dir * 460,
      rotation: dir * 18,
      opacity: 0,
      duration: 0.38,
      ease: "power2.in",
      onComplete: () => {
        gsap.set(el, { clearProps: "all" });
        next();
      },
    });
  };
  const tossRef = useRef(toss);
  useEffect(() => {
    tossRef.current = toss;
  });

  useEffect(() => {
    const el = pile.current?.querySelector<HTMLElement>("[data-top] > div");
    if (!el) return;
    let from: { x: number; y: number } | null = null;
    let moved = false;
    const down = (e: PointerEvent) => {
      if (e.button || busy.current) return;
      from = { x: e.clientX, y: e.clientY };
      moved = false;
    };
    const move = (e: PointerEvent) => {
      if (!from) return;
      const x = e.clientX - from.x;
      const y = e.clientY - from.y;
      if (Math.hypot(x, y) > 6) moved = true;
      if (moved) gsap.set(el, { x, y: y * 0.5, rotation: x * 0.035 });
    };
    const up = (e: PointerEvent) => {
      if (!from) return;
      const x = e.clientX - from.x;
      from = null;
      if (Math.abs(x) > 110 && e.type === "pointerup") tossRef.current(Math.sign(x));
      else gsap.to(el, { x: 0, y: 0, rotation: 0, duration: reduce ? 0 : 0.6, ease: "back.out(1.7)" });
    };
    // A drag that ends on the link must not open it.
    const click = (e: MouseEvent) => {
      if (moved) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    const still = (e: Event) => e.preventDefault();
    el.addEventListener("pointerdown", down);
    el.addEventListener("dragstart", still);
    el.addEventListener("click", click, true);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("dragstart", still);
      el.removeEventListener("click", click, true);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [top, reduce]);

  return (
    <div>
      <ul ref={pile} className="relative mx-auto aspect-[4/5] w-full max-w-[400px] select-none">
        {NOTES.map((n, i) => {
          const depth = order.indexOf(i);
          return (
            <li
              key={n.slug}
              data-top={depth === 0 ? "" : undefined}
              inert={depth !== 0}
              className="absolute inset-0 transition-transform duration-500"
              style={{
                zIndex: NOTES.length - depth,
                transform: `translate(${depth * 5}px, ${depth * 7}px) rotate(${TILT[i]}deg)`,
                transitionTimingFunction: "var(--ease-spring)",
              }}
            >
              <div
                className="flex h-full cursor-grab touch-pan-y flex-col p-5 shadow-[0_14px_40px_-18px_rgb(22_24_31/0.45)] active:cursor-grabbing"
                style={{ background: PAPER[i], "--print-paper": PAPER[i], "--print-ink": i % 2 ? "#16181f" : "#2f55b5" } as React.CSSProperties}
              >
                <div className="relative aspect-[4/3] shrink-0 overflow-hidden">
                  <PrintImage src={n.project.card} alt="" mode={i % 2 ? "bitmap" : "dots"} invert cell={i % 2 ? 2 : 4} sizes="380px" />
                </div>
                <p className="mt-5 text-xl font-medium leading-snug">{n.text}</p>
                <Link href={projectPath(n.slug)} draggable={false} className="mt-auto inline-flex items-center gap-2 text-sm underline underline-offset-4">
                  {n.project.title} <ArrowRight size={14} />
                </Link>
              </div>
            </li>
          );
        })}
      </ul>
      <button
        type="button"
        onClick={() => toss(1)}
        className="mx-auto mt-12 block rounded-full border border-fg/30 px-5 py-2.5 text-sm transition-colors hover:border-fg active:scale-[0.98]"
      >
        Next note
      </button>
    </div>
  );
}
