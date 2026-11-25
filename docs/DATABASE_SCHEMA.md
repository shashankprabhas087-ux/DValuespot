# Data Model / Schema

Use TypeScript domain types and validate persisted data when loading it.

## User
- id: string
- fullName: string
- email: string
- passwordHash: string (PBKDF2/SHA-256 derived via Web Crypto in prototype; never plaintext)
- passwordSalt: string
- createdAt: ISO string

## DemoAccount
- id: string
- userId: string
- status: `DEMO_ACTIVE`
- virtualCashPaise: integer
- createdAt: ISO string

## Stock
- id: string
- symbol: string
- companyName: string
- exchange: `NSE` | `BSE`
- sector: string
- overview: string (short educational company summary)
- simulatedPricePaise: integer
- previousClosePaise: integer
- volume: integer
- averageVolume30d: integer | null (for relative volume scoring)
- marketCapPaise: integer or documented nullable value
- week52HighPaise: integer
- week52LowPaise: integer
- dataLabel: `MOCK`
- updatedAt: ISO string

## PricePoint (Mock Chart Series)
- stockId: string
- timeframe: `1D` | `1W` | `1M` | `1Y` | `5Y`
- timestamp: ISO string
- closePaise: integer
- volume: integer | null

> Generate chart series deterministically from seeded mock parameters so bundle size stays compact and tests remain repeatable.

## Holding
- stockId: string
- quantity: positive integer
- averageCostPaise: integer
- totalCostPaise: integer

## Order
- id: string
- stockId: string
- side: `BUY` | `SELL`
- orderType: `MARKET` | `LIMIT`
- quantity: positive integer
- limitPricePaise: integer or null
- executedPricePaise: integer or null
- status: `PENDING` | `EXECUTED` | `CANCELLED` | `REJECTED`
- createdAt: ISO string
- executedAt: ISO string or null

## Transaction
- id: string
- orderId: string
- stockId: string
- side: `BUY` | `SELL`
- quantity: positive integer
- pricePaise: integer
- grossAmountPaise: integer
- feesPaise: integer
- realizedPnlPaise: integer or null (`null` for `BUY`, exact realized P&L in paise for `SELL`)
- createdAt: ISO string

## Watchlist
- id: string
- name: string
- stockIds: string[]
- createdAt: ISO string

## Recommendation
- stockId: string
- score: integer 0–100
- category: `Positive outlook` | `Neutral outlook` | `Watchlist candidate`
- riskLevel: `LOW` | `MEDIUM` | `HIGH`
- dataCoveragePct: integer 0–100
- factors: array of `{ name: string; weight: number; normalizedScore: number | null; contribution: number; available: boolean; explanation: string }`
- caveats: string[]
- generatedAt: ISO string

## MarketTickState
- tickCount: integer (starts at `0`)
- lastTickAt: ISO string
- quoteOverrides: Record<string, `{ simulatedPricePaise: integer; previousClosePaise: integer; volume: integer; updatedAt: ISO string }`>

## AdvisorChatMessage
- id: string
- role: `user` | `assistant`
- content: string
- referencedStockIds: string[]
- createdAt: ISO string

## PersistedAppState
- schemaVersion: `1`
- users: User[]
- sessionUserId: string | null
- accounts: DemoAccount[]
- holdings: Record<string, Holding[]> (keyed by `accountId`)
- orders: Record<string, Order[]> (keyed by `accountId`)
- transactions: Record<string, Transaction[]> (keyed by `accountId`)
- watchlists: Record<string, Watchlist[]> (keyed by `accountId`)
- marketTick: MarketTickState

## Invariants
- All IDs are unique.
- Money values use integer paise.
- `Holding.totalCostPaise` is the exact integer source of truth; `averageCostPaise` is derived/rounded for display (`Math.round(totalCostPaise / quantity)`) to prevent paise rounding drift on partial/full sells.
- Quantity is a positive integer.
- Holdings only represent executed trades.
- Pending orders do not alter wallet or holdings.
- Transaction rows are created only for executed orders.
