/**
 * GET/PATCH /api/admin/bookings
 * Inspect all purchases and transition payment/fulfillment status.
 */

import { NextRequest, NextResponse } from "next/server";
import { getAdminContext, writeAuditLog } from "@/lib/admin-auth";
import { ADMIN_BOOKING_STATUSES, type AdminBookingStatus } from "@/lib/roles";

export async function GET() {
  const auth = await getAdminContext("manage_bookings");
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { sb } = auth.ctx;

  const { data, error } = await sb
    .from("bookings")
    .select("*, lessons(title, course_code, category), profiles(full_name, email)")
    .order("created_at", { ascending: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ bookings: data ?? [] });
}

export async function PATCH(req: NextRequest) {
  const auth = await getAdminContext("manage_bookings");
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { ctx } = auth;

  let body: { bookingId?: string; status?: AdminBookingStatus; note?: string };
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  if (!body.bookingId) return NextResponse.json({ error: "bookingId is required" }, { status: 400 });
  if (!body.status || !ADMIN_BOOKING_STATUSES.includes(body.status)) {
    return NextResponse.json({ error: "Invalid booking status" }, { status: 400 });
  }

  const { data: before, error: fetchError } = await ctx.sb.from("bookings").select("*").eq("id", body.bookingId).single();
  if (fetchError || !before) return NextResponse.json({ error: "Booking not found" }, { status: 404 });

  const { data: updated, error } = await ctx.sb
    .from("bookings")
    .update({ status: body.status })
    .eq("id", body.bookingId)
    .select("*")
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const audit = await writeAuditLog(ctx, "booking.status", "booking", body.bookingId, {
    before: before.status,
    after: body.status,
    note: body.note ?? null,
  });
  if (audit.error) return NextResponse.json({ error: audit.error }, { status: 500 });
  return NextResponse.json({ booking: updated });
}
