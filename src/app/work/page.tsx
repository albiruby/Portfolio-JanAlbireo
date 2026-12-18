import type { Metadata } from "next";
import { WorkIndex } from "@/components/pages/WorkIndex";

export const metadata: Metadata = {
  title: "Work",
  description: "Every project by Jan Albireo: websites, Garmin watch faces, Blender 3D worlds and a browser game.",
};

export default function WorkPage() {
  return <WorkIndex page={1} />;
}
