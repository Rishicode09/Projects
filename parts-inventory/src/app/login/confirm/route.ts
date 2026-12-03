import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { db } from "@/lib/supabase";

/**
 * Where the link in the reset email lands. Swaps the one-time code for a short
 * sign-in session, then sends the person on to choose a new password.
 * Handles both link styles Supabase can send (?code=… and ?token_hash=…).
 */
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const next = url.searchParams.get("next") ?? "/login/reset";
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/login/reset"; // never redirect off-site
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const supabase = await db();

  const { error } = code
    ? await supabase.auth.exchangeCodeForSession(code)
    : tokenHash
      ? await supabase.auth.verifyOtp({ type: (url.searchParams.get("type") ?? "recovery") as EmailOtpType, token_hash: tokenHash })
      : { error: new Error("missing code") };

  return NextResponse.redirect(new URL(error ? "/login/forgot?expired=1" : safeNext, request.url));
}
