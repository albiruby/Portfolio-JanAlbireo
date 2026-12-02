import type { Metadata } from "next";
import { ContactView } from "@/components/views/ContactView";

export const metadata: Metadata = {
  title: "Contact | Jan Albireo",
  description:
    "Contact Jan Albireo for professional collaboration, freelance projects, and interactive digital development.",
};

export default function ContactPage() {
  return <ContactView />;
}
