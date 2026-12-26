"use client";

import { useRef, type PointerEvent as ReactPointerEvent } from "react";

/** A thumb pad for walking on a touch screen. */
export function Stick({ onPush }: { onPush: (x: number, y: number) => void }) {
  const knob = useRef<HTMLDivElement>(null);
  const move = (e: ReactPointerEvent<HTMLDivElement>, end = false) => {
    const r = e.currentTarget.getBoundingClientRect();
    let x = end ? 0 : ((e.clientX - r.left) / r.width) * 2 - 1;
    let y = end ? 0 : ((e.clientY - r.top) / r.height) * 2 - 1;
    const l = Math.max(1, Math.hypot(x, y));
    x /= l;
    y /= l;
    if (knob.current) knob.current.style.transform = `translate(${x * 34}px, ${y * 34}px)`;
    onPush(x, y);
  };
  return (
    <div
      aria-hidden
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        move(e);
      }}
      onPointerMove={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && move(e)}
      onPointerUp={(e) => move(e, true)}
      onPointerCancel={(e) => move(e, true)}
      className="absolute bottom-28 left-5 grid size-28 touch-none place-items-center rounded-full border border-line bg-bg/60 pointer-fine:hidden"
    >
      <div ref={knob} className="size-12 rounded-full bg-fg" />
    </div>
  );
}
