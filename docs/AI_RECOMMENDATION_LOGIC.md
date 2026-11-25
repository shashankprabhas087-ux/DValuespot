# AI Advisor — Initial Recommendation Logic

## Product disclosure
The initial advisor is an explainable, rule-based educational demo. It is not a licensed financial advisor, does not predict guaranteed returns, and may use mock data.

## Example factors
Only score a factor when its input data exists and is valid:
- Price momentum.
- Relative volume.
- Historical volatility / risk.
- Sector performance.
- Fundamental metrics, only if present in the dataset with a source/as-of label.

## Scoring
Define weights in code and documentation:
- **Price momentum** (`30%`): return over the stock's available trailing mock series (normalized 0–100).
- **Relative volume** (`20%`): `volume / averageVolume30d` (normalized 0–100; omitted if `averageVolume30d` is null/zero).
- **Historical volatility / stability** (`25%`): inverse of trailing mock return standard deviation (higher stability = higher score).
- **Sector relative strength** (`25%`): stock day/period return relative to its sector's mock average.
- **Fundamental metrics** (optional): included only when verified mock fields with an as-of label exist; never fabricated.

Normalize each available factor to `0–100` and calculate a weighted score over available weights (`dataCoveragePct` = sum of available factor weights × 100). If important inputs are missing, lower `dataCoveragePct` and explain the missing data; do not fabricate values.

Risk thresholds (from annualized/period mock volatility):
- `LOW`: low trailing price dispersion in mock series
- `MEDIUM`: moderate trailing price dispersion
- `HIGH`: elevated trailing price dispersion or insufficient series history (flagged in caveats)

## Output
- Score 0–100.
- Category: Positive outlook, Neutral outlook, or Watchlist candidate.
- Risk: Low, Medium, or High based on documented volatility rules.
- Factor-by-factor explanation.
- Caveats and missing-data notices.
- Data timestamp.

A score is a heuristic ranking, not a probability of profit.

## Chat assistant
The assistant may answer questions about the local stock dataset, simulated portfolio, trading concepts, and the advisor methodology. It must not invent a quote, company metric, news item, or portfolio value. If the requested data is unavailable, say so.

## Required UI notice
“Educational demo analysis based on simulated/sample data. Not investment advice. No returns are guaranteed.”
