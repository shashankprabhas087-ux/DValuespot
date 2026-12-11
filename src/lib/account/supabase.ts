"use client";

import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";
import { useValueSpotStore } from "@/lib/store/useValueSpotStore";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export const cloudAccountsEnabled = Boolean(url && publicKey);
let client: SupabaseClient | undefined;

export function getSupabase() {
  if (!url || !publicKey) return null;
  client ??= createClient(url, publicKey);
  return client;
}

export function applyCloudUser(user: User | null) {
  if (!user?.email || !user.email_confirmed_at) {
    useValueSpotStore.getState().disconnectCloudPaper();
    return;
  }
  const suppliedName: unknown = user.user_metadata.full_name;
  const fullName = typeof suppliedName === "string" ? suppliedName.trim().slice(0, 80) : "ValueSpot member";
  useValueSpotStore.getState().connectCloudPaper({
    id: user.id,
    fullName: fullName || "ValueSpot member",
    email: user.email,
    createdAt: user.created_at,
  });
}
