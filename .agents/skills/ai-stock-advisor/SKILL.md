---
name: ai-stock-advisor
description: Build explainable educational stock analysis, recommendation scoring, stock comparisons, and a data-grounded demo assistant. Use when implementing recommendations, risk labels, stock comparisons, advisor chat, or AI analysis summaries.
---

# AI Stock Advisor Skill

## Use when
Implementing recommendations, risk labels, stock comparisons, advisor chat, or AI analysis summaries.

## Inspect first
- `docs/AI_RECOMMENDATION_LOGIC.md`
- `docs/DATABASE_SCHEMA.md`
- `.agents/rules/financial-simulation.md`
- Available stock and portfolio data models

## Initial implementation
Use a transparent rule-based scoring engine. Keep the interface ready for a future optional AI provider, but do not require a paid API for the initial demo.

## Procedure
1. Define available input data and missing-data behavior.
2. Document score factors and weights.
3. Normalize metrics before scoring.
4. Return score, category, risk label, factors, caveats, and analysis timestamp.
5. Ensure recommendation explanations reference actual available fields.
6. Make chat answers data-grounded; respond that information is unavailable rather than inventing it.
7. Test boundary values and missing data.

## Required disclosures
- Educational demo only.
- Mock/sample data may be inaccurate.
- No guaranteed returns.
- Not professional or personalized financial advice.

## Avoid
- Fabricated company fundamentals.
- Guaranteed BUY/SELL claims.
- Unsupported target prices.
- Calling a heuristic score an AI prediction.
- Presenting a score as probability of profit.

## Completion checklist
- [ ] Methodology documented
- [ ] Explanations trace to data
- [ ] Missing data handled
- [ ] Risk and limitations displayed
- [ ] Tests cover scoring
