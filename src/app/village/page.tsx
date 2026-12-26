import { Fragment } from "react";
import type { Metadata } from "next";
import { Village } from "@/components/pages/Village";

export const metadata: Metadata = {
  title: "Four Seasons Village",
  description: "A Blender village by Jan Albireo, live in the browser. Turn spring, summer, autumn and winter around one fountain, change the time of day and walk through it.",
};

/** The same split as VillageScene makes. */
const SMALL = "(pointer: coarse), (max-width: 900px)";
const LARGE = "(not (pointer: coarse)) and (not (max-width: 900px))";

/** The model and the four ground pictures start loading with the HTML, not after the scripts have arrived. */
export default function VillagePage() {
  return (
    <>
      <link rel="preload" as="fetch" crossOrigin="anonymous" href="/models/village.bin" />
      {["spring", "summer", "autumn", "winter"].map((s) => (
        <Fragment key={s}>
          <link rel="preload" as="fetch" crossOrigin="anonymous" href={`/models/village/${s}-small.webp`} media={SMALL} />
          <link rel="preload" as="fetch" crossOrigin="anonymous" href={`/models/village/${s}.webp`} media={LARGE} />
        </Fragment>
      ))}
      <Village />
    </>
  );
}
