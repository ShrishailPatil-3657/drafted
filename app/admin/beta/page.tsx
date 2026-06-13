import {
  getBetaTesters,
  getBetaFeedback,
  getBetaActivityFeed,
  getBetaApplications,
  getBetaReports,
} from "@/actions/beta"
import { BetaAdminDashboard } from "@/components/drafted/admin/beta-admin-dashboard"

export default async function AdminBetaPage() {
  const [testers, feedbackItems, activity, applications, reports] = await Promise.all([
    getBetaTesters(),
    getBetaFeedback(),
    getBetaActivityFeed(),
    getBetaApplications(),
    getBetaReports(),
  ])

  return (
    <BetaAdminDashboard
      initialTesters={testers}
      initialFeedback={feedbackItems}
      initialActivity={activity}
      applications={applications}
      initialReports={reports}
    />
  )
}
