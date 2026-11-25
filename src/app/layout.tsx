import type { Metadata } from "next";
import "./globals.css";
import { StoreHydrator } from "@/components/providers/StoreHydrator";
import { AppHeader } from "@/components/layout/AppHeader";
import { CorruptDataBanner } from "@/components/layout/CorruptDataBanner";

export const metadata: Metadata = {
  title: "ValueSpot — Simulated Stock Market Learning Platform",
  description:
    "Educational Indian stock market simulation demo with virtual funds and explainable analysis.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">
        <StoreHydrator />
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-slate-900 focus:px-3 focus:py-2 focus:text-xs focus:font-medium focus:text-white"
        >
          Skip to main content
        </a>
        <div className="flex min-h-screen flex-col">
          <AppHeader />
          <CorruptDataBanner />
          <main id="main-content" className="flex-1">{children}</main>
          <footer className="border-t border-slate-200 bg-white px-4 py-4 text-center text-xs text-slate-400">
            ValueSpot — Educational demo only. Not a brokerage. No real
            money involved. All data is simulated.
          </footer>
        </div>
      </body>
    </html>
  );
}
