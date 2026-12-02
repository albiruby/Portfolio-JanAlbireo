import type { Metadata } from "next";
import { Inter, Montserrat, Red_Hat_Display, Roboto_Mono } from "next/font/google";
import "./globals.css";
import { AppProviders } from "@/components/Providers";

const inter = Inter({ subsets: ["latin"], variable: "--font-body", display: "swap" });
const redHat = Red_Hat_Display({ subsets: ["latin"], variable: "--font-display", display: "swap" });
const montserrat = Montserrat({ subsets: ["latin"], variable: "--font-label", display: "swap" });
const robotoMono = Roboto_Mono({ subsets: ["latin"], variable: "--font-mono", display: "swap" });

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
    <html lang="en" className="w-full overflow-x-hidden scroll-smooth" suppressHydrationWarning>
      <body
        className={`${inter.variable} ${redHat.variable} ${montserrat.variable} ${robotoMono.variable} min-h-screen w-full overflow-x-hidden bg-paper font-sans text-ink antialiased`}
        suppressHydrationWarning
      >
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
