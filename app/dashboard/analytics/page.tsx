import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import type { EditDiff } from '@/types/voice'
import { BarChart2Icon, CheckCircleIcon, TrendingUpIcon, MessageSquareIcon, PenLineIcon } from 'lucide-react'
import { Separator } from '@/components/ui/separator'

export const metadata = { title: 'Analytics — Drafted OS' }

export default async function AnalyticsPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [postsResult, analyticsResult, feedbackResult] = await Promise.all([
    supabase
      .from('posts')
      .select('status, quality_signal, published_at, created_at')
      .eq('user_id', user.id),
    supabase
      .from('post_analytics')
      .select('recognition_score, first_draft_accepted, edit_diff, created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(50),
    supabase
      .from('generation_feedback')
      .select('reason, created_at')
      .eq('user_id', user.id)
      .not('reason', 'is', null)
      .order('created_at', { ascending: false })
      .limit(100),
  ])

  const posts = postsResult.data ?? []
  const analytics = analyticsResult.data ?? []
  const feedback = feedbackResult.data ?? []

  // Post stats
  const publishedPosts = posts.filter((p) => p.status === 'published')
  const totalPublished = publishedPosts.length
  const goodPosts = publishedPosts.filter((p) => p.quality_signal === 'good').length
  const badPosts = publishedPosts.filter((p) => p.quality_signal === 'bad').length
  const totalRatedPublished = goodPosts + badPosts
  // Use rated posts as the denominator — unrated published posts don't count against approval
  const approvalRate = totalRatedPublished > 0 ? Math.round((goodPosts / totalRatedPublished) * 100) : null

  // First draft acceptance rate
  const withAcceptance = analytics.filter((a) => a.first_draft_accepted != null)
  const acceptedCount = withAcceptance.filter((a) => a.first_draft_accepted).length
  const firstDraftRate = withAcceptance.length > 0 ? Math.round((acceptedCount / withAcceptance.length) * 100) : null

  // Recognition scores
  const withScore = analytics.filter((a) => a.recognition_score != null)
  const avgRecognition =
    withScore.length > 0
      ? (withScore.reduce((s, a) => s + (a.recognition_score ?? 0), 0) / withScore.length).toFixed(1)
      : null

  // Edit patterns (from edit_diff)
  const withDiff = analytics.filter((a) => a.edit_diff != null)
  const hookChanges = withDiff.filter((a) => (a.edit_diff as EditDiff | null)?.hook_changed).length
  const hookChangeRate = withDiff.length > 0 ? Math.round((hookChanges / withDiff.length) * 100) : null

  // Publishing cadence — posts per week (last 4 weeks)
  const fourWeeksAgo = new Date(Date.now() - 28 * 24 * 60 * 60 * 1000)
  const recentPosts = publishedPosts.filter((p) => p.published_at && new Date(p.published_at) > fourWeeksAgo)
  const weeklyRate = recentPosts.length > 0 ? (recentPosts.length / 4).toFixed(1) : null

  // Rejection reasons breakdown
  const reasonCounts: Record<string, number> = {}
  for (const f of feedback) {
    if (f.reason) reasonCounts[f.reason] = (reasonCounts[f.reason] ?? 0) + 1
  }
  const topReasons = Object.entries(reasonCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
  const totalRejections = feedback.length

  // Recognition trend (last 10 scored posts, oldest→newest for the chart)
  const recentScored = withScore.slice(0, 10).reverse()

  const hasAnyData = totalPublished > 0 || analytics.length > 0

  if (!hasAnyData) {
    return <EmptyState />
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 space-y-10">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Analytics</h1>
        <p className="mt-1 text-sm text-muted-foreground">What the data says about your content and voice.</p>
      </div>

      {/* Top-line metrics */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <MetricCard
          label="Posts published"
          value={totalPublished > 0 ? String(totalPublished) : '—'}
          subtext={totalRatedPublished > 0 ? `${totalRatedPublished} rated` : undefined}
        />
        <MetricCard
          label="First draft kept"
          value={firstDraftRate !== null ? `${firstDraftRate}%` : '—'}
          subtext={withAcceptance.length > 0 ? `from ${withAcceptance.length} scored` : undefined}
        />
        <MetricCard
          label="Recognition avg"
          value={avgRecognition !== null ? `${avgRecognition}/10` : '—'}
          subtext={withScore.length > 0 ? `${withScore.length} posts scored` : undefined}
        />
        <MetricCard
          label="Posts / week"
          value={weeklyRate !== null ? weeklyRate : '—'}
          subtext="last 4 weeks"
        />
      </div>

      {/* Recognition trend */}
      {recentScored.length > 0 && (
        <>
          <Separator />
          <section className="space-y-4">
            <div className="flex items-center gap-2">
              <TrendingUpIcon className="h-4 w-4 text-muted-foreground" />
              <h2 className="text-sm font-medium text-foreground">Recognition score — last {recentScored.length} posts</h2>
            </div>
            <div className="flex items-end gap-2">
              {recentScored.map((row, i) => {
                const score = row.recognition_score ?? 0
                const color = score >= 7 ? 'bg-green-500' : score >= 5 ? 'bg-yellow-500' : 'bg-red-500'
                return (
                  <div key={i} className="flex flex-col items-center gap-1">
                    <span className="text-xs tabular-nums text-muted-foreground">{score}</span>
                    <div
                      className={`w-8 rounded-sm ${color} opacity-75`}
                      style={{ height: `${Math.max(4, score * 5)}px` }}
                    />
                  </div>
                )
              })}
            </div>
            {avgRecognition && (
              <p className="text-xs text-muted-foreground">
                Average: <span className="text-foreground">{avgRecognition}/10</span>
                {Number(avgRecognition) >= 7 && (
                  <span className="ml-2 text-green-500/70">Voice is landing well.</span>
                )}
                {Number(avgRecognition) >= 5 && Number(avgRecognition) < 7 && (
                  <span className="ml-2 text-yellow-500/70">Still calibrating — keep publishing.</span>
                )}
                {Number(avgRecognition) < 5 && (
                  <span className="ml-2 text-red-400/70">Voice needs more input — retrain your profile.</span>
                )}
              </p>
            )}
          </section>
        </>
      )}

      {/* Post quality */}
      {totalRatedPublished > 0 && (
        <>
          <Separator />
          <section className="space-y-4">
            <div className="flex items-center gap-2">
              <CheckCircleIcon className="h-4 w-4 text-muted-foreground" />
              <h2 className="text-sm font-medium text-foreground">Post quality ratings</h2>
            </div>
            <div className="space-y-2.5">
              {approvalRate !== null && (
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">Rated good</span>
                    <span className="tabular-nums text-muted-foreground">{goodPosts} / {goodPosts + badPosts}</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-muted">
                    <div
                      className="h-2 rounded-full bg-green-500/70"
                      style={{ width: `${approvalRate}%` }}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">{approvalRate}% approval rate</p>
                </div>
              )}
            </div>
          </section>
        </>
      )}

      {/* First draft acceptance */}
      {firstDraftRate !== null && (
        <>
          <Separator />
          <section className="space-y-4">
            <div className="flex items-center gap-2">
              <BarChart2Icon className="h-4 w-4 text-muted-foreground" />
              <h2 className="text-sm font-medium text-foreground">First draft acceptance</h2>
            </div>
            <div className="rounded-xl border border-border bg-card p-4 space-y-3">
              <div className="flex items-end gap-3">
                <span className="text-4xl font-semibold text-foreground tabular-nums">{firstDraftRate}%</span>
                <p className="text-xs text-muted-foreground leading-snug mb-1">of posts published<br />without edits</p>
              </div>
              <div className="h-2 w-full rounded-full bg-muted">
                <div
                  className="h-2 rounded-full bg-muted-foreground"
                  style={{ width: `${firstDraftRate}%` }}
                />
              </div>
              <p className="text-xs text-muted-foreground">
                {firstDraftRate >= 70
                  ? 'Voice is dialed in. The AI writes it, you publish it.'
                  : firstDraftRate >= 40
                  ? 'Getting there — minor tweaks before publishing.'
                  : 'High edit rate. Try giving more context when capturing thoughts.'}
              </p>
            </div>
            {hookChangeRate !== null && withDiff.length >= 3 && (
              <p className="text-xs text-muted-foreground">
                Hook changed on <span className="text-foreground">{hookChangeRate}%</span> of posts — the opening line is where most editing happens.
              </p>
            )}
          </section>
        </>
      )}

      {/* Rejection intelligence */}
      {topReasons.length > 0 && (
        <>
          <Separator />
          <section className="space-y-4">
            <div className="flex items-center gap-2">
              <MessageSquareIcon className="h-4 w-4 text-muted-foreground" />
              <h2 className="text-sm font-medium text-foreground">Why posts get rejected</h2>
            </div>
            <div className="space-y-2">
              {topReasons.map(([reason, count]) => {
                const pct = Math.round((count / totalRejections) * 100)
                return (
                  <div key={reason} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">{reason}</span>
                      <span className="tabular-nums text-muted-foreground">{count}×</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-muted">
                      <div
                        className="h-1.5 rounded-full bg-muted-foreground"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
            <p className="text-xs text-muted-foreground">
              Based on {totalRejections} rejection{totalRejections !== 1 ? 's' : ''} with feedback. This trains the AI over time.
            </p>
          </section>
        </>
      )}

      {/* Publishing cadence */}
      {weeklyRate !== null && (
        <>
          <Separator />
          <section className="space-y-4">
            <div className="flex items-center gap-2">
              <PenLineIcon className="h-4 w-4 text-muted-foreground" />
              <h2 className="text-sm font-medium text-foreground">Publishing cadence</h2>
            </div>
            <div className="rounded-xl border border-border bg-card p-4">
              <p className="text-3xl font-semibold text-foreground tabular-nums">{weeklyRate}×</p>
              <p className="text-xs text-muted-foreground mt-0.5">posts per week, last 4 weeks</p>
              <p className="mt-3 text-xs text-muted-foreground">
                {Number(weeklyRate) >= 3
                  ? 'Consistent. This is how you build an audience.'
                  : Number(weeklyRate) >= 1
                  ? 'Decent cadence. Aim for 3+ posts a week.'
                  : 'Low cadence. The algorithm rewards consistency.'}
              </p>
            </div>
          </section>
        </>
      )}
    </div>
  )
}

function MetricCard({ label, value, subtext }: { label: string; value: string; subtext?: string }) {
  return (
    <div className="rounded-xl border border-border bg-card px-4 py-3">
      <p className="text-xl font-semibold text-foreground tabular-nums">{value}</p>
      <p className="text-xs text-muted-foreground mt-0.5">{label}</p>
      {subtext && <p className="text-[10px] text-muted-foreground/60 mt-0.5">{subtext}</p>}
    </div>
  )
}

function EmptyState() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-24 text-center space-y-4">
      <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-2xl bg-muted">
        <BarChart2Icon className="size-5 text-muted-foreground" />
      </div>
      <h1 className="text-xl font-semibold text-foreground">No data yet</h1>
      <p className="text-sm text-muted-foreground max-w-sm mx-auto">
        Publish a few posts and analytics will appear here. Rejection feedback shapes your AI over time.
      </p>
    </div>
  )
}
