/**
 * GET /auth/callback
 * Exchanges the Supabase OAuth authorization code for a session cookie,
 * then redirects to `/` (Explore) or the user's intended `next` path.
 * On failure, redirects back to `/login?error=oauth_failed`.
 */

import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase-server";

export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code");
  const providerError = req.nextUrl.searchParams.get("error");
  const nextParam = req.nextUrl.searchParams.get("next") ?? "/";
  const next = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/";

  const failure = () => {
    const url = new URL("/login", req.url);
    url.searchParams.set("error", "oauth_failed");
    if (next !== "/") url.searchParams.set("return", next);
    return NextResponse.redirect(url);
  };

  if (providerError || !code) return failure();

  try {
    const sb = await createServerSupabaseClient();
    const { error } = await sb.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, req.url));
  } catch (err) {
    console.error("[auth/callback] exchange error:", err);
  }

  return failure();
}
