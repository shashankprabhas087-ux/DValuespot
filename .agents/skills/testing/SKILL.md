---
name: testing
description: Plan and run ValueSpot unit, integration, end-to-end, accessibility, and regression tests. Use when adding features, fixing bugs, preparing a demo, or reviewing financial calculations.
---

# Testing Skill

## Use when
Adding features, fixing bugs, preparing a demo, or reviewing financial calculations.

## Inspect first
- `docs/TESTING_STRATEGY.md`
- `PROJECT_STATUS.md`
- Existing test setup and package scripts

## Procedure
1. Identify acceptance criteria.
2. Test pure domain logic with unit tests.
3. Test interactions between wallet, holdings, orders, and ledger.
4. Test critical browser journeys.
5. Test empty, error, invalid, and boundary states.
6. Run lint, typecheck, tests, and production build.
7. Record exact commands and outcomes.

## Critical scenarios
- Insufficient funds.
- Selling more than held.
- Zero/negative quantity.
- Repeated submit / duplicate execution.
- Partial sell and full sell.
- Pending limit order and cancellation.
- Refresh and persistence.
- Missing stock data for advisor.

## Reporting
Separate passed, failed, blocked, and not-run tests. Never infer success from code inspection alone.

## Completion checklist
- [ ] Acceptance criteria covered
- [ ] Financial edge cases tested
- [ ] Browser journey tested where possible
- [ ] Build and typecheck run
- [ ] Results documented accurately
