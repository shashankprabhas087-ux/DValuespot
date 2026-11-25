export const INITIAL_VIRTUAL_CASH_PAISE = 10_000_000; // ₹1,00,000.00
export const DEMO_FEES_PAISE = 0;

/**
 * Formats signed percentage values consistently (e.g., +2.45% or -1.12%).
 */
export function formatSignedPercent(pct: number): string {
  if (!Number.isFinite(pct)) return "0.00%";
  const rounded = Math.abs(pct) < 0.005 ? 0 : pct;
  const sign = rounded > 0 ? "+" : rounded < 0 ? "-" : "";
  return `${sign}${Math.abs(rounded).toFixed(2)}%`;
}

/**
 * Formats integer volume in Indian grouping (e.g., 12,45,000).
 */
export function formatVolume(volume: number): string {
  if (!Number.isFinite(volume)) return "0";
  return new Intl.NumberFormat("en-IN").format(Math.max(0, Math.round(volume)));
}

/**
 * Formats market cap stored in paise as Indian Crores (e.g., ₹18,45,200 Cr).
 */
export function formatMarketCapCrores(marketCapPaise: number | null): string {
  if (marketCapPaise === null || !Number.isFinite(marketCapPaise)) {
    return "Unavailable";
  }
  const crores = marketCapPaise / 100 / 10_000_000;
  return `₹${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(Math.round(crores))} Cr`;
}

/**
 * Formats an ISO timestamp cleanly in IST for educational demo attribution.
 */
export function formatDemoTimestamp(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(d);
}
