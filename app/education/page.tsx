import type { Metadata } from "next";
import { EducationView } from "@/components/views/EducationView";

export const metadata: Metadata = {
  title: "Education | Jan Albireo",
  description:
    "Academic trajectory, certifications, and academic team experience of Jan Albireo, Politeknik Negeri Jakarta.",
};

export default function EducationPage() {
  return <EducationView />;
}
