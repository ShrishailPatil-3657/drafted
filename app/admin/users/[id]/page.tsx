import { notFound } from "next/navigation"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { getAdminUserDetail } from "@/actions/admin"
import { AdminToggle } from "@/components/drafted/admin/admin-toggle"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  formatDate,
  formatDateTime,
  formatDuration,
  formatRelative,
} from "@/lib/admin/format"

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <Card className="gap-1.5 p-4">
      <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </span>
      <span className="text-2xl font-semibold tabular-nums tracking-tight">
        {value}
      </span>
    </Card>
  )
}

export default async function AdminUserDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const detail = await getAdminUserDetail(id)
  if (!detail) notFound()

  const { user, events, sessions, posts, linkedin } = detail

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <Link
        href="/admin/users"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        All users
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {user.name || user.email || "Unknown user"}
          </h1>
          {user.name && user.email ? (
            <p className="mt-1 text-sm text-muted-foreground">{user.email}</p>
          ) : null}
          <div className="mt-3 flex flex-wrap gap-1.5">
            {user.isAdmin ? <Badge>Admin</Badge> : null}
            {user.isPaid ? <Badge variant="secondary">{user.plan}</Badge> : null}
            {user.isBeta ? <Badge variant="outline">Beta</Badge> : null}
            {user.onboardingCompleted ? null : (
              <Badge variant="outline">Onboarding incomplete</Badge>
            )}
          </div>
        </div>
        <AdminToggle userId={user.id} isAdmin={user.isAdmin} />
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Time spent" value={formatDuration(user.timeSpentMs)} />
        <Stat label="Posts generated" value={user.postsGenerated} />
        <Stat label="Published to LinkedIn" value={user.postsPublishedToLinkedin} />
        <Stat label="Last seen" value={formatRelative(user.lastSeenAt)} />
      </div>

      <section className="space-y-3">
        <h2 className="text-sm font-medium text-muted-foreground">Account</h2>
        <Card className="divide-y divide-border/60 p-0 text-sm">
          <Row label="Signed up" value={formatDate(user.signupAt)} />
          <Row label="Last sign-in" value={formatDateTime(user.lastSignInAt)} />
          <Row
            label="LinkedIn"
            value={
              linkedin?.connected
                ? `Connected${linkedin.name ? ` · ${linkedin.name}` : ""}`
                : linkedin
                  ? "Token expired"
                  : "Not connected"
            }
          />
          {linkedin?.connectedAt ? (
            <Row label="Connected on" value={formatDate(linkedin.connectedAt)} />
          ) : null}
        </Card>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-medium text-muted-foreground">
          Login activity
        </h2>
        <Card className="p-0">
          {events.length === 0 ? (
            <p className="px-4 py-6 text-sm text-muted-foreground">
              No login events recorded yet.
            </p>
          ) : (
            <ul className="divide-y divide-border/60">
              {events.map((e, i) => (
                <li
                  key={i}
                  className="flex items-center justify-between px-4 py-2.5 text-sm"
                >
                  <span className="capitalize">{e.eventType}</span>
                  <span className="text-muted-foreground">
                    {formatDateTime(e.createdAt)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-medium text-muted-foreground">
          Sessions ({sessions.length})
        </h2>
        <Card className="p-0">
          {sessions.length === 0 ? (
            <p className="px-4 py-6 text-sm text-muted-foreground">
              No sessions recorded yet.
            </p>
          ) : (
            <ul className="divide-y divide-border/60">
              {sessions.map((s, i) => (
                <li
                  key={i}
                  className="flex items-center justify-between px-4 py-2.5 text-sm"
                >
                  <span className="text-muted-foreground">
                    {formatDateTime(s.startedAt)}
                  </span>
                  <span className="tabular-nums">
                    {formatDuration(s.durationMs)}
                    {s.endedAt ? "" : " · active"}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-medium text-muted-foreground">
          Posts ({posts.length})
        </h2>
        <Card className="p-0">
          {posts.length === 0 ? (
            <p className="px-4 py-6 text-sm text-muted-foreground">
              No posts yet.
            </p>
          ) : (
            <ul className="divide-y divide-border/60">
              {posts.slice(0, 30).map((p) => (
                <li
                  key={p.id}
                  className="flex items-center justify-between px-4 py-2.5 text-sm"
                >
                  <span className="flex items-center gap-2">
                    <span className="capitalize">{p.status}</span>
                    {p.publishedToLinkedin ? (
                      <Badge variant="secondary">On LinkedIn</Badge>
                    ) : null}
                  </span>
                  <span className="text-muted-foreground">
                    {formatDate(p.createdAt)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </section>
    </div>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between px-4 py-2.5">
      <span className="text-muted-foreground">{label}</span>
      <span>{value}</span>
    </div>
  )
}
