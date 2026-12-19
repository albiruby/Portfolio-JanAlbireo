import type { Metadata } from "next";
import { Scramble } from "@/components/Scramble";
import { AsciiPlay } from "@/components/pages/AsciiPlay";
import { DitherLab } from "@/components/pages/DitherLab";
import { LoopMaker } from "@/components/pages/LoopMaker";
import { SandBox } from "@/components/pages/SandBox";

export const metadata: Metadata = {
  title: "Lab",
  description: "Four small toys and tools by Jan Albireo: falling sand, a dither and halftone printer for your own pictures, a live ASCII canvas and a loop maker.",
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
          The sand is for play. The next two tools make the dots, bars and letters on this site. The last one makes noise.
        </p>
      </header>
      <section aria-labelledby="sand" className="mx-auto mt-14 max-w-[1400px] px-5 md:px-10">
        <h2 id="sand" className="mb-8 font-display text-[clamp(1.8rem,4vw,3.2rem)]">
          Pour some sand
        </h2>
        <SandBox />
      </section>
      <section aria-labelledby="print" className="mx-auto mt-28 max-w-[1400px] px-5 md:px-10">
        <h2 id="print" className="mb-8 font-display text-[clamp(1.8rem,4vw,3.2rem)]">
          Print a picture
        </h2>
        <DitherLab />
      </section>
      <section aria-labelledby="ascii" className="mx-auto mt-28 max-w-[1400px] px-5 md:px-10">
        <h2 id="ascii" className="mb-8 font-display text-[clamp(1.8rem,4vw,3.2rem)]">
          Draw with letters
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
