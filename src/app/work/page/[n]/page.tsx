import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { WorkIndex } from "@/components/pages/WorkIndex";
import { PAGE_COUNT } from "@/data/projects";

// No shared shell to show first: the number picks the frames, the redirect and the 404.
// Every page is prerendered, and PageTransition covers the screen until it arrives.
export const instant = false;

export function generateStaticParams() {
  return Array.from({ length: PAGE_COUNT - 1 }, (_, i) => ({ n: String(i + 2) }));
}

export async function generateMetadata({ params }: PageProps<"/work/page/[n]">): Promise<Metadata> {
  const { n } = await params;
  return { title: `Work, page ${n}` };
}

export default async function WorkPagedPage({ params }: PageProps<"/work/page/[n]">) {
  const { n } = await params;
  const page = Number(n);
  if (page === 1) redirect("/work");
  if (!Number.isInteger(page) || page < 1 || page > PAGE_COUNT) notFound();
  return <WorkIndex page={page} />;
}
