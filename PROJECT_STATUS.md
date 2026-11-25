# ValueSpot — Project Status

> Update this file at the end of every development phase. Only mark items complete after implementation and verification.

## Current phase
Phase 9 complete — Full educational stock-market simulation built, verified with lint, strict TypeScript typecheck, Vitest unit/integration tests, production Next.js build, and Playwright Chromium E2E tests.

## Product scope
Demo-only stock market simulation. No real brokerage, real Demat account, or real-money transactions.

## Phase checklist
- [x] 0. Inspect workspace and establish harness files
- [x] 1. Product requirements and architecture
- [x] 2. Design system and application shell
- [x] 3. Mock stock catalogue and market browsing
- [x] 4. Demo authentication and simulated account
- [x] 5. Trading engine and order lifecycle
- [x] 6. Portfolio, watchlists, and history
- [x] 7. AI stock advisor and educational chat
- [x] 8. QA, accessibility, security review, and tests
- [x] 9. Final polish, documentation, and demo walkthrough

## Decisions
- Product name: ValueSpot
- Reference: Groww (inspiration for usability only)
- Approved stack: Next.js 16 App Router, React 19, TypeScript (strict), Tailwind CSS v4, shadcn/ui conventions, Recharts, Lucide icons, Zustand, Vitest, Playwright
- Initial market universe: 105 Indian equities across 10 sectors, with NSE/BSE labels in mock data
- Initial virtual balance: ₹1,00,000 (`10,000,000` paise)
- Initial data source: local mock/sample data (deterministic seeded chart series across `1D`, `1W`, `1M`, `1Y`, `5Y`)
- Trading: simulated only; `totalCostPaise` is integer source of truth to prevent paise rounding drift; ₹0 demo charges
- Auth & route model: public `/`, `/stocks`, `/stocks/[symbol]`; demo-account-gated `/dashboard`, `/portfolio`, `/orders`, `/watchlist`, `/advisor`, `/profile` using Web Crypto PBKDF2 in browser `localStorage`

## Verification summary (latest run)
- `npm.cmd run lint` — ESLint passed with 0 errors and 0 warnings.
- `npm.cmd run typecheck` — TypeScript `tsc --noEmit` passed with 0 errors.
- `npm.cmd test` — Vitest passed all 9 test suites (23 tests across domain math, trading invariants, portfolio valuation, market ticks, advisor scoring/grounding, auth validation, price series determinism, persistence corruption recovery, and store integration).
- `npm.cmd run build` — Next.js production build succeeded cleanly across all 12 routes.
- `npm.cmd run test:e2e` — Playwright Chromium E2E tests passed (covering landing, auth guard, signup, stock search/chart/watchlist, market buy, limit order + cancel, limit execution via mock tick, partial sell, portfolio/sector allocation, orders/transactions ledger, AI advisor compare & unavailable-metric guard, persistence across reload, corrupt storage banner, 404 page, and demo data reset).

## Known limitations
- No verified real-time market feed; quotes and mock ticks are deterministic local simulations.
- No real brokerage, KYC, or Demat integration; virtual funds only.
- AI advisor uses transparent rule-based scoring and strictly local data grounding rather than an external LLM or financial data feed.
- Browser-only `localStorage` persistence and prototype Web Crypto PBKDF2 authentication can be inspected/modified by the user and are not production multi-user security.
- `git` CLI is not installed in this environment (installation failed due to administrator elevation requirement); `.gitignore` is prepared, while git repository initialization remains pending `git` availability.
