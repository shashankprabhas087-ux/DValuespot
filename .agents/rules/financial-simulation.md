---
trigger: model_decision
description: Apply whenever implementing prices, orders, wallet, holdings, portfolio, returns, fees, or financial calculations.
---

# Financial Simulation Rule

- Keep order execution and portfolio valuation simulated. Market research may read published market reports.
- Label mock data and real market data with their respective sources.
- Enforce positive quantities and valid stock symbols.
- Reject buys above available virtual cash and sells above available holdings.
- Ensure completed trades update wallet, holdings, orders, and transaction ledger atomically within the app's state model.
- Prevent duplicate order execution.
- Define market and limit order behavior in `docs/STOCK_TRADING_LOGIC.md`.
- Use decimal-safe money calculations; prefer integer paise.
- Test average price, cash balance, realized P&L, unrealized P&L, and edge cases.
- Never promise returns or imply that the simulation predicts future market performance.
