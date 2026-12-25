import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans, IBM_Plex_Serif } from "next/font/google";
import { Shell } from "@/components/shell";
import "./globals.css";

// latin-ext carries the ₹ sign.
const sans = IBM_Plex_Sans({ variable: "--font-plex-sans", subsets: ["latin", "latin-ext"], weight: ["400", "500", "600"], display: "swap" });
const serif = IBM_Plex_Serif({ variable: "--font-plex-serif", subsets: ["latin"], weight: ["500"], display: "swap" });

export const metadata: Metadata = {
  title: { default: "ProcWing", template: "%s · ProcWing" },
  description: "The agent pencils it in. Meera inks it. A clickable mockup of an accounts receivable agent.",
  robots: { index: false },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#ffffff", viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${serif.variable}`}>
      <body><Shell>{children}</Shell></body>
    </html>
  );
}
