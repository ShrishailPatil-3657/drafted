import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"

const ADMIN_USER_ID = process.env.ADMIN_USER_ID ?? ""

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user || user.id !== ADMIN_USER_ID) {
    redirect("/dashboard")
  }

  return <>{children}</>
}
