import { redirect } from "next/navigation";
import { getAdminContext } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

/**
 * Server-enforced guard for /admin and /admin/ledger.
 * Verifies the Supabase session and DB profiles.role === 'admin'.
 */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const auth = await getAdminContext();
  if (!auth.ok) redirect("/login?error=forbidden");
  return <>{children}</>;
}
