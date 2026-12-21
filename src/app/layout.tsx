import type { Metadata } from "next";
import { Manrope, Rubik_Mono_One } from "next/font/google";
import "./globals.css";

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin", "cyrillic"],
});

const rubik = Rubik_Mono_One({
  weight: "400",
  variable: "--font-rubik",
  subsets: ["latin", "cyrillic"],
});

export const metadata: Metadata = {
  title: "RebootGrief — Minecraft сервер",
  description: "Лучший сервер выживания. Заходи, строй, сражайся и доминируй.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru" className={`${manrope.variable} ${rubik.variable}`}>
      <body>{children}</body>
    </html>
  );
}
