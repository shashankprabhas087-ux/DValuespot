"use client";

import { useValueSpotStore } from "@/lib/store/useValueSpotStore";

export function CorruptDataBanner() {
  const corruptRecovered = useValueSpotStore((s) => s.corruptRecovered);
  const dismiss = useValueSpotStore((s) => s.dismissCorruptWarning);

  if (!corruptRecovered) return null;

  return (
    <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-xs text-amber-800">
      Previously stored demo data was corrupt or incompatible and has been reset.{" "}
      <button
        type="button"
        onClick={dismiss}
        className="ml-2 font-medium underline hover:text-amber-900"
      >
        Dismiss
      </button>
    </div>
  );
}
