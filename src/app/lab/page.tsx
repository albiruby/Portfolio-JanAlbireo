import type { Metadata } from "next";
import { AsciiPaint } from "@/components/pages/AsciiPaint";
import { AsciiPlay } from "@/components/pages/AsciiPlay";
import { DitherLab } from "@/components/pages/DitherLab";
import { KeyStage } from "@/components/pages/KeyStage";
import { LabTitle } from "@/components/pages/LabTitle";
import { LoopMaker } from "@/components/pages/LoopMaker";
import { SandBox } from "@/components/pages/SandBox";

export const metadata: Metadata = {
  title: "Lab",
  description: "Six small toys and tools by Jan Albireo: falling sand, a keyboard that draws and plays, a dither and halftone printer for your pictures and camera, a character canvas, live ASCII formulas and a loop maker you can share by link.",
};

/** The tools behind the look of this site, handed to the visitor. */
export default function LabPage() {
  return (
    <main data-theme="signal" className="min-h-dvh pb-28">
      <header id="top" className="relative flex min-h-[78dvh] flex-col justify-end pt-20 md:min-h-[88dvh]">
        <h1 className="sr-only">Lab</h1>
        <LabTitle />
        <p className="pointer-events-none relative mx-auto w-full max-w-[1400px] px-5 text-lg leading-relaxed text-muted md:px-10">
          <span className="block max-w-[46ch]">Six toys and tools for sand, sound, print and letters. The title tries each one. Push it around.</span>
        </p>
      </header>
      <section aria-labelledby="sand" className="mx-auto mt-14 max-w-[1400px] px-5 md:px-10">
        <h2 id="sand" className="mb-8 font-display text-[clamp(1.8rem,4vw,3.2rem)]">
          Pour some sand
        </h2>
        <SandBox />
      </section>
      <section aria-labelledby="keys" className="mx-auto mt-28 max-w-[1400px] px-5 md:px-10">
        <h2 id="keys" className="mb-8 font-display text-[clamp(1.8rem,4vw,3.2rem)]">
          Play the keyboard
        </h2>
        <KeyStage />
      </section>
      <section aria-labelledby="print" className="mx-auto mt-28 max-w-[1400px] px-5 md:px-10">
        <h2 id="print" className="mb-8 font-display text-[clamp(1.8rem,4vw,3.2rem)]">
          Print a picture or your camera
        </h2>
        <DitherLab />
      </section>
      <section aria-labelledby="paint" className="mx-auto mt-28 max-w-[1400px] px-5 md:px-10">
        <h2 id="paint" className="mb-8 font-display text-[clamp(1.8rem,4vw,3.2rem)]">
          Paint with letters
        </h2>
        <AsciiPaint />
      </section>
      <section aria-labelledby="ascii" className="mx-auto mt-28 max-w-[1400px] px-5 md:px-10">
        <h2 id="ascii" className="mb-8 font-display text-[clamp(1.8rem,4vw,3.2rem)]">
          Animate letters with a formula
        </h2>
        <AsciiPlay />
      </section>
      <section aria-labelledby="loop" className="mx-auto mt-28 max-w-[1400px] px-5 md:px-10">
        <h2 id="loop" className="mb-8 font-display text-[clamp(1.8rem,4vw,3.2rem)]">
          Make a loop
        </h2>
        <LoopMaker />
      </section>
    </main>
  );
}
