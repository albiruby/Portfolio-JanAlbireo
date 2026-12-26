import type { Metadata } from "next";
import { CanalTown } from "@/components/pages/CanalTown";

export const metadata: Metadata = {
  title: "Golden Hour Canal Town",
  description: "A Blender canal town by Jan Albireo, live in the browser. Row under its bridges, walk its square and watch golden hour turn into night.",
};

/** The packed town starts loading with the HTML, not after the scripts have arrived. */
export default function CanalTownPage() {
  return (
    <>
      <link rel="preload" as="fetch" crossOrigin="anonymous" href="/models/canal.bin" />
      <CanalTown />
    </>
  );
}
