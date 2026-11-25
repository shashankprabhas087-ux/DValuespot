# Testing Strategy

## Unit tests
- Money formatting and arithmetic.
- Buy/sell validation.
- Weighted average cost.
- Realized and unrealized P&L.
- Limit-order eligibility.
- Recommendation scoring and missing data.
- Stock search, filters, and sorting.

## Integration tests
- Buy updates wallet, holding, order, and transaction.
- Sell updates wallet, holding, order, and realized P&L.
- Invalid trade changes no state.
- Pending limit order does not change wallet/holdings.
- Executed limit order updates all ledgers once.
- Persistence restores valid demo state.
- Corrupt persistence is handled safely.

## End-to-end journeys
1. Sign up and create demo account.
2. Search for a stock and open its detail page.
3. Add stock to watchlist.
4. Place a simulated buy.
5. Confirm wallet and holding changes.
6. Place a partial sell.
7. Confirm realized P&L and remaining holding.
8. Review order and transaction history.
9. Ask advisor to compare two available stocks.
10. Refresh and confirm demo state persists.

## Quality gates
Run the repository's available:
- lint
- typecheck
- unit tests
- integration tests
- production build
- browser/e2e tests

Report commands and actual outcomes. Mark unavailable checks as blocked or not run.
