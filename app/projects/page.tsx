import type { Metadata } from "next";
import { ProjectsView } from "@/components/views/ProjectsView";

export const metadata: Metadata = {
  title: "Work | Jan Albireo",
  description:
    "Selected projects by Jan Albireo: Garmin Connect IQ watch faces and apps, Roblox interactive media, web platforms, Android apps, and multimedia production.",
};

export default async function ProjectsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const { page } = await searchParams;
  const parsed = Number.parseInt(page ?? "1", 10);

  return <ProjectsView page={Number.isFinite(parsed) ? parsed : 1} />;
}
