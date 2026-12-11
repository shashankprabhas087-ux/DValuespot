"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Download, FileLock2, FileText, ShieldCheck, Trash2, Upload } from "lucide-react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Select } from "@/components/ui/input";
import { useValueSpotStore } from "@/lib/store/useValueSpotStore";
import { cloudAccountsEnabled, getSupabase } from "@/lib/account/supabase";
import { cloudPaperId, isCloudPaperId } from "@/lib/account/cloudIdentity";
import { ACCEPTED_DOCUMENTS, DOCUMENT_BUCKET, DOCUMENT_KINDS, documentLabel, validateDocument, type DocumentKind } from "@/lib/account/documents";

export default function DocumentsPage() {
  const ready = useValueSpotStore((state) => state.cloudReady);
  const session = useValueSpotStore((state) => state.sessionUserId);
  const [message, setMessage] = useState("");
  const [owner, setOwner] = useState<{ id: string; client: SupabaseClient } | null>(null);

  useEffect(() => {
    const client = getSupabase();
    if (!ready || !client || !isCloudPaperId(session)) return;
    let active = true;
    void client.auth.getUser().then(({ data, error }) => {
      if (!active) return;
      if (data.user?.email_confirmed_at && !error && cloudPaperId(data.user.id) === session) {
        setOwner({ id: data.user.id, client });
      } else {
        setMessage("Your session could not be verified. Sign in again to open your vault.");
      }
    }).catch(() => { if (active) setMessage("The account service is unavailable. Try again shortly."); });
    return () => { active = false; };
  }, [ready, session]);

  return (
    <div className="workspace-content documents-page rise-in">
      <header className="page-heading">
        <div><div className="page-kicker"><span /> ACCOUNT</div><h1>Document vault</h1><p>Upload, download, or delete private account documents.</p></div>
      </header>
      {!cloudAccountsEnabled ? (
        <VaultNotice title="Document vault unavailable" description="Connect a Supabase project and apply the storage migration to enable private uploads." />
      ) : owner && cloudPaperId(owner.id) === session ? (
        <DocumentVault key={owner.id} client={owner.client} userId={owner.id} />
      ) : !ready || (isCloudPaperId(session) && !message) ? (
        <VaultNotice title="Checking your account" description="Verifying your email and account session." />
      ) : (
        <VaultNotice title="Sign in to open your vault" description={message || "Use a confirmed ValueSpot account to manage your documents."} signIn />
      )}
    </div>
  );
}

function VaultNotice({ title, description, signIn = false }: { title: string; description: string; signIn?: boolean }) {
  return <section className="market-card vault-notice">
    <span className="section-icon mint"><FileLock2 size={21} /></span>
    <h2>{title}</h2><p>{description}</p>
    {signIn && <Link href="/login?next=/documents" className="shell-primary">Sign in</Link>}
  </section>;
}

interface VaultMessage { type: "success" | "error"; text: string }
interface VaultDocument { id: string; name: string; created_at: string }

function DocumentVault({ client, userId }: { client: SupabaseClient; userId: string }) {
  const bucket = client.storage.from(DOCUMENT_BUCKET);
  const [documents, setDocuments] = useState<VaultDocument[] | null>(null);
  const [message, setMessage] = useState<VaultMessage | null>(null);
  const [busy, setBusy] = useState(false);
  const [target, setTarget] = useState<VaultDocument | null>(null);

  const refresh = useCallback(async (signal?: AbortSignal) => {
    try {
      const results: VaultDocument[] = [];
      const limit = 100;
      for (let offset = 0; ; offset += limit) {
        const { data, error } = await client.storage.from(DOCUMENT_BUCKET).list(userId, {
          limit, offset, sortBy: { column: "created_at", order: "desc" },
        }, { signal });
        if (signal?.aborted) return;
        if (error) throw error;
        for (const { id, name, created_at } of data) {
          if (id && created_at) results.push({ id, name, created_at });
        }
        if (data.length < limit) break;
      }
      setDocuments(results);
    } catch {
      if (!signal?.aborted) {
        setMessage({ type: "error", text: "Your documents could not be loaded. Check the vault connection and try again." });
      }
    }
  }, [client, userId]);

  useEffect(() => {
    const controller = new AbortController();
    void Promise.resolve().then(() => refresh(controller.signal));
    return () => controller.abort();
  }, [refresh]);

  async function upload(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const file = data.get("document");
    const kind = data.get("kind");
    if (!(file instanceof File) || typeof kind !== "string" || !Object.hasOwn(DOCUMENT_KINDS, kind) || data.get("consent") !== "on") return;
    setBusy(true);
    setMessage(null);
    try {
      const { contentType, extension } = await validateDocument(file);
      const name = `${kind as DocumentKind}-${crypto.randomUUID()}.${extension}`;
      const uploadFile = new File([file], name, { type: contentType });
      const result = await bucket.upload(`${userId}/${name}`, uploadFile, { contentType, upsert: false, cacheControl: "0" });
      if (result.error) throw new Error("The vault could not save the document. Try again.");
      form.reset();
      setMessage({ type: "success", text: "Document saved to your private vault." });
      await refresh();
    } catch (failure) {
      setMessage({ type: "error", text: failure instanceof Error ? failure.message : "Upload failed. Try again." });
    } finally {
      setBusy(false);
    }
  }

  async function download(document: VaultDocument) {
    setBusy(true);
    setMessage(null);
    try {
      const result = await bucket.download(`${userId}/${document.name}`);
      if (result.error) throw result.error;
      const url = URL.createObjectURL(result.data);
      const link = window.document.createElement("a");
      link.href = url;
      link.download = document.name;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setMessage({ type: "error", text: "The document could not be downloaded. Try again." });
    } finally {
      setBusy(false);
    }
  }

  async function remove(document: VaultDocument) {
    setBusy(true);
    setMessage(null);
    setTarget(null);
    try {
      const { error } = await bucket.remove([`${userId}/${document.name}`]);
      if (error) throw error;
      setMessage({ type: "success", text: "Document deleted." });
      await refresh();
    } catch {
      setMessage({ type: "error", text: "The document could not be deleted. Try again." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="vault-grid">
        <section className="market-card vault-panel">
          <div className="section-label"><span className="section-icon mint"><Upload size={17} /></span><h2>Upload a document</h2></div>
          <form className="vault-form" onSubmit={upload}>
            <label>Document type<Select name="kind">{Object.entries(DOCUMENT_KINDS).map(([kind, label]) => <option key={kind} value={kind}>{label}</option>)}</Select></label>
            <label>Choose file<input className="vault-file" type="file" name="document" accept={ACCEPTED_DOCUMENTS} required /><small>PDF, JPG, or PNG up to 5 MB.</small></label>
            <label className="vault-consent"><input type="checkbox" name="consent" required /> I agree to store this document in my private account.</label>
            <Button type="submit" disabled={busy || documents === null}><Upload size={16} /> Upload document</Button>
          </form>
          <p className="vault-security"><ShieldCheck size={16} /> Uploaded files are available to your account. Uploading a file does not verify your identity.</p>
        </section>
        <section className="market-card vault-panel">
          <div className="section-label"><span className="section-icon violet"><FileLock2 size={17} /></span><h2>Saved documents</h2></div>
          {documents?.length ? <ul className="vault-list">
            {documents.map((document) => <li key={document.id}>
              <FileText size={18} />
              <span><strong>{documentLabel(document.name)}</strong><small>{new Date(document.created_at).toLocaleDateString("en-IN")}</small></span>
              <button type="button" className="icon-action" aria-label={`Download ${documentLabel(document.name)}`} disabled={busy} onClick={() => void download(document)}><Download size={17} /></button>
              <button type="button" className="icon-action" aria-label={`Delete ${documentLabel(document.name)}`} disabled={busy} onClick={() => setTarget(document)}><Trash2 size={17} /></button>
            </li>)}
          </ul> : <p className="watch-empty">{documents ? "You haven’t uploaded a document yet." : message?.type === "error" ? <Button type="button" variant="outline" onClick={() => void refresh()}>Retry loading</Button> : "Loading documents…"}</p>}
        </section>
      </div>
      {message && <p className={`form-message ${message.type} mt-4`} role={message.type === "error" ? "alert" : "status"}>{message.text}</p>}
      <Dialog open={Boolean(target)} title="Delete document?" description="This permanently deletes the file from your vault." onClose={() => setTarget(null)}>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => setTarget(null)}>Cancel</Button>
          <Button variant="danger" onClick={() => { if (target) void remove(target); }}>Delete document</Button>
        </div>
      </Dialog>
    </>
  );
}
