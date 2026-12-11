# ValueSpot

ValueSpot is an Indian equities research and paper-trading workspace. The market pages show published NSE closing prices. The simulator starts each account with ₹1,00,000 in virtual cash.

## What’s included

| Area | Routes | Features |
| --- | --- | --- |
| Market overview | `/` | Four NSE indices, interactive charts, market breadth, gainers, losers, most active stocks, and a watchlist preview |
| Stock research | `/stocks`, `/stocks/[symbol]` | Searchable NSE catalogue, sector filtering, sorting, price history, volume, and daily high, low, and open |
| Paper trading | `/dashboard`, `/stocks/paper`, `/orders` | 105 simulated equities, market and limit orders, a deterministic mock tick, cancellations, and a transaction ledger |
| Portfolio | `/portfolio`, `/watchlist` | Virtual holdings, weighted cost basis, realized and unrealized P&L, sector allocation, and multiple watchlists |
| AI Advisor | `/advisor` | Rule-based educational scoring, factor breakdowns, stock comparisons, and a data-grounded chat |
| Accounts | `/signup`, `/login`, `/profile`, `/documents` | Supabase email authentication and a private document vault, with a browser-only demo when Supabase is unconfigured |

Paper orders use the simulation price shown on the order ticket. Portfolio values, orders, watchlists, and advisor scores use the paper market. ValueSpot has no broker execution, Demat opening, or identity verification.

## Run locally

Requires Node.js 20+ and npm.

```sh
npm ci
npm run dev
```

Open `http://localhost:3000`. Use **Create account** to get started. With Supabase configured, choose **Use browser demo** to practise with a local account. To serve the production build, run `npm run build` and then `npm start`.

## Supabase setup

Account authentication and document storage use Supabase Auth and Storage. Paper orders and balances remain in each browser.

1. Copy `.env.example` to `.env.local`. Enter the project URL and publishable key from the project's **Connect** panel. These variables are compiled into the browser build.
2. Apply `supabase/migrations/202612110001_private_documents.sql` in the project SQL editor or through the linked Supabase migration workflow. The migration creates the private `account-documents` bucket, caps files at 5 MB, and allows each authenticated user to read, upload, and delete files only within their own account prefix.
3. In **Authentication → URL Configuration**, add `<your-app-origin>/documents` to the allowed redirect URLs. Enable email confirmation for email signup and configure a mail provider for delivery to your users.
4. Restart development or rebuild production. Create an account, confirm the email, then open **Documents**. Verify upload, download, and deletion with a sample PDF, JPEG, or PNG.

The vault assigns randomized object names and discards original file names. It uses the signed-in user's session to request files directly from the private bucket. Never place a database password or a service-role key in `.env.local` for this app.

## Market data

`/api/market` reads recent NSE daily index and equity reports, caches results, and falls back to the included dated snapshot if an archive report is unavailable. The snapshot covers four indices and 102 NSE-listed catalogue equities as of 11 December 2026. The browser displays the corresponding data dates. Each report supplies end-of-day data and publishes after the market session. Stocks outside the archive coverage remain in the clearly marked paper catalogue.

Regenerate the offline history with:

```sh
python3 scripts/refresh-market-snapshot.py
```

Archive sources are the NSE daily [index closing reports](https://archives.nseindia.com/content/indices/ind_close_all_11122026.csv) and [equity delivery reports](https://archives.nseindia.com/products/content/sec_bhavdata_full_11122026.csv).

## Verification

```sh
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

The browser suite starts an isolated demo server for the paper-trading journeys. Set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` to use an installed Chromium binary. The developer docs in `docs/` describe the simulator, calculations, scoring, and test strategy.
