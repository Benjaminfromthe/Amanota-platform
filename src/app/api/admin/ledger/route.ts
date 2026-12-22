/**
 * GET /api/admin/ledger
 *
 * Server-side route — calls the get_ledger_summary() Postgres RPC
 * using the service-role key to bypass RLS on platform_ledger.
 * Restricted to the platform admin/creator email.
 */

import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { isAdminEmail } from "@/lib/platform";

export async function GET() {
  try {
    const cookieStore = await cookies();
    const authClient = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { cookies: { getAll: () => cookieStore.getAll(), setAll: () => {} } }
    );
    const { data: { user }, error: authError } = await authClient.auth.getUser();
    if (authError || !isAdminEmail(user?.email)) {
      return NextResponse.json({ error: "Admin access required" }, { status: 401 });
    }

    const sb = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { autoRefreshToken: false, persistSession: false } }
    );

    const { data, error } = await sb.rpc("get_ledger_summary");
    if (error) {
      console.error("[admin/ledger] RPC error:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(typeof data === "string" ? JSON.parse(data) : data);
  } catch (err) {
    console.error("[admin/ledger] Unexpected:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
