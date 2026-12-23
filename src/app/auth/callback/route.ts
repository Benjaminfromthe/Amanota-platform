/**
 * GET /auth/callback
 * Exchanges the Supabase OAuth authorization code for a session cookie,
 * then redirects to the originally requested page.
 */

import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase-server";

export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code");
  const nextParam = req.nextUrl.searchParams.get("next") ?? "/";
  const next = nextParam.startsWith("/") ? nextParam : "/";

  if (code) {
    try {
      const sb = await createServerSupabaseClient();
      const { error } = await sb.auth.exchangeCodeForSession(code);
      if (!error) return NextResponse.redirect(new URL(next, req.url));
    } catch (err) {
      console.error("[auth/callback] exchange error:", err);
    }
  }

  return NextResponse.redirect(new URL(`/login?return=${encodeURIComponent(next)}`, req.url));
}
