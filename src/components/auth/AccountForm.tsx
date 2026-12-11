"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, FlaskConical, LockKeyhole, ShieldCheck } from "lucide-react";
import { validateLoginInput, validateSignupInput } from "@/domain/auth";
import { applyCloudUser, cloudAccountsEnabled, getSupabase } from "@/lib/account/supabase";
import { isCloudPaperId } from "@/lib/account/cloudIdentity";
import { useValueSpotStore } from "@/lib/store/useValueSpotStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function AccountForm({ registering }: { registering: boolean }) {
  const router = useRouter();
  const login = useValueSpotStore((state) => state.loginDemoUser);
  const signup = useValueSpotStore((state) => state.signupDemoUser);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);
  const [demoMode, setDemoMode] = useState(false);
  const useCloud = cloudAccountsEnabled && !demoMode;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const fields = {
      fullName: String(data.get("fullName") ?? ""),
      email: String(data.get("email") ?? ""),
      password: String(data.get("password") ?? ""),
    };
    setError("");
    setNotice("");
    setLoading(true);
    try {
      const cloud = getSupabase();
      if (!useCloud || !cloud) {
        if (cloud && isCloudPaperId(useValueSpotStore.getState().sessionUserId)) {
          const { error: signOutError } = await cloud.auth.signOut({ scope: "local" });
          if (signOutError) throw signOutError;
          applyCloudUser(null);
        }
        const result = registering ? await signup(fields) : await login(fields);
        if (!result.ok) throw new Error(result.error.message);
        router.push("/dashboard");
        return;
      }

      if (registering) {
        const validated = validateSignupInput(fields);
        if (!validated.ok) throw new Error(validated.error.message);
        const { email, password, fullName } = validated.value;
        const result = await cloud.auth.signUp({
          email,
          password,
          options: { data: { full_name: fullName }, emailRedirectTo: `${window.location.origin}/documents` },
        });
        if (result.error) throw result.error;
        if (!result.data.session || !result.data.user?.email_confirmed_at) {
          setNotice("Check your email for a confirmation link to finish creating your account.");
          return;
        }
        applyCloudUser(result.data.user);
        router.push("/documents");
        return;
      }

      const validated = validateLoginInput(fields);
      if (!validated.ok) throw new Error(validated.error.message);
      const result = await cloud.auth.signInWithPassword(validated.value);
      if (result.error) throw result.error;
      if (!result.data.user.email_confirmed_at) {
        await cloud.auth.signOut();
        throw new Error("Confirm your email address before signing in.");
      }
      applyCloudUser(result.data.user);
      const next = new URLSearchParams(window.location.search).get("next");
      router.push(next === "/documents" ? next : "/dashboard");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "The account request failed. Try again.");
    } finally {
      setLoading(false);
    }
  }

  const title = registering ? (useCloud ? "Create your account" : "Create Demo Account") : "Sign In";
  return (
    <div className="workspace-content account-layout rise-in">
      <div className="market-card account-card">
        <span className="section-icon mint"><LockKeyhole size={20} /></span>
        <h1>{title}</h1>
        <p>{useCloud ? "Sign in with your email to access paper trading and your document vault." : "Get ₹1,00,000 in virtual cash to explore and practise trading."}</p>
        <form onSubmit={handleSubmit}>
          {registering && <label>Full Name<Input name="fullName" placeholder="Your name" required autoComplete="name" minLength={2} maxLength={80} /></label>}
          <label>Email<Input name="email" type="email" placeholder="you@example.com" required autoComplete="email" maxLength={254} /></label>
          <label>Password<Input name="password" type="password" placeholder={registering ? "At least 8 characters" : "Your password"} required minLength={registering ? 8 : undefined} autoComplete={registering ? "new-password" : "current-password"} maxLength={128} /></label>
          {error && <p className="form-message error" role="alert">{error}</p>}
          {notice && <p className="form-message success" role="status">{notice}</p>}
          <Button type="submit" disabled={loading} className="w-full">{loading ? "Please wait…" : title}<ArrowRight size={16} /></Button>
        </form>
        <div className="account-switch">
          {registering ? "Already have an account? " : "New to ValueSpot? "}
          <Link href={registering ? "/login" : "/signup"}>{registering ? "Sign in" : "Create an account"}</Link>
          {cloudAccountsEnabled && <button type="button" className="account-mode-toggle" disabled={loading} onClick={() => {
            setDemoMode((current) => !current);
            setError("");
            setNotice("");
          }}>{demoMode ? "Use cloud account" : "Use browser demo"}</button>}
        </div>
      </div>
      <aside className="account-feature">
        <div><FlaskConical size={22} /><span>VALUESPOT PAPER TRADING</span></div>
        <h2>Build your portfolio,<br />one trade at a time.</h2>
        <p>Explore NSE closing prices and practise market and limit orders with a virtual portfolio.</p>
        <footer><ShieldCheck size={17} />{useCloud ? "Private document storage" : "Browser-only demo account"}</footer>
      </aside>
    </div>
  );
}
