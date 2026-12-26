import type { Metadata } from "next";
import { DISCIPLINES, byDiscipline } from "@/data/projects";
import { Scramble } from "@/components/Scramble";
import { CraftHero } from "@/components/pages/CraftHero";
import { CanalBand } from "@/components/pages/CanalBand";
import { MakingOf } from "@/components/pages/MakingOf";
import { VillageBand } from "@/components/pages/VillageBand";
import { VoxelStage } from "@/components/pages/VoxelStage";
import { ViewportGallery } from "@/components/pages/ViewportGallery";

export const metadata: Metadata = {
  title: "3D worlds",
  description: "Procedural Blender productions by Jan Albireo, built with Python: islands, rooms, reactors and cities.",
};

const craft = DISCIPLINES.find((d) => d.id === "3d")!;

export default function WorldsPage() {
  const worlds = byDiscipline("3d");
  return (
    <main data-theme="viewport" className="min-h-dvh pb-28">
      {/* The reactor from the home page and its islands. Drag turns them, a tap sends out a wave. */}
      <header id="top" className="relative touch-pan-y select-none">
        <CraftHero id="3d" />
        <div className="relative mx-auto flex min-h-[100dvh] max-w-[1400px] flex-col justify-end px-5 pb-12 pt-24 md:px-10 md:pb-16 portrait:pt-[58dvh]">
          <h1 className="font-display text-[clamp(2.8rem,7.4vw,6.6rem)] leading-[0.95]">
            <Scramble trigger="view" text="3D worlds" />
          </h1>
          <p className="mt-6 max-w-[44ch] text-pretty text-lg leading-relaxed text-muted landscape:max-w-[min(44ch,46vw)]">{craft.blurb}</p>
        </div>
      </header>
      <CanalBand />
      <MakingOf />
      <section aria-labelledby="cubes" className="mx-auto mt-28 max-w-[1400px] px-5 md:mt-36 md:px-10">
        <h2 id="cubes" className="mx-auto max-w-[20ch] text-center font-display text-[clamp(1.8rem,4vw,3.2rem)] leading-[1.05]">
          One pile of cubes, four things to build
        </h2>
        <div className="mt-10">
          <VoxelStage />
        </div>
      </section>
      <VillageBand />
      <ViewportGallery projects={worlds} />
    </main>
  );
}
