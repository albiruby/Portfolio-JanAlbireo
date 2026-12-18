"use client";

import { useState } from "react";
import { Portrait, type PortraitMode } from "../Portrait";

/** The halftone portrait printed in riso blue, with the toggle from the home page. */
export function RisoPortrait() {
  const [mode, setMode] = useState<PortraitMode>("dots");
  return (
    <div>
      <div className="relative mx-auto w-full max-w-[440px]">
        {/* A second ink layer, slightly off register like a real two-colour print. */}
        <div aria-hidden className="riso-dots absolute inset-0 translate-x-4 translate-y-5 rounded-[40%] opacity-25 blur-[0.3px]" />
        <Portrait mode={mode} dotColor="#2f55b5" hotColor="#c98a12" className="relative aspect-[180/277] w-full" />
      </div>
      <div role="group" aria-label="Portrait style" className="mx-auto mt-6 flex w-fit rounded-full border border-line p-1 font-mono text-xs">
        {(["dots", "ascii"] as const).map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={mode === m}
            onClick={() => setMode(m)}
            className={`rounded-full px-4 py-1.5 transition-colors ${mode === m ? "bg-fg text-bg" : "text-muted hover:text-fg"}`}
          >
            {m === "dots" ? "Dots" : "ASCII"}
          </button>
        ))}
      </div>
    </div>
  );
}
