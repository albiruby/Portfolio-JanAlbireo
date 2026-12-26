import type { Metadata } from "next";
import { DISCIPLINES, byDiscipline } from "@/data/projects";
import { Scramble } from "@/components/Scramble";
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
      <header id="top" className="mx-auto grid max-w-[1400px] grid-cols-1 gap-8 px-5 pt-28 md:px-10 lg:grid-cols-[1fr_1.1fr] lg:items-center">
        <div>
        <h1 className="font-display text-[clamp(2.8rem,8vw,7rem)] leading-[0.95]">
          <Scramble trigger="view" text="3D worlds" />
        </h1>
        <p className="mt-6 max-w-[52ch] text-lg leading-relaxed text-muted">{craft.blurb}</p>
        </div>
        <VoxelStage />
      </header>
      <CanalBand />
      <MakingOf />
      <VillageBand />
      <ViewportGallery projects={worlds} />
    </main>
  );
}
