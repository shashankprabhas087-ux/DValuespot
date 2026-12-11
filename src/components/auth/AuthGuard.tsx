"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useValueSpotStore } from "@/lib/store/useValueSpotStore";
import { Loader2 } from "lucide-react";

export function AuthGuard({ children }: { children: ReactNode }) {
  const hydrated = useValueSpotStore((s) => s.hydrated && s.cloudReady);
  const sessionUserId = useValueSpotStore((s) => s.sessionUserId);
  const router = useRouter();

  useEffect(() => {
    if (hydrated && !sessionUserId) {
      router.replace("/login");
    }
  }, [hydrated, sessionUserId, router]);

  if (!hydrated || !sessionUserId) {
    return (
      <div
        className="flex min-h-[50vh] flex-col items-center justify-center gap-2"
        role="status"
        aria-live="polite"
      >
        <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
        <span className="text-xs text-slate-500">Loading demo session…</span>
      </div>
    );
  }

  return <>{children}</>;
}
