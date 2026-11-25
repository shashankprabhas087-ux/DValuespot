# Product Requirements Document (PRD)

> ValueSpot is a **demo-only** educational stock-market simulation platform inspired by Groww's clean usability. It involves zero real money, zero brokerage/exchange connectivity, and zero real KYC/Demat onboarding.

## 1. Functional Requirements
- **Demo Authentication & Onboarding**: Sign-up, login, logout, profile view, and one-time ₹1,00,000 virtual cash allocation (`DEMO_ACTIVE` status).
- **Mock Stock Catalogue**: At least 100 deterministic mock Indian equity listings (`NSE` / `BSE` labels) with symbol, company name, sector, simulated quote, previous close, volume, 30-day average volume, optional market cap, 52-week high/low, educational overview, and `MOCK` timestamp.
- **Market Browsing & Details**: Search by symbol or company name, filter by sector/exchange, sort by name/price/day-change %, view top gainers/losers, and inspect stock detail pages with deterministic multi-range sample charts (`1D`, `1W`, `1M`, `1Y`, `5Y`).
- **Simulated Trading Engine**: Market and limit `BUY`/`SELL` orders with whole-number positive quantity validation, cash/holding checks, duplicate-submit protection, weighted-average cost basis (`totalCostPaise` integer truth), ₹0 demo charges, atomic state updates, order cancellation for pending limit orders, and an explicit **"Run mock market tick"** control.
- **Portfolio, Watchlists & Ledger**: Portfolio summary (invested value, current value, unrealized P&L, realized P&L, simulated daily P&L, total return), sector allocation chart, multiple watchlists (create, rename, add/remove stocks), order status filters (`PENDING`, `EXECUTED`, `CANCELLED`, `REJECTED`), and append-only transaction history.
- **Explainable AI Advisor**: Rule-based 0–100 scoring engine with factor breakdowns, risk labels (`LOW`/`MEDIUM`/`HIGH`), data coverage %, caveats, timestamp, side-by-side stock comparison, sector observations, and a strictly data-grounded educational chat assistant.
- **Demo Controls & Disclosures**: Clear `DEMO MODE` / `SIMULATED DATA` indicators on all quotes, balances, charts, and advisor outputs, plus a **Reset Demo Data** action.

## 2. Core User Journeys
1. **Onboarding**: Visitor explores `/` or `/stocks` → clicks *Create Demo Account* (`/signup`) → registers with name, email, password → receives ₹1,00,000 virtual balance once, empty holdings/orders, and default watchlist → lands on `/dashboard`.
2. **Stock Discovery**: User searches or filters `/stocks` → opens `/stocks/[symbol]` → inspects simulated price, `MOCK` timestamp, chart timeframes, metrics, and advisor summary → toggles watchlist membership.
3. **Simulated Market Order**: On `/stocks/[symbol]`, user chooses `BUY`, `MARKET`, enters positive integer quantity → views estimated value and available virtual cash → confirms order → wallet, holding, order (`EXECUTED`), and transaction ledger update atomically.
4. **Simulated Limit Order & Tick**: User places a `LIMIT` order → order is recorded as `PENDING` without altering cash or holdings → user cancels it on `/orders` OR clicks **Run mock market tick** to advance simulated prices deterministically and execute eligible orders once.
5. **Partial/Full Sell & P&L**: User sells part or all of a holding → realized P&L is recorded, cash increases, and zero-quantity holdings are removed.
6. **AI Advisor & Comparison**: User opens `/advisor` → reviews factor scores and caveats → compares two stocks → asks chat assistant about portfolio allocation or catalogue metrics (receiving honest "unavailable" replies for out-of-scope questions).
7. **Persistence & Reset**: Refreshing the browser preserves demo account state via versioned `localStorage`; clicking **Reset Demo Data** restores clean initial state.

## 3. Page Routes & Access Boundaries
| Route | Access | Purpose |
| :--- | :--- | :--- |
| `/` | Public | Product overview, educational demo disclosure, quick links to browse stocks or start demo |
| `/stocks` | Public | Mock stock catalogue with search, sector/exchange filters, sorting, gainers/losers |
| `/stocks/[symbol]` | Public (trade panel prompts login if unauthenticated) | Company overview, simulated quote, sample chart, metrics, watchlist & order panel |
| `/login`, `/signup` | Public (redirects to `/dashboard` if signed in) | Demo authentication and onboarding |
| `/dashboard` | Demo-account gated | Virtual portfolio summary, daily/total P&L, market movers, watchlist preview, recent orders |
| `/portfolio` | Demo-account gated | Holdings table, cost basis, realized/unrealized P&L, sector allocation chart |
| `/watchlist` | Demo-account gated | Create/rename/delete watchlists and manage tracked stocks |
| `/orders` | Demo-account gated | Order book (`PENDING`/`EXECUTED`/`CANCELLED`/`REJECTED`), cancel action, transaction ledger |
| `/advisor` | Demo-account gated | Rule-based stock screener/scores, 2-stock comparison, data-grounded chat |
| `/profile` | Demo-account gated | Demo account status, browser-storage security notice, Reset Demo Data |

## 4. Safe Defaults for Ambiguities
- **Share quantities**: Positive integers (`>= 1`) only; fractional shares are out of scope.
- **Demo fees**: ₹0 (`feesPaise = 0`) unless explicitly configured in a documented fee table.
- **Currency & money math**: All internal calculations use integer paise (`1 INR = 100 paise`); UI formats in Indian numbering (`₹1,00,000.00`) using `en-IN`.
- **Single-browser storage**: Demo auth uses Web Crypto PBKDF2 hashing in-browser; clearly documented as non-authoritative prototype storage.
- **Price updates**: Prices do not auto-tick on background timers or randomize per render; they advance deterministically only via the explicit **Run mock market tick** action.

## 5. Non-Functional Requirements & Out of Scope
- **Non-functional**: Strict TypeScript, modular domain purity, accessible keyboard/screen-reader support, responsive desktop + mobile layout, deterministic tests, zero secrets in code.
- **Out of scope**: Real Demat opening, KYC/PAN/Aadhaar/bank verification, real payments/withdrawals, real exchange feeds/orders, guaranteed investment advice.
