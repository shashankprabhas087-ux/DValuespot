---
name: stock-market-engine
description: Implement the ValueSpot mock stock catalogue, simulated price data, market browsing, and order execution rules. Use for stock search, stock detail, mock prices, and trading logic.
---

# Stock Market Engine Skill

## Use when
Implementing stock data, stock lists, stock detail pages, market summaries, mock price updates, or order execution.

## Inspect first
- `docs/DATABASE_SCHEMA.md`
- `docs/STOCK_TRADING_LOGIC.md`
- `.agents/rules/financial-simulation.md`
- Existing market and trading modules

## Procedure
1. Define typed stock and quote models.
2. Load the documented mock catalogue.
3. Clearly mark data as sample/simulated and include a timestamp.
4. Implement search, sorting, filtering, and sector grouping.
5. Keep price/chart generation deterministic for tests.
6. Implement order validation and execution in pure domain functions.
7. Update all related state through a single transaction workflow.
8. Add unit and integration tests.

## Required invariants
- Unique stock symbol per exchange.
- Valid non-negative price and volume.
- Positive trade quantity.
- Buy requires sufficient virtual cash.
- Sell requires sufficient holdings.
- No double execution.
- Limit order behavior must be deterministic and documented.

## Avoid
- Claiming mock prices are live.
- Using random values that change on every render.
- Performing money calculations inside UI components.
- Duplicating trade logic in buy and sell buttons.

## Completion checklist
- [ ] Typed stock dataset
- [ ] Search/filter/sort tested
- [ ] Stock details work
- [ ] Trading rules centralized
- [ ] Financial edge cases tested
- [ ] Demo labels visible
