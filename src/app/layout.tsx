import type { Metadata } from "next";
import "@fontsource-variable/plus-jakarta-sans";
import "./globals.css";
import "./workspace.css";
import { StoreHydrator } from "@/components/providers/StoreHydrator";
import { AppHeader } from "@/components/layout/AppHeader";
import { CorruptDataBanner } from "@/components/layout/CorruptDataBanner";

export const metadata: Metadata = {
  title: "ValueSpot | Indian Markets & Paper Trading",
  description: "Follow NSE end-of-day stock prices and indices, manage your watchlist, and practise trading Indian equities with virtual funds.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-IN" data-scroll-behavior="smooth">
      <body className="antialiased">
        <StoreHydrator />
        <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[80] focus:rounded-lg focus:bg-slate-900 focus:px-3 focus:py-2 focus:text-xs focus:font-medium focus:text-white">Skip to main content</a>
        <div className="app-shell">
          <AppHeader />
          <CorruptDataBanner />
          <main id="main-content">{children}</main>
          <footer className="workspace-footer"><strong>ValueSpot</strong><span>NSE end-of-day market data · Paper trades use virtual funds</span></footer>
        </div>
      </body>
    </html>
  );
}
