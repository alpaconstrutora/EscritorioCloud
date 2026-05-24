import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Escritório Cloud — Gestão empresarial para PJs",
  description:
    "Centralize correspondências, documentos, tarefas e assistência inteligente em uma única plataforma para sua empresa.",
  keywords: ["escritório virtual", "gestão empresarial", "MEI", "PJ", "documentos", "correspondências"],
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#068463",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" className={inter.variable} suppressHydrationWarning>
      <body className="min-h-dvh bg-surface-50 text-surface-900 antialiased" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
