import type { Metadata } from "next";
import { Geist, IBM_Plex_Mono, Instrument_Serif } from "next/font/google";
import "./globals.css";
import { AppProviders } from "@/components/Providers";

const geist = Geist({ subsets: ["latin"], variable: "--font-body", display: "swap" });
const serif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-serif",
  display: "swap",
});
const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-code",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://portfolio-jan-albireo.vercel.app"),
  title: "Jan Albireo Portfolio | Interactive Media & Digital Multimedia",
  description:
    "Portfolio of Jan Albireo, Teknik Multimedia Digital student at Politeknik Negeri Jakarta. Project-based experience in interactive media, Garmin Connect IQ apps, Roblox development, UI/UX, and Next.js web platforms.",
  openGraph: {
    title: "Jan Albireo Portfolio | Interactive Media & Digital Multimedia",
    description:
      "Project-based experience in interactive media, Garmin Connect IQ apps, Roblox development, UI/UX, and Next.js web platforms.",
    url: "/",
    siteName: "Jan Albireo Portfolio",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "Jan Albireo, Interactive Media & Digital Multimedia Portfolio",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Jan Albireo Portfolio | Interactive Media & Digital Multimedia",
    description:
      "Project-based experience in interactive media, Garmin Connect IQ apps, Roblox development, UI/UX, and Next.js web platforms.",
    images: ["/og-image.png"],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="w-full overflow-x-clip scroll-smooth" suppressHydrationWarning>
      <body
        className={`${geist.variable} ${serif.variable} ${plexMono.variable} min-h-screen w-full overflow-x-clip bg-paper font-sans text-ink antialiased`}
        suppressHydrationWarning
      >
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
