import { err, ok, type DomainError, type Result } from "@/types/common";
import type { DemoAccount, User, Watchlist } from "@/types/domain";
import { INITIAL_VIRTUAL_CASH_PAISE } from "@/utils/format";

export interface SignupFields {
  fullName: string;
  email: string;
  password: string;
}

export interface LoginFields {
  email: string;
  password: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateSignupInput(
  input: SignupFields,
): Result<{ fullName: string; email: string; password: string }, DomainError> {
  const fullName = input.fullName.trim();
  const email = input.email.trim().toLowerCase();
  const password = input.password;

  if (fullName.length < 2 || fullName.length > 80) {
    return err({
      code: "INVALID_NAME",
      message: "Full name must be between 2 and 80 characters.",
    });
  }
  if (!EMAIL_REGEX.test(email)) {
    return err({
      code: "INVALID_EMAIL",
      message: "Enter a valid email address.",
    });
  }
  if (password.length < 8) {
    return err({
      code: "WEAK_PASSWORD",
      message: "Password must be at least 8 characters long.",
    });
  }

  return ok({ fullName, email, password });
}

export function validateLoginInput(
  input: LoginFields,
): Result<{ email: string; password: string }, DomainError> {
  const email = input.email.trim().toLowerCase();
  if (!EMAIL_REGEX.test(email)) {
    return err({
      code: "INVALID_EMAIL",
      message: "Enter a valid email address.",
    });
  }
  if (!input.password) {
    return err({
      code: "MISSING_PASSWORD",
      message: "Enter your demo password.",
    });
  }
  return ok({ email, password: input.password });
}

/**
 * Creates a new demo user, active simulated account with one-time ₹1,00,000 allocation,
 * and a default empty watchlist.
 */
export function createDemoAccountBundle(params: {
  userId: string;
  accountId: string;
  watchlistId: string;
  fullName: string;
  email: string;
  passwordHash: string;
  passwordSalt: string;
  createdAt: string;
}): {
  user: User;
  account: DemoAccount;
  defaultWatchlist: Watchlist;
} {
  return {
    user: {
      id: params.userId,
      fullName: params.fullName,
      email: params.email.trim().toLowerCase(),
      passwordHash: params.passwordHash,
      passwordSalt: params.passwordSalt,
      createdAt: params.createdAt,
    },
    account: {
      id: params.accountId,
      userId: params.userId,
      status: "DEMO_ACTIVE",
      virtualCashPaise: INITIAL_VIRTUAL_CASH_PAISE,
      createdAt: params.createdAt,
    },
    defaultWatchlist: {
      id: params.watchlistId,
      name: "My Watchlist",
      stockIds: [],
      createdAt: params.createdAt,
    },
  };
}
