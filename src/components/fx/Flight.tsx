"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useReducedMotion } from "@/lib/motion";
import { flight, ISLAND_PATH, islandOf, setPhase, SHEET } from "@/lib/flight";

/** Whatever goes wrong, the picture never stays longer than this. */
const GIVE_UP_MS = 3500;
const LEAVE_MS = 180;

/**
 * Runs the flights between the home page and the four craft pages: it catches the links between them, and
 * keeps the last picture of one page on screen until the other can show the same thing.
 */
export function Flight() {
  const ref = useRef<HTMLCanvasElement>(null);
  const router = useRouter();
  const pathname = usePathname();
  const reduce = useReducedMotion();
  const here = useRef(pathname);

  useEffect(() => {
    here.current = pathname;
    // Someone went elsewhere in the middle of a flight.
    const expected = flight.phase === "landed" ? ISLAND_PATH[flight.to] : flight.phase === "out" || flight.phase === "in" ? "/" : pathname;
    if (pathname !== expected) {
      flight.uncover?.(200);
      setPhase("idle", 0);
    }
  }, [pathname]);

  useEffect(() => {
    const c = ref.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    let limit = 0;
    let push = 0;
    let fade: Animation | undefined;

    flight.cover = (source, fadeMs) => {
      const { clientWidth: w, clientHeight: h } = source;
      c.width = source.width;
      c.height = source.height;
      c.style.width = `${w}px`;
      c.style.height = `${h}px`;
      ctx.setTransform(source.width / w, 0, 0, source.height / h, 0, 0);
      // The watch is drawn on a see-through canvas, so its sheet of paper is added here.
      if (flight.to === "watch") {
        ctx.fillStyle = SHEET.paper;
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = SHEET.ink;
        for (const { step, opacity } of [SHEET.fine, SHEET.bold]) {
          ctx.globalAlpha = opacity;
          for (let x = 0; x < w; x += step) ctx.fillRect(x, 0, 1, h);
          for (let y = 0; y < h; y += step) ctx.fillRect(0, y, w, 1);
        }
        ctx.globalAlpha = 1;
      }
      ctx.drawImage(source, 0, 0, w, h);
      fade?.cancel();
      c.style.display = "block";
      if (fadeMs) fade = c.animate([{ opacity: 0 }, { opacity: 1 }], fadeMs);
      window.clearTimeout(limit);
      limit = window.setTimeout(() => {
        flight.uncover?.(300);
        setPhase("idle", 0);
      }, GIVE_UP_MS);
    };
    flight.uncover = (fadeMs) => {
      window.clearTimeout(limit);
      fade?.cancel();
      const hide = () => {
        c.style.display = "none";
        // Gives the memory of a full-screen picture back.
        c.width = c.height = 0;
      };
      if (!fadeMs || c.style.display === "none") return hide();
      fade = c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: fadeMs, easing: "ease-out", fill: "forwards" });
      fade.onfinish = () => {
        fade?.cancel();
        hide();
      };
    };
    flight.open = (path) => router.push(path);

    /** Leaves the page of a craft. False when there is nothing to fly with. */
    const leave = (fadeMs: number) => {
      // Without the loader having run, home opens with that instead of a flight.
      if (reduce || flight.phase !== "idle" || !document.documentElement.dataset.ready) return false;
      const from = islandOf(here.current);
      const picture = from && flight.picture?.();
      if (!picture) return false;
      setPhase("out", 1, from);
      flight.cover?.(picture, fadeMs);
      return true;
    };

    const onClick = (e: MouseEvent) => {
      if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element).closest?.<HTMLAnchorElement>("a[href]");
      if (!a || a.target === "_blank" || a.hasAttribute("download") || a.origin !== location.origin || a.hash) return;
      // Preventing the click also tells the router's own link to stay out of it.
      const to = islandOf(a.pathname);
      if (here.current === "/" && to && flight.takeoff?.(to)) e.preventDefault();
      else if (islandOf(here.current) && a.pathname === "/" && leave(LEAVE_MS)) {
        e.preventDefault();
        push = window.setTimeout(() => router.push("/"), LEAVE_MS);
      }
    };
    // The back button changes the page at once, so its picture has to be there at once too.
    const onBack = () => {
      if (islandOf(here.current) && location.pathname === "/") leave(0);
    };
    const onHurry = () => {
      flight.rush = true;
    };
    window.addEventListener("click", onClick, true);
    window.addEventListener("popstate", onBack, true);
    window.addEventListener("pointerdown", onHurry, { passive: true });
    window.addEventListener("keydown", onHurry);
    return () => {
      window.clearTimeout(limit);
      window.clearTimeout(push);
      flight.cover = flight.uncover = flight.open = null;
      window.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", onBack, true);
      window.removeEventListener("pointerdown", onHurry);
      window.removeEventListener("keydown", onHurry);
    };
  }, [router, reduce]);

  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed left-0 top-0 z-30 hidden" />;
}
