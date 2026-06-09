import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import type { GeneratedVoiceProfile } from '@/types/voice'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { MicIcon, BrainIcon, PenLineIcon, BarChart2Icon, SparklesIcon } from 'lucide-react'
import Link from 'next/link'

export const metadata = { title: 'Voice Profile — Drafted OS' }

export default async function VoiceProfilePage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [vpResult, memResult, analyticsResult, postsResult] = await Promise.all([
    supabase
      .from('voice_profiles')
      .select('generated_profile, answers, updated_at, vulnerability_score, contrarian_score, specificity_score, opening_style, lesson_style, storytelling_pref, feedback_learnings')
      .eq('user_id', user.id)
      .maybeSingle(),
    supabase
      .from('founder_memory')
      .select('beliefs, anti_beliefs, recurring_themes, founder_dictionary, founder_type, story_vault')
      .eq('user_id', user.id)
      .maybeSingle(),
    supabase
      .from('post_analytics')
      .select('recognition_score, first_draft_accepted, created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(20),
    supabase
      .from('posts')
      .select('status, quality_signal')
      .eq('user_id', user.id),
  ])

  const vp = vpResult.data
  const profile = vp?.generated_profile as GeneratedVoiceProfile | null
  const memory = memResult.data
  const analytics = analyticsResult.data ?? []
  const posts = postsResult.data ?? []

  if (!profile) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-24 text-center space-y-4">
        <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center mx-auto">
          <MicIcon className="h-5 w-5 text-muted-foreground" />
        </div>
        <h1 className="text-xl font-semibold text-foreground">No voice profile yet</h1>
        <p className="text-sm text-muted-foreground">Complete the onboarding quiz to build your voice profile.</p>
        <Link href="/onboarding">
          <Button className="bg-foreground text-background hover:bg-foreground/90">Set up voice profile</Button>
        </Link>
      </div>
    )
  }

  const { founder, company, voice } = profile

  // Derived stats
  const publishedPosts = posts.filter((p) => p.status === 'published')
  const goodPosts = publishedPosts.filter((p) => p.quality_signal === 'good')
  const approvalRate = publishedPosts.length > 0 ? Math.round((goodPosts.length / publishedPosts.length) * 100) : null

  const analyticsWithScore = analytics.filter((a) => a.recognition_score != null)
  const avgRecognition =
    analyticsWithScore.length > 0
      ? (analyticsWithScore.reduce((s, a) => s + (a.recognition_score ?? 0), 0) / analyticsWithScore.length).toFixed(1)
      : null

  const analyticsWithAcceptance = analytics.filter((a) => a.first_draft_accepted != null)
  const firstDraftRate =
    analyticsWithAcceptance.length > 0
      ? Math.round(
          (analyticsWithAcceptance.filter((a) => a.first_draft_accepted).length / analyticsWithAcceptance.length) * 100
        )
      : null

  // Memory
  const beliefs = (memory?.beliefs as string[] | null) ?? []
  const antiBeliefs = (memory?.anti_beliefs as string[] | null) ?? []
  const themes = (memory?.recurring_themes as string[] | null) ?? []
  const dictionary = (memory?.founder_dictionary as Record<string, number> | null) ?? {}
  const founderType = memory?.founder_type ?? null

  const topBeliefs = beliefs.slice(0, 5)
  const topThemes = themes.slice(0, 5)
  const topPhrases = Object.entries(dictionary)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)

  const hasMemory = beliefs.length > 0 || themes.length > 0 || topPhrases.length > 0

  // Voice metrics
  const vulnerabilityScore = vp?.vulnerability_score ?? null
  const contrarianScore = vp?.contrarian_score ?? null
  const specificityScore = vp?.specificity_score ?? null
  const openingStyle = vp?.opening_style ?? null
  const lessonStyle = vp?.lesson_style ?? null
  const hasMetrics = vulnerabilityScore != null || contrarianScore != null || specificityScore != null

  const metrics = [
    { label: 'Vulnerability', value: vulnerabilityScore },
    { label: 'Contrarian edge', value: contrarianScore },
    { label: 'Specificity', value: specificityScore },
  ].filter((m): m is { label: string; value: number } => m.value != null)

  return (
    <div className="max-w-2xl mx-auto px-4 py-12 space-y-10">

      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-widest mb-2">What Drafted learned about you</p>
          <h1 className="text-2xl font-semibold text-foreground tracking-tight">{founder.name}</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {founder.role} · {company.name}
            {founderType && (
              <span className="ml-2 rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground capitalize">
                {founderType.replace(/_/g, ' ')}
              </span>
            )}
          </p>
        </div>
        <Link href="/onboarding">
          <Button variant="outline" size="sm" className="shrink-0">
            Retrain
          </Button>
        </Link>
      </div>

      {/* Live signal cards */}
      {(avgRecognition !== null || approvalRate !== null || firstDraftRate !== null) && (
        <div className="grid grid-cols-3 gap-3">
          {avgRecognition !== null && (
            <div className="rounded-xl border border-border bg-card px-4 py-3 text-center">
              <p className="text-2xl font-semibold text-foreground tabular-nums">{avgRecognition}</p>
              <p className="text-xs text-muted-foreground mt-0.5">Recognition avg</p>
            </div>
          )}
          {firstDraftRate !== null && (
            <div className="rounded-xl border border-border bg-card px-4 py-3 text-center">
              <p className="text-2xl font-semibold text-foreground tabular-nums">{firstDraftRate}%</p>
              <p className="text-xs text-muted-foreground mt-0.5">First draft kept</p>
            </div>
          )}
          {approvalRate !== null && (
            <div className="rounded-xl border border-border bg-card px-4 py-3 text-center">
              <p className="text-2xl font-semibold text-foreground tabular-nums">{approvalRate}%</p>
              <p className="text-xs text-muted-foreground mt-0.5">Rated good</p>
            </div>
          )}
        </div>
      )}

      <Separator />

      {/* Founder Memory — the "mind map" */}
      <section className="space-y-6">
        <div className="flex items-center gap-2">
          <BrainIcon className="h-4 w-4 text-muted-foreground" />
          <h2 className="text-sm font-medium text-foreground">What Drafted thinks you care about</h2>
        </div>

        {hasMemory ? (
          <div className="space-y-6">
            {topThemes.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs text-muted-foreground uppercase tracking-wide">You talk about</p>
                <div className="flex flex-wrap gap-2">
                  {topThemes.map((t, i) => (
                    <span
                      key={i}
                      className="rounded-full bg-muted border border-border px-3 py-1 text-sm text-foreground"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {topBeliefs.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs text-muted-foreground uppercase tracking-wide">Your strongest beliefs</p>
                <div className="space-y-1.5">
                  {topBeliefs.map((b, i) => (
                    <div key={i} className="flex items-start gap-2.5 rounded-lg border border-border bg-card px-3.5 py-2.5">
                      <span className="mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full bg-muted-foreground" />
                      <p className="text-sm text-foreground leading-snug">{b}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {antiBeliefs.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs text-muted-foreground uppercase tracking-wide">What you push back on</p>
                <div className="space-y-1.5">
                  {antiBeliefs.slice(0, 3).map((b, i) => (
                    <div key={i} className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 dark:border-red-900/30 dark:bg-red-950/20 px-3.5 py-2.5">
                      <span className="mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full bg-red-500/60" />
                      <p className="text-sm text-red-700 dark:text-red-300/80 leading-snug">{b}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {topPhrases.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs text-muted-foreground uppercase tracking-wide">Phrases that are distinctly yours</p>
                <div className="flex flex-wrap gap-2">
                  {topPhrases.map(([phrase, count]) => (
                    <div
                      key={phrase}
                      className="flex items-center gap-2 rounded-full border border-border bg-muted pl-3 pr-2 py-1"
                    >
                      <span className="text-sm text-foreground">{phrase}</span>
                      <span className="rounded-full bg-background px-1.5 py-0.5 text-[10px] tabular-nums text-muted-foreground">{count}×</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground rounded-lg border border-border bg-card px-4 py-3">
            Memory builds as you generate and publish posts. Come back after a few rounds.
          </p>
        )}
      </section>

      <Separator />

      {/* Voice fingerprint */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <PenLineIcon className="h-4 w-4 text-muted-foreground" />
          <h2 className="text-sm font-medium text-foreground">Your writing fingerprint</h2>
        </div>

        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {voice.style_descriptors.map((d) => (
              <span key={d} className="rounded-full bg-muted border border-border px-3 py-1 text-sm text-foreground">
                {d}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <Chip label="Length" value={voice.post_length} />
            <Chip
              label="Formality"
              value={
                voice.writing_style.formality <= 3
                  ? 'Casual'
                  : voice.writing_style.formality <= 6
                  ? 'Balanced'
                  : 'Formal'
              }
            />
            {openingStyle && <Chip label="Opens with" value={openingStyle} />}
            {lessonStyle && <Chip label="Lesson style" value={lessonStyle} />}
            {voice.writing_style.uses_data && <Chip label="Uses" value="Data & numbers" />}
            {voice.writing_style.storytelling && <Chip label="Narrative" value="Storytelling" />}
          </div>

          {voice.never_say.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs text-muted-foreground uppercase tracking-wide">Never says</p>
              <div className="flex flex-wrap gap-1.5">
                {voice.never_say.map((w) => (
                  <span key={w} className="rounded-full bg-card border border-red-200 dark:border-red-900/30 px-2.5 py-0.5 text-xs text-red-600 dark:text-red-400/80">
                    {w}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Voice quality scores */}
      {hasMetrics && (
        <>
          <Separator />
          <section className="space-y-4">
            <div className="flex items-center gap-2">
              <BarChart2Icon className="h-4 w-4 text-muted-foreground" />
              <h2 className="text-sm font-medium text-foreground">Voice quality scores</h2>
            </div>
            <div className="space-y-4">
              {metrics.map(({ label, value }) => (
                <div key={label} className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">{label}</span>
                    <span className="text-xs tabular-nums text-muted-foreground">{value}/10</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-muted">
                    <div
                      className="h-1.5 rounded-full bg-muted-foreground transition-all"
                      style={{ width: `${(value / 10) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>
        </>
      )}

      {/* Recognition trend sparkline */}
      {analyticsWithScore.length > 0 && (
        <>
          <Separator />
          <section className="space-y-4">
            <div className="flex items-center gap-2">
              <SparklesIcon className="h-4 w-4 text-muted-foreground" />
              <h2 className="text-sm font-medium text-foreground">Recognition trend</h2>
            </div>
            <div className="flex items-end gap-2">
              {analyticsWithScore.slice(0, 10).reverse().map((row, i) => {
                const score = row.recognition_score ?? 0
                const color = score >= 7 ? 'bg-green-500' : score >= 5 ? 'bg-yellow-500' : 'bg-red-500'
                return (
                  <div key={i} className="flex flex-col items-center gap-1">
                    <span className="text-xs tabular-nums text-muted-foreground">{score}</span>
                    <div className={`w-7 rounded-sm ${color} opacity-75`} style={{ height: `${Math.max(4, score * 4)}px` }} />
                  </div>
                )
              })}
            </div>
          </section>
        </>
      )}

      {/* Company context */}
      <>
        <Separator />
        <section className="space-y-2">
          <p className="text-xs text-muted-foreground uppercase tracking-wide">About {company.name}</p>
          <p className="text-sm text-muted-foreground rounded-lg border border-border bg-card px-4 py-3">
            {company.description}
          </p>
        </section>
      </>

      {vp?.updated_at && (
        <p className="text-xs text-muted-foreground text-center pb-6">
          Last updated{' '}
          {new Date(vp.updated_at).toLocaleDateString('en-US', {
            month: 'long',
            day: 'numeric',
            year: 'numeric',
          })}
        </p>
      )}
    </div>
  )
}

function Chip({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border bg-card px-3.5 py-2.5">
      <p className="text-[10px] text-muted-foreground uppercase tracking-wide mb-0.5">{label}</p>
      <p className="text-sm text-foreground capitalize">{value}</p>
    </div>
  )
}
