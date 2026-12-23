import type { Metadata } from "next";
import { Scramble } from "@/components/Scramble";
import { AsciiPaint } from "@/components/pages/AsciiPaint";
import { AsciiPlay } from "@/components/pages/AsciiPlay";
import { DitherLab } from "@/components/pages/DitherLab";
import { KeyStage } from "@/components/pages/KeyStage";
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
      <header id="top" className="mx-auto max-w-[1400px] px-5 pt-28 md:px-10 md:pt-32">
        <h1 className="font-display text-[clamp(2.8rem,8vw,7rem)] leading-[0.95]">
          <Scramble trigger="view" text="Lab" />
        </h1>
        <p className="mt-5 max-w-[52ch] text-lg leading-relaxed text-muted">
          The sand and the keys are for play. The tools after them print and paint in the dots, bars and letters of this site. The last one builds a beat you can send as a link.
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
