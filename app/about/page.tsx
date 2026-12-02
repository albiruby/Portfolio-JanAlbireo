import type { Metadata } from "next";
import { AboutView } from "@/components/views/AboutView";

export const metadata: Metadata = {
  title: "About | Jan Albireo",
  description:
    "About Jan Albireo: Teknik Multimedia Digital student at Politeknik Negeri Jakarta, currently on a three-month industry placement at Samsara Group / INFIA Pariwara.",
};

export default function AboutPage() {
  return <AboutView />;
}
