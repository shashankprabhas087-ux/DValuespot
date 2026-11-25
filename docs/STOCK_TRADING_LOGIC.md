# Stock and Trading Logic

## Data
Use deterministic mock stock records. All quote cards, charts, and market summaries must say SIMULATED DATA or DEMO DATA and show an as-of timestamp. Do not describe local sample values as live prices.

## Market order
For this demo, a market order executes immediately at the current simulated quote at confirmation time. Record the exact simulated execution price.

## Limit order
A limit order remains pending until the deterministic mock quote rule says it is eligible:
- Buy limit: eligible when simulated price is at or below limit price.
- Sell limit: eligible when simulated price is at or above limit price.
For a simple demo, the app may provide a clearly labelled “Run mock market tick” action to evaluate pending orders. Do not imply continuous live monitoring.
Execute once only. Users may cancel pending orders.

## Buy
1. Validate stock, positive whole-number quantity, and account.
2. Compute gross = quantity × execution price.
3. Add configured fees (initial default: zero demo charges).
4. Ensure virtual cash covers total.
5. Deduct cash.
6. Update holding quantity and weighted average cost.
7. Create executed order and transaction record.

## Sell
1. Validate stock, positive whole-number quantity, and account.
2. Ensure available holding quantity is sufficient.
3. Compute gross proceeds and fees.
4. Reduce holding quantity.
5. Credit net proceeds to virtual cash.
6. Calculate realized P&L using weighted-average cost basis.
7. Create executed order and transaction record.
8. Remove zero-quantity holding.

## Weighted average cost
Keep `totalCostPaise` as the exact integer source of truth and derive `averageCostPaise = Math.round(totalCostPaise / quantity)` for display to prevent paise rounding drift.

For a buy:
new total cost = old total cost + buy gross + buy fees
new quantity = old quantity + bought quantity
new display average cost = Math.round(new total cost / new quantity)

For a sell:
- If `sold quantity === old quantity` (full sell): `cost basis removed = old total cost`, `remaining cost basis = 0`, and remove the holding.
- If `sold quantity < old quantity` (partial sell): `cost basis removed = Math.round((old total cost × sold quantity) / old quantity)`, `remaining cost basis = old total cost − cost basis removed`.
realized P&L = net sale proceeds − cost basis removed

## Portfolio values
- Market value = holding quantity × current simulated price.
- Unrealized P&L = market value − remaining cost basis.
- Realized P&L = sum of realized results from sells.
- Daily P&L (simulated day change) = sum across active holdings of `quantity × (current simulated price − previous close price)`.
- Virtual cash = starting allocation + net trade cashflows, with no real deposits or withdrawals.
- Total portfolio value = virtual cash + current market value of holdings.
- Total return = `total portfolio value − starting virtual allocation` (equivalently `unrealized P&L + realized P&L − cumulative fees`, avoiding any double-counting).

## Atomicity
A trade must update wallet, holdings, order, and transaction ledger as one logical operation. If validation fails, no partial state change may occur.

## Rounding
Use integer paise for cash and prices where possible. Document display rounding. Avoid repeated floating-point calculations.
