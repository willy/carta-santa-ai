import type { Metadata } from "next";
import { Playfair_Display, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-playfair",
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: "La Correspondencia de Santa",
  description:
    "Escribe tu carta al Polo Norte y recibe al instante una postal navideña personalizada de Santa Claus.",
  openGraph: {
    title: "La Correspondencia de Santa",
    description:
      "Escribe tu carta al Polo Norte y recibe al instante una postal navideña personalizada de Santa Claus.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className={`${playfair.variable} ${plusJakarta.variable}`}>
      <body className="min-h-screen bg-[#FAF7F2] text-[#1C1917] antialiased selection:bg-[#9F1239]/15 selection:text-[#881337]">
        {children}
      </body>
    </html>
  );
}