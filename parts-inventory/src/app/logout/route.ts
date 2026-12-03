import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/supabase";

// POST only, so another website can't sign people out with a link.
export async function POST(request: NextRequest) {
  await (await db()).auth.signOut();
  return NextResponse.redirect(new URL("/login", request.url), 303);
}
