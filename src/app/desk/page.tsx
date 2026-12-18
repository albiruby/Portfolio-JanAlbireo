import type { Metadata } from "next";
import { Desk } from "@/components/pages/Desk";

export const metadata: Metadata = {
  title: "Desk",
  description: "A small 3D desk by Jan Albireo. Open the screen, the watch, the handheld and the drum pads to see the work or play with it.",
};

export default function DeskPage() {
  return <Desk />;
}
