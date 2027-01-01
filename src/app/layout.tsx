import type { Metadata } from "next";
import {
  Plus_Jakarta_Sans,
  Caveat,
  Geist_Mono,
  Playfair_Display,
} from "next/font/google";
import "./globals.css";
import CopyrightWatermark from "@/components/CopyrightWatermark";

const jakartaSans = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const playfairDisplay = Playfair_Display({
  variable: "--font-editorial",
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  style: ["normal", "italic"],
});

const caveat = Caveat({
  variable: "--font-caveat",
  subsets: ["latin"],
  weight: ["500", "600"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Anniversary ke-20 Serikat Buruh Garteks | Portal Resmi Acara",
  description:
    "Portal informasi resmi perayaan Anniversary ke-20 Tahun Serikat Buruh Garteks: Venue Pantai & Alam, Susunan Acara, Bagan Panitia, Doorprize, dan Angket Peserta.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${jakartaSans.variable} ${playfairDisplay.variable} ${caveat.variable} ${geistMono.variable} h-full scroll-smooth antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#FDFBF7] text-[#17252A] font-sans">
        <div className="flex-1">{children}</div>
        <CopyrightWatermark />
      </body>
    </html>
  );
}
