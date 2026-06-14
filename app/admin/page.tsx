import { getAdminOverview } from "@/actions/admin"
import { Card } from "@/components/ui/card"

function StatCard({
  label,
  value,
  subtext,
}: {
  label: string
  value: string | number
  subtext?: string
}) {
  return (
    <Card className="gap-2 p-5">
      <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </span>
      <span className="text-3xl font-semibold tabular-nums tracking-tight">
        {value}
      </span>
      {subtext ? (
        <span className="text-xs text-muted-foreground">{subtext}</span>
      ) : null}
    </Card>
  )
}

export default async function AdminOverviewPage() {
  const o = await getAdminOverview()

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Overview</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          How people are using Drafted right now.
        </p>
      </div>

      <section className="space-y-3">
        <h2 className="text-sm font-medium text-muted-foreground">People</h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard label="Total users" value={o.totalUsers} />
          <StatCard label="Active today" value={o.activeToday} />
          <StatCard label="Active this week" value={o.activeLast7d} />
          <StatCard
            label="Admins"
            value={o.adminUsers}
            subtext={`${o.paidUsers} paid · ${o.betaUsers} beta`}
          />
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-medium text-muted-foreground">LinkedIn</h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard label="Accounts connected" value={o.linkedinConnected} />
          <StatCard
            label="Published to LinkedIn"
            value={o.publishedToLinkedin}
            subtext="users who shipped a post"
          />
          <StatCard label="Posts generated" value={o.postsGenerated} />
          <StatCard label="Posts published" value={o.postsPublished} />
        </div>
      </section>
    </div>
  )
}
