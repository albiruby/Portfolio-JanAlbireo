import type { Metadata } from "next";
import { SkillsView } from "@/components/views/SkillsView";

export const metadata: Metadata = {
  title: "Skills | Jan Albireo",
  description:
    "Technical toolkit: Garmin Connect IQ, Monkey C, React and Next.js, Tailwind CSS, Roblox Studio, Lua, UI/UX, and multimedia design tools.",
};

export default function SkillsPage() {
  return <SkillsView />;
}
