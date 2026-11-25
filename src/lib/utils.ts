import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Merges Tailwind utility classes safely with conditional class values.
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
