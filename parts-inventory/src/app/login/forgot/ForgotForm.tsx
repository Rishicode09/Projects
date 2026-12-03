"use client";
import { useState } from "react";
import Link from "next/link";
import { createBrowserClient } from "@supabase/ssr";
import { ArrowLeft, Boxes, MailCheck } from "lucide-react";

/** Asks for the email and sends a password reset link to it. */
export function ForgotForm({ expired }: { expired: boolean }) {
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function send(form: FormData) {
    setBusy(true);
    setError(null);
    const email = String(form.get("email")).trim();
    const supabase = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/login/confirm?next=/login/reset`,
    });
    setBusy(false);
    if (error?.status === 429) return setError("Too many requests. Wait a minute and try again.");
    // Same answer whether or not the email has an account, so nobody can test which emails exist.
    setSentTo(email);
  }

  return (
    <main className="login card">
      <div className="brand" style={{ padding: 0, marginBottom: 6 }}><span className="logo"><Boxes size={18} /></span>Parts Inventory</div>
      {sentTo ? (
        <>
          <span className="icon" style={{ background: "var(--ok-bg)", color: "var(--ok)", marginTop: 18 }}><MailCheck size={20} /></span>
          <h1 style={{ margin: "14px 0 4px" }}>Check your email</h1>
          <p className="muted" style={{ fontSize: 14 }}>
            If <strong>{sentTo}</strong> has an account, we&apos;ve sent it a link to create a new password. The link works once and expires in 1 hour.
          </p>
          <p className="muted" style={{ fontSize: 14 }}>Nothing there? Check your spam folder, or <button className="linkish" onClick={() => setSentTo(null)}>try again</button>.</p>
        </>
      ) : (
        <>
          <h1 style={{ margin: "18px 0 4px" }}>Forgot password?</h1>
          <p className="muted" style={{ marginTop: 0, marginBottom: 20 }}>Enter your work email and we&apos;ll send you a link to create a new one.</p>
          {expired && <p className="note warn" role="alert" style={{ marginBottom: 14 }}>That reset link has expired or was already used. Request a new one below.</p>}
          <form className="stack" action={send}>
            <label>Email<input name="email" type="email" autoComplete="email" required autoFocus /></label>
            {error && <p className="note bad" role="alert">{error}</p>}
            <button disabled={busy}>{busy ? "Sending…" : "Send reset link"}</button>
          </form>
        </>
      )}
      <Link href="/login" className="back"><ArrowLeft size={15} />Back to sign in</Link>
    </main>
  );
}
