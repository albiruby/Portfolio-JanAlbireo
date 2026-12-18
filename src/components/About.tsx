"use client";

import { useState } from "react";
import { Portrait, type PortraitMode } from "./Portrait";
import { Scramble } from "./Scramble";

const MODES: { id: PortraitMode; label: string }[] = [
  { id: "dots", label: "Dots" },
  { id: "ascii", label: "ASCII" },
];

export function About() {
  const [mode, setMode] = useState<PortraitMode>("dots");

  return (
    <section id="about" className="relative overflow-hidden bg-bg py-28 md:py-40">
      <div className="mx-auto grid max-w-[1400px] items-center gap-14 px-5 md:grid-cols-[1fr_1.1fr] md:gap-10 md:px-10">
        <div className="max-w-[34rem]">
          <h2 className="font-display text-[clamp(2.2rem,4.6vw,4.2rem)] leading-[1]">
            <Scramble trigger="view" text="Hi, I'm Jan." />
          </h2>
          <p className="mt-6 max-w-[46ch] text-lg leading-relaxed text-muted">
            I build brand websites with Next.js, Garmin watch faces in Monkey C,
            islands and reactors in Blender, and LUMA, a puzzle game about
            floating worlds.
          </p>

          <div className="mt-10 flex flex-wrap items-center gap-5">
            <div
              role="group"
              aria-label="Portrait style"
              className="inline-flex rounded-full border border-line p-1 font-mono text-xs"
            >
              {MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={mode === m.id}
                  onClick={() => setMode(m.id)}
                  className={`rounded-full px-4 py-1.5 transition-colors ${
                    mode === m.id ? "bg-fg text-bg" : "text-muted hover:text-fg"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <p className="text-sm text-muted">Move through the portrait to part the points.</p>
          </div>
        </div>

        <Portrait
          mode={mode}
          className="mx-auto aspect-[180/277] w-full max-w-[480px] md:justify-self-end"
        />
      </div>
    </section>
  );
}
