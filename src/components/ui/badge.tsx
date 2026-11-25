import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium",
  {
    variants: {
      variant: {
        neutral: "bg-slate-100 text-slate-700 border border-slate-200",
        demo: "bg-emerald-50 text-emerald-800 border border-emerald-200",
        gain: "bg-green-50 text-green-800 border border-green-200",
        loss: "bg-red-50 text-red-800 border border-red-200",
        warning: "bg-amber-50 text-amber-800 border border-amber-200",
        info: "bg-sky-50 text-sky-800 border border-sky-200",
      },
    },
    defaultVariants: {
      variant: "neutral",
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}
