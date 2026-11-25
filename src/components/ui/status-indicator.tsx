import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { cn } from "@/lib/utils";

interface MovementIndicatorProps {
  value: number;
  label: string;
  className?: string;
}

/**
 * Displays gain/loss/flat values with icon, sign text, and color for accessibility.
 */
export function MovementIndicator({
  value,
  label,
  className,
}: MovementIndicatorProps) {
  if (value > 0) {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 font-medium text-[var(--vs-gain)]",
          className,
        )}
      >
        <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{label}</span>
      </span>
    );
  }
  if (value < 0) {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 font-medium text-[var(--vs-loss)]",
          className,
        )}
      >
        <ArrowDownRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{label}</span>
      </span>
    );
  }
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 font-medium text-slate-600",
        className,
      )}
    >
      <Minus className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
