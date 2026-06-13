"use client"

import { useState, useEffect } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { approveBetaApplication, createBetaInvite, getBetaActivityFeed } from "@/actions/beta"
import type { BetaTester, BetaFeedbackItem, BetaActivityEvent, BetaReportItem } from "@/actions/beta"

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

function reportBadge(type: string) {
  if (type === "bug") return { background: "oklch(0.25 0.1 25 / 35%)", color: "oklch(0.72 0.13 25)" }
  if (type === "feature") return { background: "oklch(0.25 0.08 280 / 35%)", color: "oklch(0.74 0.12 280)" }
  return { background: "oklch(0.22 0.04 240 / 50%)", color: "oklch(0.64 0.05 240)" }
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

  useEffect(() => {
    const interval = setInterval(async () => {
      const fresh = await getBetaActivityFeed()
      setActivity(fresh)
    }, 60000)
    return () => clearInterval(interval)
  }, [])

  const [inviteUrl, setInviteUrl] = useState<string | null>(null)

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
    <div
      className="min-h-screen p-6 md:p-10"
      style={{ background: "oklch(0.07 0.005 240)" }}
    >
      <div className="max-w-5xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1
              className="text-xl font-semibold tracking-tight"
              style={{ color: "oklch(0.92 0.005 240)" }}
            >
              Beta Dashboard
            </h1>
            <p
              className="text-sm mt-1"
              style={{ color: "oklch(0.45 0.008 240)" }}
            >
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
                  className="text-xs"
                  style={{ color: "oklch(0.65 0.12 145)" }}
                >
                  {copyMsg}
                </motion.span>
              )}
            </AnimatePresence>
            <button
              type="button"
              onClick={handleGenerateInvite}
              className="px-4 py-2 text-xs font-medium rounded-lg transition-colors"
              style={{
                background: "oklch(0.15 0.005 240)",
                border: "1px solid oklch(1 0 0 / 10%)",
                color: "oklch(0.75 0.008 240)",
              }}
            >
              Generate invite link
            </button>
          </div>
        </div>

        {/* Invite URL display (fallback when clipboard is blocked) */}
        {inviteUrl && (
          <div
            className="rounded-xl p-4 flex items-center gap-3"
            style={{ background: "oklch(0.11 0.005 240)", border: "1px solid oklch(1 0 0 / 8%)" }}
          >
            <input
              readOnly
              value={inviteUrl}
              onClick={(e) => (e.target as HTMLInputElement).select()}
              className="flex-1 bg-transparent text-xs font-mono focus:outline-none"
              style={{ color: "oklch(0.7 0.008 240)" }}
            />
            <button
              type="button"
              onClick={() => navigator.clipboard.writeText(inviteUrl).catch(() => {})}
              className="shrink-0 px-3 py-1 text-xs rounded-lg transition-colors"
              style={{ background: "oklch(0.18 0.005 240)", color: "oklch(0.65 0.008 240)" }}
            >
              Copy
            </button>
          </div>
        )}

        {/* Pending applications */}
        {pendingApps.length > 0 && (
          <div
            className="rounded-xl p-4 space-y-3"
            style={{
              background: "oklch(0.11 0.005 240)",
              border: "1px solid oklch(0.8 0.12 60 / 20%)",
            }}
          >
            <p
              className="text-xs font-medium uppercase tracking-widest"
              style={{ color: "oklch(0.7 0.08 60)" }}
            >
              {pendingApps.length} pending application
              {pendingApps.length !== 1 ? "s" : ""}
            </p>
            {pendingApps.map((app) => (
              <div key={app.id} className="flex items-start justify-between gap-4">
                <div>
                  <p
                    className="text-sm font-medium"
                    style={{ color: "oklch(0.85 0.006 240)" }}
                  >
                    {app.name}
                  </p>
                  <p
                    className="text-xs"
                    style={{ color: "oklch(0.45 0.008 240)" }}
                  >
                    {app.email}
                  </p>
                  {app.reason && (
                    <p
                      className="text-xs mt-1 max-w-md"
                      style={{ color: "oklch(0.55 0.008 240)" }}
                    >
                      {app.reason}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => handleApprove(app.id)}
                  disabled={approving === app.id}
                  className="shrink-0 px-3 py-1.5 text-xs font-medium rounded-lg disabled:opacity-40 transition-colors"
                  style={{
                    background: "oklch(0.18 0.005 240)",
                    border: "1px solid oklch(1 0 0 / 10%)",
                    color: "oklch(0.82 0.006 240)",
                  }}
                >
                  {approving === app.id ? "Sending…" : "Approve + send invite"}
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Tabs */}
        <div
          className="flex gap-1 p-1 rounded-xl w-fit"
          style={{ background: "oklch(0.11 0.005 240)" }}
        >
          {(["testers", "reports", "feedback", "activity"] as Tab[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className="px-4 py-2 text-xs font-medium rounded-lg capitalize transition-all"
              style={
                tab === t
                  ? {
                      background: "oklch(0.18 0.005 240)",
                      color: "oklch(0.88 0.005 240)",
                    }
                  : { color: "oklch(0.45 0.008 240)" }
              }
            >
              {t}
            </button>
          ))}
        </div>

        {/* Tab: Testers */}
        {tab === "testers" && (
          <div
            className="rounded-xl overflow-hidden"
            style={{ border: "1px solid oklch(1 0 0 / 8%)" }}
          >
            <table className="w-full text-xs">
              <thead>
                <tr
                  style={{
                    background: "oklch(0.11 0.005 240)",
                    borderBottom: "1px solid oklch(1 0 0 / 8%)",
                  }}
                >
                  {["Name", "Email", "Signed up", "Last active", "Posts", "Feedback"].map(
                    (h) => (
                      <th
                        key={h}
                        className="text-left px-4 py-3 font-medium uppercase tracking-widest"
                        style={{ color: "oklch(0.38 0.006 240)" }}
                      >
                        {h}
                      </th>
                    )
                  )}
                </tr>
              </thead>
              <tbody>
                {testers.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-8 text-center"
                      style={{ color: "oklch(0.38 0.006 240)" }}
                    >
                      No beta testers yet.
                    </td>
                  </tr>
                ) : (
                  testers.map((t, i) => (
                    <tr
                      key={t.userId}
                      style={{
                        background:
                          i % 2 === 0
                            ? "oklch(0.09 0.005 240)"
                            : "oklch(0.10 0.005 240)",
                        borderBottom: "1px solid oklch(1 0 0 / 5%)",
                      }}
                    >
                      <td
                        className="px-4 py-3 font-medium"
                        style={{ color: "oklch(0.82 0.006 240)" }}
                      >
                        {t.name}
                      </td>
                      <td
                        className="px-4 py-3"
                        style={{ color: "oklch(0.5 0.008 240)" }}
                      >
                        {t.email}
                      </td>
                      <td
                        className="px-4 py-3"
                        style={{ color: "oklch(0.45 0.008 240)" }}
                      >
                        {t.signedUpAt ? timeAgo(t.signedUpAt) : "—"}
                      </td>
                      <td
                        className="px-4 py-3"
                        style={{ color: "oklch(0.45 0.008 240)" }}
                      >
                        {t.lastActiveAt ? timeAgo(t.lastActiveAt) : "—"}
                      </td>
                      <td
                        className="px-4 py-3"
                        style={{ color: "oklch(0.55 0.008 240)" }}
                      >
                        {t.postsGenerated}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className="px-2 py-0.5 rounded text-[10px] font-medium"
                          style={
                            t.feedbackSubmitted
                              ? {
                                  background: "oklch(0.18 0.08 145 / 30%)",
                                  color: "oklch(0.65 0.12 145)",
                                }
                              : {
                                  background: "oklch(0.15 0.005 240)",
                                  color: "oklch(0.38 0.006 240)",
                                }
                          }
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
              <p
                className="text-sm text-center py-12"
                style={{ color: "oklch(0.38 0.006 240)" }}
              >
                No reports yet.
              </p>
            ) : (
              reports.map((r) => {
                const badge = reportBadge(r.type)
                return (
                  <div
                    key={r.id}
                    className="rounded-xl p-4 flex gap-4"
                    style={{
                      background: "oklch(0.11 0.005 240)",
                      border: "1px solid oklch(1 0 0 / 8%)",
                    }}
                  >
                    <span
                      className="shrink-0 px-2.5 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wide h-fit"
                      style={badge}
                    >
                      {r.type}
                    </span>
                    <div className="flex-1 min-w-0 space-y-1">
                      <p
                        className="text-sm"
                        style={{ color: "oklch(0.78 0.006 240)" }}
                      >
                        {r.message}
                      </p>
                      <div className="flex items-center gap-2">
                        <span
                          className="text-xs font-medium"
                          style={{ color: "oklch(0.55 0.008 240)" }}
                        >
                          {r.userName}
                        </span>
                        <span style={{ color: "oklch(0.28 0.005 240)" }}>·</span>
                        <span
                          className="text-xs"
                          style={{ color: "oklch(0.38 0.006 240)" }}
                        >
                          {timeAgo(r.createdAt)}
                        </span>
                      </div>
                    </div>
                  </div>
                )
              })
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
                  className="px-3 py-1.5 text-xs font-medium rounded-lg transition-colors capitalize"
                  style={
                    feedbackSort === s
                      ? {
                          background: "oklch(0.18 0.005 240)",
                          color: "oklch(0.82 0.006 240)",
                          border: "1px solid oklch(1 0 0 / 12%)",
                        }
                      : {
                          background: "oklch(0.11 0.005 240)",
                          color: "oklch(0.45 0.008 240)",
                          border: "1px solid oklch(1 0 0 / 8%)",
                        }
                  }
                >
                  Sort by {s === "pay" ? "pay likelihood" : s}
                </button>
              ))}
            </div>

            {sortedFeedback.length === 0 ? (
              <p
                className="text-sm text-center py-12"
                style={{ color: "oklch(0.38 0.006 240)" }}
              >
                No feedback yet.
              </p>
            ) : (
              sortedFeedback.map((f) => (
                <div
                  key={f.id}
                  className="rounded-xl p-5 space-y-4"
                  style={{
                    background: "oklch(0.11 0.005 240)",
                    border: "1px solid oklch(1 0 0 / 8%)",
                  }}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <p
                        className="text-sm font-medium"
                        style={{ color: "oklch(0.85 0.006 240)" }}
                      >
                        {f.userName}
                      </p>
                      <p
                        className="text-xs mt-0.5"
                        style={{ color: "oklch(0.38 0.006 240)" }}
                      >
                        {timeAgo(f.submittedAt)}
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="text-sm" style={{ color: "#f59e0b" }}>
                        {"★".repeat(f.rating)}
                        <span style={{ color: "oklch(0.25 0.005 240)" }}>
                          {"★".repeat(5 - f.rating)}
                        </span>
                      </span>
                      <span
                        className="px-2.5 py-1 rounded-lg text-xs font-semibold"
                        style={
                          f.payLikelihood >= 7
                            ? {
                                background: "oklch(0.18 0.08 145 / 30%)",
                                color: "oklch(0.65 0.12 145)",
                              }
                            : {
                                background: "oklch(0.15 0.005 240)",
                                color: "oklch(0.45 0.008 240)",
                              }
                        }
                      >
                        {f.payLikelihood}/10
                      </span>
                    </div>
                  </div>
                  <div
                    className="space-y-2 text-sm"
                    style={{ color: "oklch(0.6 0.008 240)" }}
                  >
                    <p>
                      <span
                        className="font-medium"
                        style={{ color: "oklch(0.45 0.008 240)" }}
                      >
                        Valuable:{" "}
                      </span>
                      {f.mostValuable}
                    </p>
                    {f.frustrating && (
                      <p>
                        <span
                          className="font-medium"
                          style={{ color: "oklch(0.45 0.008 240)" }}
                        >
                          Frustrating:{" "}
                        </span>
                        {f.frustrating}
                      </p>
                    )}
                    {f.missingFeature && (
                      <p>
                        <span
                          className="font-medium"
                          style={{ color: "oklch(0.45 0.008 240)" }}
                        >
                          Missing:{" "}
                        </span>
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
            <p
              className="text-xs"
              style={{ color: "oklch(0.38 0.006 240)" }}
            >
              Auto-refreshes every 60s
            </p>
            {activity.length === 0 ? (
              <p
                className="text-sm text-center py-12"
                style={{ color: "oklch(0.38 0.006 240)" }}
              >
                No activity yet.
              </p>
            ) : (
              activity.map((e) => (
                <div
                  key={e.id}
                  className="flex items-center gap-3 px-4 py-3 rounded-xl"
                  style={{
                    background: "oklch(0.10 0.005 240)",
                    border: "1px solid oklch(1 0 0 / 6%)",
                  }}
                >
                  <div
                    className="h-7 w-7 rounded-full flex items-center justify-center text-xs font-semibold shrink-0"
                    style={{
                      background: "oklch(0.18 0.005 240)",
                      color: "oklch(0.65 0.008 240)",
                    }}
                  >
                    {e.userName.charAt(0).toUpperCase()}
                  </div>
                  <span
                    className="text-sm flex-1"
                    style={{ color: "oklch(0.7 0.008 240)" }}
                  >
                    <span
                      className="font-medium"
                      style={{ color: "oklch(0.85 0.006 240)" }}
                    >
                      {e.userName}
                    </span>{" "}
                    {eventLabel(e)}
                  </span>
                  <span
                    className="text-xs shrink-0"
                    style={{ color: "oklch(0.38 0.006 240)" }}
                  >
                    {timeAgo(e.createdAt)}
                  </span>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  )
}
