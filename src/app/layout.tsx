import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Doto, Martian_Mono } from "next/font/google";
import { SmoothScroll } from "@/components/SmoothScroll";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import { HalftoneCursor } from "@/components/fx/HalftoneCursor";
import { PageTransition } from "@/components/fx/PageTransition";
import { TabTitle } from "@/components/TabTitle";
import "./globals.css";

// Type made of points of light: Doto (dot matrix) for display, like the stars,
// the halftone portrait and the dithered cards. Bricolage for reading, Martian Mono for data.
const display = Doto({ variable: "--font-dot", subsets: ["latin"], axes: ["ROND"] });
const body = Bricolage_Grotesque({ variable: "--font-body", subsets: ["latin"], axes: ["opsz", "wdth"] });
const mono = Martian_Mono({ variable: "--font-data", subsets: ["latin"], axes: ["wdth"] });

export const metadata: Metadata = {
  title: { default: "Albireo: websites, watch faces, worlds", template: "%s | Albireo" },
  description:
    "Portfolio of Jan Albireo. Websites, Garmin Connect IQ watch faces and apps, Blender 3D worlds and games.",
};

export const viewport: Viewport = {
  themeColor: "#07080b",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${mono.variable}`}>
      <body className="min-h-dvh overflow-x-clip">
        <SmoothScroll />
        <Nav />
        {children}
        <Footer />
        <div className="grain" aria-hidden />
        <HalftoneCursor />
        <PageTransition />
        <TabTitle />
      </body>
    </html>
  );
}
