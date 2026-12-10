"use client";

import Image from "next/image";
import { useState } from "react";
import { AsciiPortrait } from "./AsciiPortrait";

type PortraitPlateProps = {
  figure: string;
  caption: string;
  hint: string;
  priority?: boolean;
  fontSize?: number;
};

/** The self-portrait as a printed plate, switchable between ASCII render and photo. */
export function PortraitPlate({ figure, caption, hint, priority = false, fontSize = 8 }: PortraitPlateProps) {
  const [mode, setMode] = useState<"ascii" | "photo">("ascii");

  return (
    <figure className="border border-ink bg-surface">
      <div className="flex items-center justify-between gap-3 border-b border-ink px-3 py-2">
        <span className="meta text-ink">{figure}</span>
        <div className="flex border border-ink" role="group" aria-label="Portrait view">
          {(["ascii", "photo"] as const).map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              aria-pressed={mode === m}
              className={`label h-11 px-3 text-[10px] transition-colors sm:h-7 sm:px-2 ${
                mode === m ? "bg-ink text-paper" : "text-muted hover:text-ink"
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      <div className="relative aspect-[4/5] w-full overflow-hidden">
        {mode === "ascii" ? (
          <AsciiPortrait
            src="/fotodiri2.png"
            alt="Jan Albireo, portrait rendered in ASCII characters"
            focusX={0.48}
            focusY={0.36}
            zoom={1.25}
            gamma={1.9}
            vignette
            fontSize={fontSize}
            onError={() => setMode("photo")}
          />
        ) : (
          <Image
            src="/fotodiri2.png"
            alt="Jan Albireo"
            fill
            priority={priority}
            sizes="(min-width: 1024px) 460px, 90vw"
            className="object-cover object-[center_20%]"
          />
        )}
      </div>

      <figcaption className="flex items-center justify-between gap-3 border-t border-ink px-3 py-2">
        <span className="meta text-muted">{caption}</span>
        <span className="meta hidden text-muted sm:inline">{hint}</span>
      </figcaption>
    </figure>
  );
}
