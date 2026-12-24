import type { Metadata } from "next";
import { Village } from "@/components/pages/Village";

export const metadata: Metadata = {
  title: "Four Seasons Village",
  description: "A Blender village by Jan Albireo, live in the browser. Turn spring, summer, autumn and winter around one fountain, change the time of day and walk through it.",
};

export default function VillagePage() {
  return <Village />;
}
