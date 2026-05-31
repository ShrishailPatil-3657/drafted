import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { DashboardHero } from '@/components/drafted/dashboard/dashboard-hero'
import { VoiceProfileCard } from '@/components/drafted/dashboard/voice-profile-card'
import { StatCardsRow } from '@/components/drafted/dashboard/stat-cards-row'
import { PipelineSection } from '@/components/drafted/dashboard/pipeline-section'
import { PostActivityChart } from '@/components/drafted/dashboard/post-activity-chart'
import type { Database } from '@/types/supabase'
import type { Post } from '@/components/drafted/dashboard/post-card'

type VoiceProfileRow = Database['public']['Tables']['voice_profiles']['Row']

function deriveVoiceScore(profile: VoiceProfileRow | null): number {
  if (!profile) return 0
  if (profile.generated_profile && Object.keys(profile.generated_profile as object).length > 0) {
    return 88
  }
  const answers = profile.answers as Record<string, unknown>
  if (answers && Object.keys(answers).length >= 5) return 52
  if (answers && Object.keys(answers).length > 0) return 30
  return 0
}

export default async function DashboardPage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const [{ data: profile }, { data: voiceProfile }] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', user.id).single(),
    supabase.from('voice_profiles').select('*').eq('user_id', user.id).single(),
  ])

  const firstName =
    profile?.full_name?.split(' ')[0] ??
    user.user_metadata?.full_name?.split(' ')[0] ??
    user.email?.split('@')[0] ??
    'there'

  const voiceScore = deriveVoiceScore(voiceProfile)

  const posts: Post[] = []

  return (
    <div className="p-6 space-y-5">
      {/* Row 1: Hero (2/3) + Voice profile (1/3) */}
      <div className="grid grid-cols-3 gap-4 h-50">
        <div className="col-span-2">
          <DashboardHero firstName={firstName} />
        </div>
        <VoiceProfileCard score={voiceScore} profile={voiceProfile} />
      </div>

      {/* Row 2: Stat cards */}
      <StatCardsRow posts={posts} />

      {/* Row 3: Post activity chart — shadcn dashboard-01 area chart */}
      <PostActivityChart posts={posts} />

      {/* Row 4: Content pipeline */}
      <PipelineSection posts={posts} />
    </div>
  )
}
