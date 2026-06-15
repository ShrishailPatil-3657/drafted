import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { getCurrentUser, getProfile } from "@/lib/auth/current-user"
import { AppSidebar } from "@/components/app-sidebar"
import { SiteHeader } from "@/components/site-header"
import { MobileTabBar } from "@/components/drafted/mobile-tab-bar"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { PostHogIdentify } from "@/components/drafted/posthog-identify"
import { ActivityTracker } from "@/components/drafted/activity-tracker"
import { InstallPrompt } from "@/components/drafted/pwa/install-prompt"
import { BetaUI } from "@/components/drafted/beta/beta-ui-wrapper"
import { getBetaDaysRemaining } from "@/actions/beta"
import { getDashboardAccess } from "@/lib/usage"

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
  const user = await getCurrentUser()
  if (!user) redirect("/login")

  const [profile, { count: reviewCount }, { data: subscription }] =
    await Promise.all([
      getProfile(),
      supabase
        .from("posts")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id)
        .eq("status", "review"),
      supabase
        .from("subscriptions")
        .select("is_beta")
        .eq("user_id", user.id)
        .maybeSingle(),
    ])

  if (!profile?.onboarding_completed) redirect("/onboarding")

  // Hard access gate: only active/trialing plans, active beta, admins, and the
  // company domain may enter. Everyone else is sent to pricing to start a trial.
  const access = await getDashboardAccess(supabase, user.id, user.email)
  if (!access.hasAccess) {
    redirect(`/pricing?subscription=${access.betaExpired ? "beta_ended" : "required"}`)
  }

  const isBeta = subscription?.is_beta === true
  const daysRemaining = isBeta ? await getBetaDaysRemaining() : 0

  return (
    <>
    <PostHogIdentify
      userId={user.id}
      email={user.email}
      name={profile?.full_name}
    />
    <ActivityTracker />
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
      <SidebarInset className="min-w-0 pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:pb-0">
        {isBeta && <BetaUI daysRemaining={daysRemaining} />}
        <SiteHeader />
        <InstallPrompt />
        {children}
      </SidebarInset>
      <MobileTabBar />
    </SidebarProvider>
    </>
  )
}
