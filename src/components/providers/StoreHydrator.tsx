"use client";

import { useEffect } from "react";
import { cloudPaperId } from "@/lib/account/cloudIdentity";
import { applyCloudUser, getSupabase } from "@/lib/account/supabase";
import { useValueSpotStore } from "@/lib/store/useValueSpotStore";

export function StoreHydrator() {
  const hydrate = useValueSpotStore((s) => s.hydrate);
  useEffect(() => {
    hydrate();
    const supabase = getSupabase();
    if (!supabase) {
      applyCloudUser(null);
      return;
    }
    let active = true;
    let revision = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      clearTimeout(timer);
      const request = ++revision;
      if (!session) {
        applyCloudUser(null);
        return;
      }
      if (event === "SIGNED_IN" && useValueSpotStore.getState().sessionUserId === cloudPaperId(session.user.id)) return;
      // Verify the identity after Supabase releases its auth event lock.
      timer = setTimeout(async () => {
        const result = await supabase.auth.getUser().catch(() => null);
        if (active && request === revision) applyCloudUser(result?.data.user ?? null);
      }, 0);
    });
    return () => {
      active = false;
      clearTimeout(timer);
      data.subscription.unsubscribe();
    };
  }, [hydrate]);
  return null;
}
