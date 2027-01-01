import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdminContext } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

/**
 * Server-enforced guard for /admin, /admin/ledger, and /admin/migration.
 * Defensive against schema drift: a missing 007 column never turns an
 * authenticated admin into a false 403.
 */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const auth = await getAdminContext();
  if (!auth.ok) {
    console.error(`[admin/layout] redirecting to /login?error=forbidden (${auth.status}/${auth.code}): ${auth.error}`);
    redirect("/login?error=forbidden");
  }
  return (
    <>
      {auth.ctx.migrationNotice && (
        <div
          role="status"
          style={{
            backgroundColor: "var(--color-secondary-container)",
            color: "var(--color-on-secondary-container)",
            padding: "0.625rem 1.5rem",
            fontFamily: "var(--font-body)",
            fontSize: "0.8125rem",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            gap: "0.5rem",
            flexWrap: "wrap",
          }}
        >
          <span>{auth.ctx.migrationNotice}</span>
          <Link href="/admin/migration" style={{ fontWeight: 700, textDecoration: "underline", color: "inherit" }}>
            View migration steps →
          </Link>
        </div>
      )}
      {children}
    </>
  );
}
