"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  BookOpen,
  BriefcaseBusiness,
  Home,
  LineChart,
  ListOrdered,
  LogIn,
  LogOut,
  Star,
  User,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useValueSpotStore } from "@/lib/store/useValueSpotStore";
import { Badge } from "@/components/ui/badge";

const PUBLIC_NAV = [
  { href: "/", label: "Home", icon: Home },
  { href: "/stocks", label: "Stocks", icon: LineChart },
];

const AUTH_NAV = [
  { href: "/dashboard", label: "Dashboard", icon: BarChart3 },
  { href: "/stocks", label: "Stocks", icon: LineChart },
  { href: "/portfolio", label: "Portfolio", icon: BriefcaseBusiness },
  { href: "/watchlist", label: "Watchlist", icon: Star },
  { href: "/orders", label: "Orders", icon: ListOrdered },
  { href: "/advisor", label: "AI Advisor", icon: BookOpen },
];

export function AppHeader() {
  const pathname = usePathname();
  const sessionUserId = useValueSpotStore((s) => s.sessionUserId);
  const hydrated = useValueSpotStore((s) => s.hydrated);
  const logout = useValueSpotStore((s) => s.logoutDemoUser);
  const isLoggedIn = hydrated && sessionUserId !== null;
  const navItems = isLoggedIn ? AUTH_NAV : PUBLIC_NAV;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4">
        <div className="flex items-center gap-6">
          <Link href={isLoggedIn ? "/dashboard" : "/"} className="flex items-center gap-2">
            <span className="text-lg font-bold tracking-tight text-slate-900">
              Value<span className="text-[var(--vs-accent)]">Spot</span>
            </span>
          </Link>
          <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-emerald-50 text-emerald-700"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
        <div className="flex items-center gap-3">
          <Badge variant="demo" className="hidden sm:inline-flex">DEMO MODE</Badge>
          {hydrated && (
            isLoggedIn ? (
              <div className="flex items-center gap-2">
                <Link
                  href="/profile"
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                    pathname === "/profile"
                      ? "bg-emerald-50 text-emerald-700"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
                  )}
                >
                  <User className="h-4 w-4" />
                  <span className="hidden sm:inline">Profile</span>
                </Link>
                <button
                  type="button"
                  onClick={logout}
                  className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
                >
                  <LogOut className="h-4 w-4" />
                  <span className="hidden sm:inline">Logout</span>
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--vs-accent)] px-4 py-1.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-[var(--vs-accent-hover)]"
              >
                <LogIn className="h-4 w-4" />
                Sign In
              </Link>
            )
          )}
        </div>
      </div>
      {/* Mobile nav */}
      <nav className="flex items-center gap-1 overflow-x-auto border-t border-slate-100 px-4 py-1 md:hidden" aria-label="Mobile navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors",
                isActive
                  ? "bg-emerald-50 text-emerald-700"
                  : "text-slate-500 hover:bg-slate-100 hover:text-slate-900",
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
