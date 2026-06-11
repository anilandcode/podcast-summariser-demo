import type { Metadata } from "next";
import { Space_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";

const spaceMono = Space_Mono({
  variable: "--font-space-mono",
  subsets: ["latin"],
  weight: ["400", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://podcast-summariser-demo.vercel.app"),
  title: "Podcast Summariser - Chapters, speakers, quote cards",
  description: "Paste a podcast RSS feed, transcribe episodes with speakers, and generate chapters plus share-ready quote-card PNGs.",
  openGraph: {
    title: "Podcast Summariser",
    description: "A podcast workspace for chapters, transcripts, speakers, and quote cards.",
    images: ["/generated/hero-media-collage.png"],
  },
  twitter: {
    card: "summary_large_image",
    title: "Podcast Summariser Studio",
    description: "Paste a podcast feed and turn episodes into chapters, transcripts, and quote-card PNGs.",
    images: ["/generated/hero-media-collage.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${spaceMono.variable} h-full`} suppressHydrationWarning>
      <body className="min-h-full flex flex-col antialiased">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
