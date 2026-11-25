# Prompt 05 — Simulated Trading Engine

Read the stock-market-engine and portfolio-management skills, financial-simulation rule, and `docs/STOCK_TRADING_LOGIC.md`.

Implement centralized, testable trading domain logic:
- Market buy and sell.
- Limit buy and sell with deterministic eligibility.
- Pending, executed, cancelled, and rejected states.
- Positive integer quantity validation.
- Insufficient cash and insufficient holdings validation.
- Weighted-average cost.
- Realized and unrealized P&L.
- Virtual wallet and append-only transaction ledger.
- Duplicate execution protection.

Use integer paise or decimal-safe calculations. A failed trade must not partially mutate state. Pending orders must not affect holdings or cash until executed. Provide a clear demo order confirmation UI and show simulated execution pricing.

Write comprehensive unit and integration tests before marking complete. Update docs/status.
