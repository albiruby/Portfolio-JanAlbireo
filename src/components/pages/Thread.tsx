"use client";

import { useEffect, useRef } from "react";
import { ScrollTrigger, gsap, useReducedMotion } from "@/lib/motion";

const R = 26;

/**
 * One printed line that starts at the full stop of the headline, runs down the margins, crosses
 * between sections and ends at the contact button. A dot travels along it as the page scrolls.
 */
export function Thread() {
  const svg = useRef<SVGSVGElement>(null);
  const line = useRef<SVGPathElement>(null);
  const dot = useRef<SVGCircleElement>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    const box = svg.current;
    const path = line.current;
    const ball = dot.current;
    const main = box?.parentElement;
    if (!box || !path || !ball || !main) return;

    let live = true;
    let total = 0;
    let ys: number[] = [];
    const at = { len: 0 };

    const place = () => {
      path.style.strokeDashoffset = String(total - at.len);
      const p = path.getPointAtLength(at.len);
      ball.setAttribute("transform", `translate(${p.x} ${p.y})`);
    };

    const follow = () => {
      if (!total) return;
      if (reduce) {
        at.len = total;
        place();
        return;
      }
      const y = -main.getBoundingClientRect().top + window.innerHeight * 0.62;
      let i = ys.findIndex((v) => v > y);
      if (i < 0) i = ys.length - 1;
      gsap.to(at, { len: (i / (ys.length - 1)) * total, duration: 0.7, ease: "power3.out", overwrite: true, onUpdate: place });
    };

    const measure = () => {
      // The fonts can finish loading after this effect was cleaned up.
      if (!live) return;
      const m = main.getBoundingClientRect();
      const local = (el: Element) => {
        const r = el.getBoundingClientRect();
        return { left: r.left - m.left, right: r.right - m.left, top: r.top - m.top, bottom: r.bottom - m.top };
      };
      const from = main.querySelector('[data-thread="start"]');
      const to = main.querySelector('[data-thread="end"]');
      const sections = [...main.querySelectorAll(":scope > section")].map(local);
      if (!from || !to || sections.length < 2) return;
      const gutter = m.width < 768 ? 9 : Math.max(18, Math.min(34, (m.width - 1320) / 2));
      const a = local(from);
      const b = local(to);
      const side = [m.width - gutter, gutter];
      const x0 = (a.left + a.right) / 2;
      const y0 = a.bottom - (a.bottom - a.top) * 0.14;

      // Down from the full stop, across under the intro, then one crossing per gap.
      let x = x0;
      let d = `M ${x0} ${y0}`;
      const cross = (y: number, next: number) => {
        const dir = Math.sign(next - x) || 1;
        const r = Math.min(R, Math.abs(next - x) / 2);
        d += ` V ${y - r} Q ${x} ${y} ${x + dir * r} ${y} H ${next - dir * r} Q ${next} ${y} ${next} ${y + r}`;
        x = next;
      };
      const hero = main.querySelector("h1")!.getBoundingClientRect().bottom - m.top;
      cross(hero + 18, side[1]);
      for (let i = 0; i < sections.length - 1; i++) cross((sections[i].bottom + sections[i + 1].top) / 2, side[i % 2]);
      const yEnd = (b.top + b.bottom) / 2;
      const dir = Math.sign(b.left - x) || 1;
      d += ` V ${yEnd - R} Q ${x} ${yEnd} ${x + dir * Math.min(R, Math.abs(b.left - x))} ${yEnd} H ${dir > 0 ? b.left : b.right}`;

      box.setAttribute("viewBox", `0 0 ${m.width} ${m.height}`);
      path.setAttribute("d", d);
      total = path.getTotalLength();
      path.style.strokeDasharray = String(total);
      ys = Array.from({ length: 500 }, (_, i) => path.getPointAtLength((i / 499) * total).y);
      box.style.opacity = "1";
      place();
      follow();
    };

    const st = ScrollTrigger.create({ trigger: main, start: "top bottom", end: "bottom top", onUpdate: follow });
    const ro = new ResizeObserver(measure);
    ro.observe(main);
    void document.fonts.ready.then(measure);
    return () => {
      live = false;
      st.kill();
      ro.disconnect();
      gsap.killTweensOf(at);
    };
  }, [reduce]);

  return (
    <svg ref={svg} aria-hidden className="pointer-events-none absolute inset-0 -z-10 h-full w-full opacity-0" fill="none">
      <path ref={line} stroke="var(--blue)" strokeWidth={4} strokeLinecap="round" />
      <circle ref={dot} r={8} fill="var(--gold)" />
    </svg>
  );
}
