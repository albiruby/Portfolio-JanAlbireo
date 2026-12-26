"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useReducedMotion } from "@/lib/motion";
import { CRAFT, getProject } from "@/data/projects";
import { flight } from "@/lib/flight";

const CELL = 34;
const IN = 420;
const OUT = 560;

const INK: Record<string, string> = {
  night: "#e9b44c",
  darkroom: "#efece6",
  terminal: "#ffcf73",
  blueprint: "#2b2e37",
  viewport: "#e9873a",
  arcade: "#f2f0e6",
  riso: "#2f55b5",
  signal: "#ff5fa8",
  mat: "#f2c14e",
  village: "#f2b8c8",
  canal: "#ffae7a",
};

/** Ink of the page being opened, so the wipe already tells you where you are going. */
function inkFor(path: string) {
  const slug = path.match(/^\/work\/([^/]+)$/)?.[1];
  const project = slug && getProject(slug);
  if (project) return INK[CRAFT[project.discipline].theme];
  const craft = Object.values(CRAFT).find((c) => c.path === path);
  if (craft) return INK[craft.theme];
  if (path.startsWith("/work")) return INK.darkroom;
  if (path === "/about") return INK.riso;
  if (path === "/lab") return INK.signal;
  if (path === "/cv") return INK.mat;
  if (path === "/village") return INK.village;
  if (path === "/canal-town") return INK.canal;
  return INK.night;
}

/** Call before a scripted navigation, so it gets the same wipe as a link. */
export function announceLeave(path: string) {
  window.dispatchEvent(new CustomEvent("albireo:leave", { detail: path }));
}

/** Halftone dots grow from the clicked link until they cover the page, then shrink off the next one. */
export function PageTransition() {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduce = useReducedMotion();
  const pathname = usePathname();
  const arrived = useRef<(path: string) => void>(() => {});

  useEffect(() => {
    const c = ref.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx || reduce) return;
    let raf = 0;
    let phase: "idle" | "in" | "out" = "idle";
    let since = 0;
    let target = "";
    let landed = false;
    let ox = 0;
    let oy = 0;

    const paint = (k: number) => {
      const { width: w, height: h } = c;
      ctx.clearRect(0, 0, w, h);
      const far = Math.hypot(Math.max(ox, w - ox), Math.max(oy, h - oy));
      ctx.beginPath();
      for (let y = 0, j = 0; y < h + CELL; y += CELL, j++) {
        for (let x = (j % 2) * (CELL / 2); x < w + CELL; x += CELL) {
          const d = Math.hypot(x - ox, y - oy) / far;
          const t = Math.max(0, Math.min(1, (k * 1.6 - d) / 0.6));
          const r = t * CELL * 0.76;
          if (r < 0.5) continue;
          ctx.moveTo(x + r, y);
          ctx.arc(x, y, r, 0, Math.PI * 2);
        }
      }
      ctx.fill();
    };
    const frame = (now: number) => {
      const t = now - since;
      if (phase === "in") {
        const k = Math.min(1, t / IN);
        paint(1 - (1 - k) ** 2);
        // Wait for the route, but never hold the page longer than 2.5 seconds.
        if (k === 1 && (landed || t > 2500)) {
          phase = "out";
          since = now;
        }
      } else {
        const k = Math.min(1, t / OUT);
        paint((1 - k) ** 2);
        if (k === 1) {
          phase = "idle";
          ctx.clearRect(0, 0, c.width, c.height);
          c.style.display = "none";
          return;
        }
      }
      raf = requestAnimationFrame(frame);
    };
    const leave = (path: string, x: number, y: number) => {
      // A flight changes the page by itself.
      if (path === location.pathname || phase === "in" || flight.phase !== "idle") return;
      target = path;
      landed = false;
      c.width = window.innerWidth;
      c.height = window.innerHeight;
      c.style.display = "block";
      ctx.fillStyle = inkFor(path);
      ox = x;
      oy = y;
      phase = "in";
      since = performance.now();
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(frame);
    };
    arrived.current = (path) => {
      if (path === target) landed = true;
    };

    const onClick = (e: MouseEvent) => {
      if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element).closest?.<HTMLAnchorElement>("a[href]");
      if (!a || a.target === "_blank" || a.hasAttribute("download") || a.origin !== location.origin) return;
      // A keyboard click has no position: start from the link itself.
      const r = a.getBoundingClientRect();
      leave(a.pathname, e.clientX || r.left + r.width / 2, e.clientY || r.top + r.height / 2);
    };
    const onLeave = (e: Event) =>
      leave((e as CustomEvent<string>).detail, window.innerWidth / 2, window.innerHeight / 2);
    document.addEventListener("click", onClick);
    window.addEventListener("albireo:leave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      c.style.display = "none";
      document.removeEventListener("click", onClick);
      window.removeEventListener("albireo:leave", onLeave);
    };
  }, [reduce]);

  useEffect(() => arrived.current(pathname), [pathname]);

  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-[55] hidden" />;
}
