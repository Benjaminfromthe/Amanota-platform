/**
 * GET /api/admin/ledger
 * Category-based ledger summary via get_ledger_summary(), restricted to
 * admins with `manage_ledger`. Pass ?format=csv for CSV export.
 */

import { NextRequest, NextResponse } from "next/server";
import { getAdminContext } from "@/lib/admin-auth";
import { adminErrorResponse } from "@/lib/admin-api";

function csvCell(value: unknown): string {
  const str = String(value ?? "");
  return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
}

export async function GET(req: NextRequest) {
  const auth = await getAdminContext("manage_ledger");
  if (!auth.ok) return adminErrorResponse(auth);
  const { sb } = auth.ctx;

  const { data, error } = await sb.rpc("get_ledger_summary");
  if (error) {
    console.error("[admin/ledger] RPC error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const summary = typeof data === "string" ? JSON.parse(data) : data;

  if (req.nextUrl.searchParams.get("format") === "csv") {
    const rows: string[][] = [["Section", "Category / Mode", "Transactions", "Gross RWF", "Tutor 80% RWF", "Platform 20% RWF"]];
    for (const c of summary.by_category ?? []) {
      rows.push(["category", c.category, c.transaction_count, c.gross_rwf, c.tutor_rwf, c.platform_rwf]);
    }
    for (const t of summary.by_tier ?? []) {
      rows.push(["mode", t.tier_type, t.transaction_count, t.gross_rwf, t.tutor_rwf, t.platform_rwf]);
    }
    const csv = rows.map((r) => r.map(csvCell).join(",")).join("\n");
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="amanota-ledger.csv"',
      },
    });
  }

  return NextResponse.json(summary);
}
