import type { Metadata } from "next";
import { VT323 } from "next/font/google";
import "./globals.css";

const pixel = VT323({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-pixel",
  display: "swap",
});

export const metadata: Metadata = {
  title: "ttyl — talk to your future self",
  description: "Send a voice note, image, or letter to your future self.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={pixel.variable}>
      <body className="min-h-screen bg-ink text-bone">{children}</body>
    </html>
  );
}
