# ValueSpot — Educational Stock Market Simulation

ValueSpot is an educational, AI-assisted Indian stock market simulation web application inspired by the approachable user experience of Groww.

> **IMPORTANT DEMO DISCLAIMER:** ValueSpot is a **browser-only educational simulation**, not a brokerage or financial advisor.
> - No real Demat account opening, KYC, PAN, Aadhaar, or bank credentials.
> - No real-money deposits, payments, withdrawals, or exchange/broker connectivity.
> - All stock quotes, charts, ticks, virtual balances (₹1,00,000 initial demo allocation), orders, and AI advisor scores are **mock / simulated data**.
> - Client-side `localStorage` data and prototype Web Crypto PBKDF2 authentication can be edited by the user and are not production security.

## Implemented Features

- **Design System & Application Shell:** Responsive desktop/mobile navigation, consistent financial movement indicators (green/red + icons), accessible dialogs, skip-to-content link, loading skeletons, and `not-found` / `error` boundaries.
- **Mock Stock Catalogue (`/stocks`, `/stocks/[symbol]`):** 105 deterministic Indian equities across 10 sectors (NSE/BSE labels), search, sector/exchange filters, keyboard-accessible column sorting, top gainers/losers, and interactive Recharts price history across 5 timeframes (`1D`, `1W`, `1M`, `1Y`, `5Y`).
- **Demo Authentication & Account (`/signup`, `/login`, `/profile`):** Client-side registration and sign-in hashed with Web Crypto PBKDF2-SHA256, automatic ₹1,00,000.00 virtual wallet initialization, route guarding (`AuthGuard`), and full demo reset dialog.
- **Simulated Trading Engine (`/stocks/[symbol]`, `/orders`):**
  - Market orders (instant simulated execution at current mock price, ₹0 demo fees).
  - Limit orders (remain `PENDING` until eligible on **Run Mock Tick**, or cancelled by the user).
  - Atomic updates across wallet, holdings, orders, and transaction ledger with duplicate-request guards (`clientRequestId`).
  - Integer paise math with `totalCostPaise` as the exact source of truth for weighted-average cost and proportional partial/full sell realized P&L.
- **Portfolio & Watchlists (`/dashboard`, `/portfolio`, `/watchlist`):** Real-time simulated portfolio valuation, daily P&L, unrealized/realized P&L, sector allocation Recharts donut chart, and multi-watchlist CRUD.
- **Explainable AI Stock Advisor (`/advisor`):** Transparent 4-factor rule-based scoring (`1M Price Momentum 30%`, `Relative Volume 20%`, `Volatility Stability 25%`, `Sector Relative Strength 25%`), data-coverage reduction on missing inputs (never fabricated), sector observations, 2-stock comparison, and a strictly data-grounded educational chat assistant.

## Getting Started

Prerequisites: Node.js 20+ (verified on Node v24.21.0, npm 11.19.0).

```bash
# 1. Install dependencies
npm install

# 2. Start development server
npm run dev
```

*(Note on Windows PowerShell with strict execution policies: use `npm.cmd` instead of `npm`.)*

Open `http://localhost:3000`.

## Available Scripts

| Script | Description |
| :--- | :--- |
| `npm run dev` | Start Next.js development server |
| `npm run build` | Build optimized production bundle |
| `npm run start` | Serve production build |
| `npm run lint` | Run ESLint across repository |
| `npm run typecheck` | Run TypeScript strict type checking (`tsc --noEmit`) |
| `npm run test` | Run Vitest unit and integration test suites |
| `npm run test:e2e` | Run Playwright end-to-end Chromium suite |

## Demo Walkthrough

1. Visit `/` and click **Create Demo Account** (`/signup`) to receive ₹1,00,000.00 virtual cash.
2. Browse 105 mock Indian equities on `/stocks`, filter by sector or search `"TCS"`, and open `/stocks/TCS`.
3. Inspect the deterministic price chart (`1D`–`5Y`), key metrics, and **AI Advisor Snapshot**, and add the stock to **My Watchlist**.
4. Place a **Market Buy** order and inspect `/orders` (Order Book & Transaction Ledger) and `/portfolio` (Holdings & Sector Allocation).
5. Place a **Limit Order** and trigger **Run Mock Tick** from `/dashboard`, or cancel a pending order in `/orders`.
6. Place a **Partial Sell** on `/stocks/TCS` and verify Realized P&L updates accurately.
7. Open `/advisor` to inspect top heuristic rankings, compare two symbols (`TCS` vs `INFY`), and query the grounded educational chat.

## Architecture Overview

- `src/types/`: Strict TypeScript domain contracts (`domain.ts`, `common.ts`).
- `src/data/`: Deterministic mock equity catalogue (`105` stocks) and seeded price-series generator.
- `src/domain/`: Pure, React-free domain modules (`market.ts`, `auth.ts`, `trading.ts`, `portfolio.ts`, `advisor.ts`).
- `src/lib/`: Client persistence & corruption recovery (`persistence.ts`), Web Crypto PBKDF2 hashing (`passwordHash.ts`), and Zustand store (`useValueSpotStore.ts`).
- `src/components/`: Reusable UI primitives (`ui/`), app header & corruption banner (`layout/`), and `AuthGuard`.
- `src/app/`: Next.js App Router pages, `not-found.tsx`, and `error.tsx`.
- `docs/`: Architecture, database schema, trading rules, AI scoring methodology, UI guidelines, and testing strategy.
