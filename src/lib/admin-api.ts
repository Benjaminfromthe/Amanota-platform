import { NextResponse } from "next/server";
import type { AdminAuthResult } from "./admin-auth";

/** Structured JSON error response for /api/admin/* routes. */
export function adminErrorResponse(auth: Extract<AdminAuthResult, { ok: false }>) {
  return NextResponse.json(
    { error: auth.error, code: auth.code },
    { status: auth.status }
  );
}
