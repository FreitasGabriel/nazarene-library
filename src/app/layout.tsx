import type { Metadata } from "next";
import { Jost, Lato } from "next/font/google";
import "./globals.css";

const lato = Lato({
  subsets: ["latin"],
  weight: ["400", "700"],
  style: ["normal", "italic"],
  variable: "--font-lato",
});

// Substitui a Brandon Grotesque do Manual da Marca, que é paga.
const jost = Jost({
  subsets: ["latin"],
  variable: "--font-jost",
});

export const metadata: Metadata = {
  title: "Nazarene Library",
  description: "Estudos de teologia na tradição da Igreja do Nazareno",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR" className={`${lato.variable} ${jost.variable}`}>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
