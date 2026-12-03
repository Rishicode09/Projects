"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";
import { Boxes } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function signIn(form: FormData) {
    setBusy(true);
    setError(null);
    const supabase = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
    const { error } = await supabase.auth.signInWithPassword({
      email: String(form.get("email")).trim(),
      password: String(form.get("password")),
    });
    setBusy(false);
    // Same message either way, so the form doesn't reveal which emails exist.
    if (error) return setError("Email or password is incorrect");
    router.replace("/");
    router.refresh();
  }

  return (
    <main className="login card">
      <div className="brand" style={{ padding: 0, marginBottom: 6 }}><span className="logo"><Boxes size={18} /></span>Parts Inventory</div>
      <h1 style={{ margin: "18px 0 4px" }}>Welcome back</h1>
      <p className="muted" style={{ marginTop: 0, marginBottom: 20 }}>Sign in with your warehouse account.</p>
      <form className="stack" action={signIn}>
        <label>Email<input name="email" type="email" autoComplete="email" required /></label>
        <label>Password<input name="password" type="password" autoComplete="current-password" required minLength={8} /></label>
        <Link href="/login/forgot" className="forgot">Forgot password?</Link>
        {error && <p className="note bad" role="alert">{error}</p>}
        <button disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
      </form>
    </main>
  );
}
