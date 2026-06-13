import { requireAdmin } from "@/lib/auth/is-admin"

export default async function AdminBetaLayout({
  children,
}: {
  children: React.ReactNode
}) {
  await requireAdmin()
  return <>{children}</>
}
