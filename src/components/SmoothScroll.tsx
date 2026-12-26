"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import { gsap, ScrollTrigger, scrollState, useReducedMotion } from "@/lib/motion";

/** Lenis smooth scroll driven by the GSAP ticker so ScrollTrigger and Lenis share one clock. */
export function SmoothScroll() {
  const reduce = useReducedMotion();
  const lenisRef = useRef<Lenis | null>(null);
  const pathname = usePathname();
  const shown = useRef(pathname);
  /** How far down each page was left. */
  const places = useRef(new Map<string, number>());
  const wentBack = useRef(false);

  useEffect(() => {
    const seen = places.current;
    const st = ScrollTrigger.create({
      start: 0,
      end: "max",
      onUpdate: (self) => {
        // While pages change, the address is already the next one and the position belongs to neither.
        if (location.pathname === shown.current) seen.set(shown.current, self.scroll());
      },
    });
    const onPop = () => {
      wentBack.current = location.pathname !== shown.current;
    };
    window.addEventListener("popstate", onPop);
    return () => {
      st.kill();
      window.removeEventListener("popstate", onPop);
    };
  }, []);

  useEffect(() => {
    history.scrollRestoration = "manual";
    if (reduce) return;

    const lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1 });
    lenisRef.current = lenis;
    const onScroll = (l: Lenis) => {
      scrollState.velocity = l.velocity;
      scrollState.progress = l.progress;
      ScrollTrigger.update();
    };
    lenis.on("scroll", onScroll);
    const tick = (t: number) => lenis.raf(t * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    // In-page anchors go through Lenis so the motion stays continuous.
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#"]');
      if (!a) return;
      const id = a.getAttribute("href")!;
      if (id.length < 2) return;
      const el = document.querySelector(id);
      if (!el) return;
      e.preventDefault();
      lenis.scrollTo(el as HTMLElement, { duration: 1.4 });
    };
    document.addEventListener("click", onClick);

    return () => {
      document.removeEventListener("click", onClick);
      gsap.ticker.remove(tick);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [reduce]);

  // A link opens a page at the top. The back and forward buttons return to where the page was left.
  // Every scroll-driven animation then measures the page again.
  useEffect(() => {
    // The first page is already at the top; someone who scrolled while it loaded stays put.
    if (shown.current === pathname) return;
    shown.current = pathname;
    const y = wentBack.current ? (places.current.get(pathname) ?? 0) : 0;
    const returned = wentBack.current;
    wentBack.current = false;
    // The browser keeps this setting per history entry, and its own jump would come at a random moment.
    history.scrollRestoration = "manual";
    if (location.hash && !returned) return;
    lenisRef.current?.resize();
    lenisRef.current?.scrollTo(y, { immediate: true, force: true });
    window.scrollTo(0, y);
    const id = requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => cancelAnimationFrame(id);
  }, [pathname]);

  return null;
}
