import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { AppSidebar } from "@/components/app-sidebar"
import { SiteHeader } from "@/components/site-header"
import { MobileTabBar } from "@/components/drafted/mobile-tab-bar"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { PostHogIdentify } from "@/components/drafted/posthog-identify"

/**
 * The shared app shell — sidebar + header — for every page under /dashboard.
 * Auth and onboarding guards live here so they cover all dashboard pages.
 */
export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect("/login")

  const [{ data: profile }, { count: reviewCount }] = await Promise.all([
    supabase
      .from("profiles")
      .select("onboarding_completed, full_name, avatar_url")
      .eq("id", user.id)
      .single(),
    supabase
      .from("posts")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("status", "review"),
  ])

  if (!profile?.onboarding_completed) redirect("/onboarding")

  return (
    <>
    <PostHogIdentify
      userId={user.id}
      email={user.email}
      name={profile?.full_name}
    />
    <SidebarProvider
      style={
        {
          "--sidebar-width": "calc(var(--spacing) * 64)",
          "--header-height": "calc(var(--spacing) * 12)",
        } as React.CSSProperties
      }
    >
      <AppSidebar
        variant="inset"
        reviewCount={reviewCount ?? 0}
        user={{
          name: profile?.full_name ?? user.email?.split("@")[0] ?? "You",
          email: user.email ?? "",
          avatar: profile?.avatar_url ?? "",
        }}
      />
      <SidebarInset className="pb-16 md:pb-0">
        <SiteHeader />
        {children}
      </SidebarInset>
      <MobileTabBar />
    </SidebarProvider>
    </>
  )
}
