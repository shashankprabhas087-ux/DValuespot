"use client";

import { useState } from "react";
import Link from "next/link";
import { isCloudPaperId } from "@/lib/account/cloudIdentity";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { useValueSpotStore } from "@/lib/store/useValueSpotStore";
import { formatInrFromPaise } from "@/utils/money";
import { formatDemoTimestamp, INITIAL_VIRTUAL_CASH_PAISE } from "@/utils/format";
import { AlertTriangle, RefreshCw, Shield, User } from "lucide-react";

export default function ProfilePage() {
  return <AuthGuard><ProfileContent /></AuthGuard>;
}

function ProfileContent() {
  const sessionUserId = useValueSpotStore((s) => s.sessionUserId);
  const users = useValueSpotStore((s) => s.users);
  const accounts = useValueSpotStore((s) => s.accounts);
  const resetDemoData = useValueSpotStore((s) => s.resetDemoData);

  const signedIntoCloud = isCloudPaperId(sessionUserId);
  const user = users.find((u) => u.id === sessionUserId);
  const account = accounts.find((a) => a.userId === sessionUserId);
  const [confirmOpen, setConfirmOpen] = useState(false);

  return (
    <div className="mx-auto max-w-2xl px-4 py-6">
      <h1 className="mb-4 text-xl font-bold text-slate-900">Profile</h1>

      <div className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5 text-slate-400" />
              {signedIntoCloud ? "ValueSpot Account" : "Demo Account"}
            </CardTitle>
            <CardDescription>{signedIntoCloud ? "Email verified with Supabase" : "Browser-only demo authentication"}</CardDescription>
          </CardHeader>
          <CardContent>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-slate-500">Name</dt>
                <dd className="font-medium">{user?.fullName ?? "—"}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Email</dt>
                <dd className="font-medium">{user?.email ?? "—"}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Account Status</dt>
                <dd><Badge variant="demo">{account?.status ?? "—"}</Badge></dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Virtual Cash</dt>
                <dd className="font-medium tabular-nums">{account ? formatInrFromPaise(account.virtualCashPaise) : "—"}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Initial Allocation</dt>
                <dd className="tabular-nums text-slate-500">{formatInrFromPaise(INITIAL_VIRTUAL_CASH_PAISE)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Created</dt>
                <dd className="text-slate-500">{account ? formatDemoTimestamp(account.createdAt) : "—"}</dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-slate-400" /> Security Notice
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs leading-relaxed text-slate-600">Paper trades, cash, and watchlists are saved on this browser. {signedIntoCloud ? "Your account and private documents are managed by Supabase." : "Create a Supabase-backed account when the vault is configured to store documents."}</p>
            {signedIntoCloud && <Link href="/documents" className="market-link mt-3">Open document vault</Link>}
          </CardContent>
        </Card>

        {!signedIntoCloud && <Card className="border-red-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-red-700">
              <AlertTriangle className="h-5 w-5" /> Reset Demo Data
            </CardTitle>
            <CardDescription>Permanently erase all demo accounts, orders, holdings, and watchlists.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              variant="danger"
              onClick={() => setConfirmOpen(true)}
            >
              <RefreshCw className="mr-1 h-4 w-4" /> Reset Everything
            </Button>
          </CardContent>
        </Card>}
      </div>

      <Dialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Reset All Demo Data?"
        description="This will erase all local demo accounts, orders, holdings, transactions, and watchlists, and sign you out."
      >
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => setConfirmOpen(false)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              setConfirmOpen(false);
              resetDemoData();
            }}
          >
            Confirm Reset
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
