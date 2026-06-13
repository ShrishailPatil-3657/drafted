import { requireAdmin } from "@/lib/auth/is-admin"
import { AdminShell } from "@/components/drafted/admin/admin-shell"

/**
 * Admin-only shell for every page under /admin. Gating lives here so it covers
 * the overview, users, and beta tools alike.
 */
export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  await requireAdmin()
  return <AdminShell>{children}</AdminShell>
}
