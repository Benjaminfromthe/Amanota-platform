/**
 * src/proxy.ts — Coarse server-side guard for admin surfaces.
 * Definitive session + DB role/capability checks happen in
 * src/app/admin/layout.tsx and every /api/admin/* route handler.
 * Accepts either a Supabase SSR auth cookie or an Authorization: Bearer token.
 */

import { NextResponse, type NextRequest } from "next/server";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasSessionCookie = request.cookies
    .getAll()
    .some((c) => c.name.startsWith("sb-") && c.name.endsWith("-auth-token"));
  const hasBearer = Boolean(request.headers.get("authorization")?.toLowerCase().startsWith("bearer "));

  if (!hasSessionCookie && !hasBearer) {
    console.error(`[proxy] DENIED (401): no Supabase session cookie or Bearer token for ${pathname}`);
    if (pathname.startsWith("/api/admin/")) {
      return NextResponse.json({ error: "Authentication required", code: "UNAUTHENTICATED" }, { status: 401 });
    }
    const url = new URL("/login", request.url);
    url.searchParams.set("error", "forbidden");
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*"],
};
