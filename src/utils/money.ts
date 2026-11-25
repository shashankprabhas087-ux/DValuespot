const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/**
 * Converts a finite rupee amount to integer paise using nearest-paisa rounding.
 */
export function rupeesToPaise(rupees: number): number {
  if (!Number.isFinite(rupees)) {
    throw new RangeError("Rupee amount must be a finite number");
  }
  return Math.round(rupees * 100);
}

/**
 * Formats an integer paise value into Indian Rupee notation (e.g., ₹1,00,000.00).
 */
export function formatInrFromPaise(paise: number): string {
  if (!Number.isSafeInteger(paise)) {
    throw new RangeError("Paise value must be a safe integer");
  }
  const sign = paise < 0 ? "-" : "";
  const formatted = inrFormatter.format(Math.abs(paise) / 100);
  return `${sign}${formatted}`;
}
