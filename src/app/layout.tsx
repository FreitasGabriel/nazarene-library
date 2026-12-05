import type { Metadata } from "next";
import { Lato } from "next/font/google";
import "./globals.css";

const lato = Lato({
  subsets: ["latin"],
  weight: ["300", "400", "700", "900"],
  variable: "--font-lato",
});

export const metadata: Metadata = {
  title: "Nazarene Library",
  description: "Estudos de teologia na tradição da Igreja do Nazareno",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR" className={lato.variable}>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
