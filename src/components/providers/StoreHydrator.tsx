"use client";

import { useEffect } from "react";
import { useValueSpotStore } from "@/lib/store/useValueSpotStore";

export function StoreHydrator() {
  const hydrate = useValueSpotStore((s) => s.hydrate);
  useEffect(() => {
    hydrate();
  }, [hydrate]);
  return null;
}
