# System Architecture

## Market workspace and Supabase extension

The application keeps the paper-market state model documented below and adds two independent data paths. The market API uses dated NSE close reports for research pages. It caches published reports and uses a bundled snapshot when the archive is unavailable. The paper trade ticket and advisor continue to use the simulated data.

When configured, Supabase Auth verifies member email identities and the browser links a stable local paper account to that identity. Supabase Storage authorizes requests with its user JWT. The migration restricts private objects to the authenticated account's UUID prefix. The app stores records under randomized object names. Financial state remains browser-local. See the README for project configuration.



## 1. Architecture Approach
Use a modular, frontend-first layered architecture for the browser demo. All financial calculations, validation rules, and recommendation scoring live in pure TypeScript domain modules completely decoupled from React, Next.js, and browser storage, enabling a future trusted backend swap without rewriting business logic.

## 2. Approved Tech Stack (Phase 1)
- **Framework**: Next.js (App Router) with React and TypeScript (`strict: true`)
- **Styling & UI**: Tailwind CSS + shadcn/ui-style accessible primitives (CVA, `clsx`, `tailwind-merge`, Lucide icons)
- **Charts**: Recharts (with accessible textual summaries / data alternatives)
- **State Management**: Zustand (single authoritative demo account store)
- **Testing & Quality**: Vitest + Testing Library (unit/integration), Playwright (E2E browser journeys), ESLint, TypeScript `tsc --noEmit`

## 3. Logical Layers & Dependency Rules
Dependency direction flows strictly downward:
`app/ (routes)` → `features/ (workflows & feature UI)` + `components/ (shared UI)` → `domain/ (pure business logic)` → `types/ & utils/`

1. **Presentation (`src/app/`, `src/components/`)**: Pages, layouts, navigation shell, reusable UI primitives (buttons, cards, badges, tables, dialogs, form inputs). Zero money arithmetic or direct `localStorage` access.
2. **Feature Workflows (`src/features/{auth,market,trading,portfolio,watchlist,advisor}/`)**: Screen-level orchestration, form handling, Zustand store bindings, and feature-specific components.
3. **Domain (`src/domain/`)**: Pure deterministic functions for money/paise math, order validation, trade execution, weighted-average cost, P&L, limit-order tick evaluation, and AI scoring/chat grounding. **Must not import React, Next.js, `window`, or `localStorage`.**
4. **Data & Persistence (`src/data/`, `src/lib/storage/`)**: Seeded deterministic catalogue (100+ Indian stocks), deterministic chart series generator, Web Crypto PBKDF2 auth helper, and versioned persistence adapter.
5. **Shared (`src/types/`, `src/utils/`)**: Strict domain interfaces, `Result<T, E>` error helpers, `en-IN` currency/date formatters, and input validators.

## 4. Target Source Organization
```text
src/
  app/                  # Next.js App Router pages, layouts, error/not-found boundaries
  components/           # Shared design-system primitives & app shell
  features/
    auth/               # Demo signup, login, logout, profile, route guard
    market/             # Catalogue browsing, search, filter, sort, stock detail
    trading/            # Order ticket, confirmation modal, mock market tick trigger
    portfolio/          # Holdings, P&L summary, sector allocation
    watchlist/          # Multi-watchlist management
    advisor/            # Explainable recommendations, comparison, grounded chat
  domain/               # Pure TypeScript financial, trading, and scoring logic
  data/                 # Deterministic mock stock catalogue & seeded series generator
  lib/                  # Persistence adapter, Web Crypto helper, Zustand store
  types/                # Domain models & Result/Error types
  utils/                # Paise math, formatting, validation helpers
tests/                  # Integration and Playwright E2E test suites
```

## 5. State Ownership & Versioned Persistence
- **Single Source of Truth**: One Zustand store owns `users`, `sessionUserId`, `accounts`, `holdings`, `orders`, `transactions`, `watchlists`, and `marketTick`. No page derives or caches competing balances/holdings.
- **Persistence Adapter**: Stored under versioned key `valuespot:demo:v1` in `localStorage`.
- **Corrupt/Outdated Data Handling**: On hydration, validate schema version and shape with runtime type guards. If data is corrupt or incompatible, fall back safely to a clean initial state and surface a recoverable warning banner rather than crashing.
- **Demo Auth Security**: Passwords are never stored in plaintext; `crypto.subtle` PBKDF2 with a per-user random salt hashes credentials in-browser. UI discloses that browser storage is user-editable and prototype-only.

## 6. Error Handling & Validation Boundaries
- Validate all user inputs (auth forms, order quantities, limit prices, watchlist names) at UI boundaries *and* inside `domain/` functions.
- Domain functions return typed `Result<T, DomainError>` objects (`INSUFFICIENT_CASH`, `INSUFFICIENT_HOLDINGS`, `INVALID_QUANTITY`, `DUPLICATE_ORDER`, `STOCK_NOT_FOUND`, etc.) so invalid trades never partially mutate state.
- Provide route-level `error.tsx` and `not-found.tsx` fallbacks plus empty, loading, and error UI states on every data-driven screen.

## 7. Accessibility Architecture
- Semantic HTML landmarks (`header`, `nav`, `main`, `footer`), skip-to-content link, and logical heading hierarchy.
- Full keyboard navigation and visible focus indicators across menus, tables, tabs, and confirmation dialogs.
- Pair color indicators (green/red) with explicit `+`/`-` signs, directional icons, or text badges.
- Provide screen-reader summaries or tabular data alternatives alongside Recharts visualizations.

## 8. Future Production Backend Boundary
To evolve beyond a client-side demo, replace the `src/lib/storage/` repository adapter with authenticated server API calls backed by:
- Server-side session cookies/JWTs and password hashing (Argon2/bcrypt),
- ACID database transactions for wallet/holdings/orders/ledger updates,
- Server-side authorization checks, rate limiting, and immutable audit logs,
- Licensed market data feeds and regulatory/compliance review.

Pure `src/domain/` rules remain reusable on both client preview and server validation without rewriting financial math.
