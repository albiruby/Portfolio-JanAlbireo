import type { Metadata } from "next";
import { TwinStars } from "@/components/pages/TwinStars";

export const metadata: Metadata = {
  title: "Twin stars",
  description: "A double star that lives across browser windows. Open a second window and the two stars find each other.",
};

export default function TwinPage() {
  return (
    <main id="top" className="min-h-dvh">
      <TwinStars />
    </main>
  );
}
