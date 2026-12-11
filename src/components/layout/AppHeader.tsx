"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Activity, ArrowUpRight, BarChart3, BriefcaseBusiness, ChevronRight, ClipboardList, FileLock2, FlaskConical, LayoutGrid, LogOut, Menu, Search, Sparkles, Star, X } from "lucide-react";
import { MOCK_STOCK_CATALOGUE } from "@/data/stocks";
import { isCloudPaperId } from "@/lib/account/cloudIdentity";
import { applyCloudUser, getSupabase } from "@/lib/account/supabase";
import { useValueSpotStore } from "@/lib/store/useValueSpotStore";
import { SymbolTile } from "@/components/market/MarketPrimitives";

const NAVIGATION = [
  { label: "Markets", pages: [
    { href: "/", label: "Overview", icon: LayoutGrid },
    { href: "/stocks", label: "Stocks", icon: BarChart3 },
    { href: "/watchlist", label: "Watchlist", icon: Star },
  ] },
  { label: "Workspace", pages: [
    { href: "/dashboard", label: "Paper dashboard", icon: FlaskConical },
    { href: "/portfolio", label: "Portfolio", icon: BriefcaseBusiness },
    { href: "/orders", label: "Orders", icon: ClipboardList },
  ] },
  { label: "Tools", pages: [
    { href: "/advisor", label: "AI Advisor", icon: Sparkles },
    { href: "/documents", label: "Documents", icon: FileLock2 },
  ] },
];

const POPULAR = ["RELIANCE", "TCS", "HDFCBANK", "INFY"];

function isCurrentPath(pathname: string, path: string) {
  return path === "/" ? pathname === "/" : pathname === path || pathname.startsWith(`${path}/`);
}

function StockSearch() {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [query, setQuery] = useState("");
  const term = query.trim().toUpperCase();
  const results = term ? MOCK_STOCK_CATALOGUE.filter((stock) =>
    stock.symbol.includes(term) || stock.companyName.toUpperCase().includes(term),
  ).sort((a, b) => Number(b.symbol === term) - Number(a.symbol === term)).slice(0, 7)
    : POPULAR.flatMap((symbol) => MOCK_STOCK_CATALOGUE.find((stock) => stock.symbol === symbol) ?? []);

  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== "k") return;
      event.preventDefault();
      if (dialog.current?.open) {
        dialog.current.close();
      } else {
        setQuery("");
        dialog.current?.showModal();
        input.current?.focus();
      }
    };
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);

  return (
    <>
      <button ref={trigger} className="shell-search" type="button" onClick={() => {
        setQuery("");
        dialog.current?.showModal();
        input.current?.focus();
      }}>
        <Search size={17} /><span>Search stocks</span><kbd>Ctrl K</kbd>
      </button>
      <dialog ref={dialog} className="search-dialog" aria-label="Search stocks" onClose={() => trigger.current?.focus()} onClick={(event) => {
        if (event.target === event.currentTarget) dialog.current?.close();
      }}>
        <div className="search-panel">
          <form onSubmit={(event) => {
            event.preventDefault();
            if (results[0]) {
              dialog.current?.close();
              router.push(`/stocks/${results[0].symbol}`);
            }
          }}>
            <Search size={20} />
            <input ref={input} value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Search by stock or company" placeholder="Search by stock or company" />
            <button type="button" className="icon-action" aria-label="Close search" onClick={() => dialog.current?.close()}><X size={17} /></button>
          </form>
          <div className="search-results">
            <p>{term ? "Search results" : "Popular stocks"}</p>
            {results.map((stock) => (
              <Link href={`/stocks/${stock.symbol}`} key={stock.id} onClick={() => dialog.current?.close()}>
                <SymbolTile symbol={stock.symbol} /><span><strong>{stock.symbol}</strong><small>{stock.companyName}</small></span><ArrowUpRight size={16} />
              </Link>
            ))}
            {results.length === 0 && <p role="status">No matching stocks.</p>}
          </div>
        </div>
      </dialog>
    </>
  );
}

export function AppHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const session = useValueSpotStore((s) => s.sessionUserId);
  const user = useValueSpotStore((s) => s.users.find((person) => person.id === s.sessionUserId));
  const logout = useValueSpotStore((s) => s.logoutDemoUser);
  const [showMenu, setShowMenu] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  async function signOut() {
    setLogoutError("");
    try {
      const client = isCloudPaperId(session) ? getSupabase() : null;
      if (client) {
        const { error } = await client.auth.signOut({ scope: "local" });
        if (error) throw error;
        applyCloudUser(null);
      }
      logout();
      router.push("/");
    } catch {
      setLogoutError("Sign-out didn’t finish. Try again.");
    }
  }

  return (
    <>
      {showMenu && <button type="button" className="shell-scrim" aria-label="Close navigation" onClick={() => setShowMenu(false)} />}
      <aside id="workspace-navigation" className={`shell-sidebar ${showMenu ? "sidebar-open" : ""}`}>
        <Link href="/" className="shell-brand" onClick={() => setShowMenu(false)}>
          <span className="brand-mark"><Activity size={23} strokeWidth={2.6} /></span>
          <span>Value<span>Spot</span></span>
        </Link>
        <nav aria-label="Main navigation">
          {NAVIGATION.map((group) => (
            <div className="nav-group" key={group.label}>
              <p>{group.label}</p>
              {group.pages.map(({ href, label, icon: Icon }) => (
                <Link key={href} href={href} aria-current={isCurrentPath(pathname, href) ? "page" : undefined} onClick={() => setShowMenu(false)}>
                  <Icon size={18} strokeWidth={1.75} /><span>{label}</span>{isCurrentPath(pathname, href) && <ChevronRight className="nav-chevron" size={14} />}
                </Link>
              ))}
            </div>
          ))}
        </nav>
        <Link href={session ? "/dashboard" : "/signup"} className="sidebar-mode" onClick={() => setShowMenu(false)}>
          <span className="mode-mark"><FlaskConical size={17} /></span>
          <span><strong>Paper trading</strong><small>Virtual funds only</small></span>
          <ArrowUpRight size={13} />
        </Link>
      </aside>
      <header className="shell-topbar">
        <div className="topbar-left">
          <button type="button" className="mobile-menu icon-action" aria-label={showMenu ? "Close navigation" : "Open navigation"} aria-controls="workspace-navigation" aria-expanded={showMenu} onClick={() => setShowMenu(!showMenu)}>{showMenu ? <X size={20} /> : <Menu size={20} />}</button>
          <StockSearch />
        </div>
        <div className="topbar-account">
          {session ? (
            <>
              <Link href="/profile" className="shell-profile"><span>{user?.fullName[0]?.toUpperCase() ?? "V"}</span><strong>{user?.fullName ?? "Profile"}</strong></Link>
              <button type="button" onClick={() => void signOut()} className="icon-action" aria-label="Logout" title="Log out"><LogOut size={17} /></button>
              {logoutError && <p className="logout-error" role="alert">{logoutError}</p>}
            </>
          ) : (
            <><Link href="/login" className="shell-signin">Sign in</Link><Link href="/signup" className="shell-primary">Create account <ArrowUpRight size={14} /></Link></>
          )}
        </div>
      </header>
    </>
  );
}
