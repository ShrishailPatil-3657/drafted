"use client"

import { useState, useEffect } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { approveBetaApplication, createBetaInvite, getBetaActivityFeed } from "@/actions/beta"
import type { BetaTester, BetaFeedbackItem, BetaActivityEvent, BetaReportItem } from "@/actions/beta"
import { cn } from "@/lib/utils"

type Tab = "testers" | "reports" | "feedback" | "activity"

type Props = {
  initialTesters: BetaTester[]
  initialFeedback: BetaFeedbackItem[]
  initialActivity: BetaActivityEvent[]
  initialReports: BetaReportItem[]
  applications: {
    id: string
    name: string
    email: string
    reason: string | null
    status: string
    appliedAt: string
  }[]
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return "just now"
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  return `${Math.floor(hrs / 24)}d ago`
}

function eventLabel(event: BetaActivityEvent): string {
  switch (event.eventType) {
    case "beta_signup":
      return "signed up for beta"
    case "feedback_submitted":
      return `submitted feedback (${(event.metadata as { rating?: number }).rating ?? "?"}★, ${(event.metadata as { pay_likelihood?: number }).pay_likelihood ?? "?"}/10)`
    case "post_generated":
      return `generated ${(event.metadata as { count?: number }).count ?? 1} post${((event.metadata as { count?: number }).count ?? 1) !== 1 ? "s" : ""}`
    case "login":
      return "logged in"
    default:
      return event.eventType
  }
}

export function BetaAdminDashboard({
  initialTesters,
  initialFeedback,
  initialActivity,
  initialReports,
  applications,
}: Props) {
  const [tab, setTab] = useState<Tab>("testers")
  const testers = initialTesters
  const feedback = initialFeedback
  const reports = initialReports
  const [activity, setActivity] = useState(initialActivity)
  const [approving, setApproving] = useState<string | null>(null)
  const [copyMsg, setCopyMsg] = useState("")
  const [feedbackSort, setFeedbackSort] = useState<"date" | "rating" | "pay">("date")
  const [inviteUrl, setInviteUrl] = useState<string | null>(null)

  useEffect(() => {
    const interval = setInterval(async () => {
      const fresh = await getBetaActivityFeed()
      setActivity(fresh)
    }, 60000)
    return () => clearInterval(interval)
  }, [])

  const handleGenerateInvite = async () => {
    const result = await createBetaInvite()
    if ("url" in result) {
      setInviteUrl(result.url)
      try {
        await navigator.clipboard.writeText(result.url)
        setCopyMsg("Copied!")
      } catch {
        setCopyMsg("Link generated — copy it below")
      }
      setTimeout(() => setCopyMsg(""), 4000)
    }
  }

  const handleApprove = async (id: string) => {
    setApproving(id)
    await approveBetaApplication(id)
    setApproving(null)
    window.location.reload()
  }

  const sortedFeedback = [...feedback].sort((a, b) => {
    if (feedbackSort === "rating") return b.rating - a.rating
    if (feedbackSort === "pay") return b.payLikelihood - a.payLikelihood
    return new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
  })

  const pendingApps = applications.filter((a) => a.status === "pending")

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            Beta Dashboard
          </h1>
          <p className="text-sm mt-1 text-muted-foreground">
            {testers.length} active tester{testers.length !== 1 ? "s" : ""} ·{" "}
            {feedback.length} feedback submission{feedback.length !== 1 ? "s" : ""}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <AnimatePresence>
            {copyMsg && (
              <motion.span
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="text-xs text-emerald-600 dark:text-emerald-400"
              >
                {copyMsg}
              </motion.span>
            )}
          </AnimatePresence>
          <button
            type="button"
            onClick={handleGenerateInvite}
            className="px-4 py-2 text-xs font-medium rounded-lg border border-border bg-background text-foreground hover:bg-muted transition-colors"
          >
            Generate invite link
          </button>
        </div>
      </div>

      {/* Invite URL display */}
      {inviteUrl && (
        <div className="rounded-xl p-4 flex items-center gap-3 bg-muted border border-border">
          <input
            readOnly
            value={inviteUrl}
            onClick={(e) => (e.target as HTMLInputElement).select()}
            className="flex-1 bg-transparent text-xs font-mono focus:outline-none text-muted-foreground"
          />
          <button
            type="button"
            onClick={() => navigator.clipboard.writeText(inviteUrl).catch(() => {})}
            className="shrink-0 px-3 py-1 text-xs rounded-lg bg-background border border-border text-muted-foreground hover:text-foreground transition-colors"
          >
            Copy
          </button>
        </div>
      )}

      {/* Pending applications */}
      {pendingApps.length > 0 && (
        <div className="rounded-xl p-4 space-y-3 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/40">
          <p className="text-xs font-medium uppercase tracking-widest text-amber-700 dark:text-amber-400">
            {pendingApps.length} pending application{pendingApps.length !== 1 ? "s" : ""}
          </p>
          {pendingApps.map((app) => (
            <div key={app.id} className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-foreground">{app.name}</p>
                <p className="text-xs text-muted-foreground">{app.email}</p>
                {app.reason && (
                  <p className="text-xs mt-1 text-muted-foreground max-w-md">{app.reason}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => handleApprove(app.id)}
                disabled={approving === app.id}
                className="shrink-0 px-3 py-1.5 text-xs font-medium rounded-lg border border-border bg-background text-foreground hover:bg-muted disabled:opacity-40 transition-colors"
              >
                {approving === app.id ? "Sending…" : "Approve + send invite"}
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 p-1 rounded-xl w-fit bg-muted">
        {(["testers", "reports", "feedback", "activity"] as Tab[]).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={cn(
              "px-4 py-2 text-xs font-medium rounded-lg capitalize transition-all",
              tab === t
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Tab: Testers */}
      {tab === "testers" && (
        <div className="rounded-xl overflow-hidden border border-border">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-muted border-b border-border">
                {["Name", "Email", "Signed up", "Last active", "Posts", "Feedback"].map((h) => (
                  <th
                    key={h}
                    className="text-left px-4 py-3 font-medium uppercase tracking-widest text-muted-foreground"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {testers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">
                    No beta testers yet.
                  </td>
                </tr>
              ) : (
                testers.map((t, i) => (
                  <tr
                    key={t.userId}
                    className={cn(
                      "border-b border-border/50 last:border-0",
                      i % 2 === 0 ? "bg-background" : "bg-muted/30"
                    )}
                  >
                    <td className="px-4 py-3 font-medium text-foreground">{t.name}</td>
                    <td className="px-4 py-3 text-muted-foreground">{t.email}</td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {t.signedUpAt ? timeAgo(t.signedUpAt) : "—"}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {t.lastActiveAt ? timeAgo(t.lastActiveAt) : "—"}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{t.postsGenerated}</td>
                    <td className="px-4 py-3">
                      <span
                        className={cn(
                          "px-2 py-0.5 rounded text-[10px] font-medium",
                          t.feedbackSubmitted
                            ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400"
                            : "bg-muted text-muted-foreground"
                        )}
                      >
                        {t.feedbackSubmitted ? "✓ Submitted" : "Pending"}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab: Reports */}
      {tab === "reports" && (
        <div className="space-y-3">
          {reports.length === 0 ? (
            <p className="text-sm text-center py-12 text-muted-foreground">No reports yet.</p>
          ) : (
            reports.map((r) => (
              <div
                key={r.id}
                className="rounded-xl p-4 flex gap-4 bg-card border border-border"
              >
                <span
                  className={cn(
                    "shrink-0 px-2.5 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wide h-fit",
                    r.type === "bug"
                      ? "bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-400"
                      : r.type === "feature"
                        ? "bg-violet-100 text-violet-700 dark:bg-violet-950/40 dark:text-violet-400"
                        : "bg-muted text-muted-foreground"
                  )}
                >
                  {r.type}
                </span>
                <div className="flex-1 min-w-0 space-y-1">
                  <p className="text-sm text-foreground">{r.message}</p>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-muted-foreground">{r.userName}</span>
                    <span className="text-muted-foreground/40">·</span>
                    <span className="text-xs text-muted-foreground/60">{timeAgo(r.createdAt)}</span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab: Feedback */}
      {tab === "feedback" && (
        <div className="space-y-4">
          <div className="flex gap-2">
            {(["date", "rating", "pay"] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setFeedbackSort(s)}
                className={cn(
                  "px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors capitalize",
                  feedbackSort === s
                    ? "bg-background border-border text-foreground shadow-sm"
                    : "bg-muted border-transparent text-muted-foreground hover:text-foreground"
                )}
              >
                Sort by {s === "pay" ? "pay likelihood" : s}
              </button>
            ))}
          </div>

          {sortedFeedback.length === 0 ? (
            <p className="text-sm text-center py-12 text-muted-foreground">No feedback yet.</p>
          ) : (
            sortedFeedback.map((f) => (
              <div key={f.id} className="rounded-xl p-5 space-y-4 bg-card border border-border">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-medium text-foreground">{f.userName}</p>
                    <p className="text-xs mt-0.5 text-muted-foreground">{timeAgo(f.submittedAt)}</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-sm text-amber-500">
                      {"★".repeat(f.rating)}
                      <span className="text-muted-foreground/30">{"★".repeat(5 - f.rating)}</span>
                    </span>
                    <span
                      className={cn(
                        "px-2.5 py-1 rounded-lg text-xs font-semibold",
                        f.payLikelihood >= 7
                          ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400"
                          : "bg-muted text-muted-foreground"
                      )}
                    >
                      {f.payLikelihood}/10
                    </span>
                  </div>
                </div>
                <div className="space-y-2 text-sm text-muted-foreground">
                  <p>
                    <span className="font-medium text-foreground/70">Valuable: </span>
                    {f.mostValuable}
                  </p>
                  {f.frustrating && (
                    <p>
                      <span className="font-medium text-foreground/70">Frustrating: </span>
                      {f.frustrating}
                    </p>
                  )}
                  {f.missingFeature && (
                    <p>
                      <span className="font-medium text-foreground/70">Missing: </span>
                      {f.missingFeature}
                    </p>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab: Activity */}
      {tab === "activity" && (
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">Auto-refreshes every 60s</p>
          {activity.length === 0 ? (
            <p className="text-sm text-center py-12 text-muted-foreground">No activity yet.</p>
          ) : (
            activity.map((e) => (
              <div
                key={e.id}
                className="flex items-center gap-3 px-4 py-3 rounded-xl bg-muted/50 border border-border/60"
              >
                <div className="h-7 w-7 rounded-full flex items-center justify-center text-xs font-semibold shrink-0 bg-muted text-muted-foreground border border-border">
                  {e.userName.charAt(0).toUpperCase()}
                </div>
                <span className="text-sm flex-1 text-muted-foreground">
                  <span className="font-medium text-foreground">{e.userName}</span>{" "}
                  {eventLabel(e)}
                </span>
                <span className="text-xs shrink-0 text-muted-foreground/60">
                  {timeAgo(e.createdAt)}
                </span>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  )
}
