---
name: portfolio-management
description: Implement virtual wallet, holdings, average cost, portfolio valuation, profit/loss, watchlists, and transaction history. Use when implementing wallet, holdings, portfolio metrics, asset allocation, watchlists, order history, or transaction ledger.
---

# Portfolio Management Skill

## Use when
Implementing wallet, holdings, portfolio metrics, asset allocation, watchlists, order history, or transaction ledger.

## Inspect first
- `docs/DATABASE_SCHEMA.md`
- `docs/STOCK_TRADING_LOGIC.md`
- `.agents/rules/financial-simulation.md`
- Existing portfolio and trading modules

## Procedure
1. Confirm domain types and source-of-truth state.
2. Define wallet and holding invariants.
3. Calculate average buy price from executed buy lots or a documented weighted-average method.
4. Calculate invested value, current value, unrealized P&L, and realized P&L separately.
5. Record each executed trade in an append-only transaction history.
6. Ensure watchlists reference valid stock symbols.
7. Add tests for multiple buys, partial sells, full sells, and price changes.

## Calculation guidance
- Use integer paise for cash amounts where practical.
- Unrealized P&L = current holding value − remaining cost basis.
- Realized P&L must use the documented cost-basis method.
- Do not mix deposits (virtual allocation), trades, and P&L in one number.
- Display rounding rules consistently.

## Avoid
- Deriving holdings independently on multiple pages.
- Updating wallet without updating the ledger.
- Treating pending orders as executed holdings.
- Double-counting realized and unrealized returns.

## Completion checklist
- [ ] Wallet reconciles with transactions
- [ ] Holdings reconcile with executed orders
- [ ] P&L calculations tested
- [ ] Watchlist CRUD works
- [ ] History survives refresh in demo storage
