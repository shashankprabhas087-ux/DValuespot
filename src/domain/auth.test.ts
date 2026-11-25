import { describe, expect, it } from "vitest";
import { INITIAL_VIRTUAL_CASH_PAISE } from "@/utils/format";
import {
  createDemoAccountBundle,
  validateLoginInput,
  validateSignupInput,
} from "./auth";

describe("demo authentication validation and account creation", () => {
  it("validates signup inputs and normalizes email", () => {
    const okRes = validateSignupInput({
      fullName: "  Aarav Sharma ",
      email: "  Aarav@Example.com ",
      password: "Password123",
    });
    expect(okRes.ok).toBe(true);
    if (okRes.ok) {
      expect(okRes.value.fullName).toBe("Aarav Sharma");
      expect(okRes.value.email).toBe("aarav@example.com");
    }

    expect(
      validateSignupInput({ fullName: "A", email: "a@b.com", password: "Password123" }).ok,
    ).toBe(false);
    expect(
      validateSignupInput({ fullName: "Aarav", email: "bad-email", password: "Password123" }).ok,
    ).toBe(false);
    expect(
      validateSignupInput({ fullName: "Aarav", email: "a@b.com", password: "short" }).ok,
    ).toBe(false);
  });

  it("validates login inputs and initializes demo account with ₹1,00,000", () => {
    expect(validateLoginInput({ email: "a@b.com", password: "" }).ok).toBe(false);
    expect(validateLoginInput({ email: "a@b.com", password: "Password123" }).ok).toBe(true);

    const bundle = createDemoAccountBundle({
      userId: "usr-1",
      accountId: "acc-1",
      watchlistId: "wl-1",
      fullName: "Aarav",
      email: "aarav@example.com",
      passwordHash: "hash",
      passwordSalt: "salt",
      createdAt: "2026-11-25T10:00:00.000Z",
    });

    expect(bundle.account.status).toBe("DEMO_ACTIVE");
    expect(bundle.account.virtualCashPaise).toBe(INITIAL_VIRTUAL_CASH_PAISE);
    expect(bundle.defaultWatchlist.stockIds).toEqual([]);
  });
});
