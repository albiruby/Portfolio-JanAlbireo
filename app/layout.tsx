import type { Metadata } from "next";
import { Montserrat, Pixelify_Sans, Plus_Jakarta_Sans, Roboto_Mono } from "next/font/google";
import "./globals.css";
import { AppProviders } from "@/components/Providers";

// Plus Jakarta Sans: body text.
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--nf-body", display: "swap" });
// Montserrat: headings and display titles; italic carries the <em> accent words.
const montserrat = Montserrat({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--nf-display",
  display: "swap",
});
// Pixelify Sans: the bitmap voice for numbers, clock and seal, matching the 1-bit icons.
const pixel = Pixelify_Sans({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--nf-pixel",
  display: "swap",
});
// Roboto Mono: catalogue-style meta labels.
const robotoMono = Roboto_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--nf-mono",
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
        className={`${jakarta.variable} ${montserrat.variable} ${robotoMono.variable} ${pixel.variable} min-h-screen w-full overflow-x-clip bg-paper font-sans text-ink antialiased`}
        suppressHydrationWarning
      >
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
