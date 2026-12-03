"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";
import { Boxes, CheckCircle2 } from "lucide-react";
import { firstError, newPassword } from "@/lib/rules";

/** Step 2 of a password reset: the email link signed the person in, now they pick a new password. */
export default function ResetPasswordPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [expired, setExpired] = useState(false);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  // onSubmit (not a form action) so the typed passwords stay put if there's an error to fix.
  async function save(form: FormData) {
    setError(null);
    const parsed = newPassword.safeParse({ password: form.get("password"), confirm: form.get("confirm") });
    if (!parsed.success) return setError(firstError(parsed.error));
    setBusy(true);
    const supabase = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
    const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
    setBusy(false);
    if (error?.name === "AuthSessionMissingError" || error?.status === 401) return setExpired(true);
    if (error?.code === "same_password") return setError("Choose a password you haven't used before");
    if (error) return setError(error.message);
    setDone(true);
    setTimeout(() => { router.replace("/"); router.refresh(); }, 1600);
  }

  return (
    <main className="login card">
      <div className="brand" style={{ padding: 0, marginBottom: 6 }}><span className="logo"><Boxes size={18} /></span>Parts Inventory</div>
      {done ? (
        <>
          <span className="icon" style={{ background: "var(--ok-bg)", color: "var(--ok)", marginTop: 18 }}><CheckCircle2 size={20} /></span>
          <h1 style={{ margin: "14px 0 4px" }}>Password updated</h1>
          <p className="muted" style={{ fontSize: 14 }}>You&apos;re signed in. Taking you to the app…</p>
        </>
      ) : expired ? (
        <>
          <h1 style={{ margin: "18px 0 4px" }}>Link expired</h1>
          <p className="muted" style={{ fontSize: 14 }}>This reset link has expired or was already used.</p>
          <Link href="/login/forgot"><button style={{ width: "100%", marginTop: 8 }}>Send a new link</button></Link>
        </>
      ) : (
        <>
          <h1 style={{ margin: "18px 0 4px" }}>Create a new password</h1>
          <p className="muted" style={{ marginTop: 0, marginBottom: 20 }}>Use at least 8 characters. You&apos;ll use it to sign in from now on.</p>
          <form className="stack" onSubmit={(e) => { e.preventDefault(); save(new FormData(e.currentTarget)); }}>
            <label>New password<input name="password" type="password" autoComplete="new-password" required minLength={8} autoFocus /></label>
            <label>Confirm new password<input name="confirm" type="password" autoComplete="new-password" required minLength={8} /></label>
            {error && <p className="note bad" role="alert">{error}</p>}
            <button disabled={busy}>{busy ? "Saving…" : "Save new password"}</button>
          </form>
        </>
      )}
    </main>
  );
}
