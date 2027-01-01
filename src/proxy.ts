/**
 * src/proxy.ts — Coarse server-side guard for admin surfaces.
 * Definitive session + DB role/capability checks happen in
 * src/app/admin/layout.tsx and every /api/admin/* route handler.
 */

import { NextResponse, type NextRequest } from "next/server";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const cookies = request.cookies;
  const hasSessionCookie = cookies.getAll().some((c) => c.name.startsWith("sb-") && c.name.endsWith("-auth-token"));

  if (!hasSessionCookie) {
    if (pathname.startsWith("/api/admin/")) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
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
