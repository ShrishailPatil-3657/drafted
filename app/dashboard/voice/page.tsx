import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import type { GeneratedVoiceProfile } from '@/types/voice'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { MicIcon, UsersIcon, TargetIcon, BanIcon, FileTextIcon } from 'lucide-react'
import Link from 'next/link'

export const metadata = { title: 'Voice Profile — Drafted OS' }

export default async function VoiceProfilePage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: vp } = await supabase
    .from('voice_profiles')
    .select('generated_profile, answers, updated_at')
    .eq('user_id', user.id)
    .maybeSingle()

  const profile = vp?.generated_profile as GeneratedVoiceProfile | null

  if (!profile) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-24 text-center space-y-4">
        <div className="h-12 w-12 rounded-full bg-zinc-800 flex items-center justify-center mx-auto">
          <MicIcon className="h-5 w-5 text-zinc-400" />
        </div>
        <h1 className="text-xl font-semibold text-zinc-50">No voice profile yet</h1>
        <p className="text-sm text-zinc-500">Complete the onboarding quiz to build your voice profile.</p>
        <Link href="/onboarding">
          <Button className="bg-zinc-50 text-zinc-950 hover:bg-zinc-200">Set up voice profile</Button>
        </Link>
      </div>
    )
  }

  const { founder, company, voice } = profile

  return (
    <div className="max-w-2xl mx-auto px-4 py-12 space-y-10">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-zinc-50 tracking-tight">Voice Profile</h1>
          <p className="text-sm text-zinc-500 mt-1">
            {founder.name} · {founder.role} at {company.name}
          </p>
        </div>
        <Link href="/onboarding">
          <Button variant="outline" size="sm" className="border-zinc-700 text-zinc-300 hover:bg-zinc-800">
            Retrain voice
          </Button>
        </Link>
      </div>

      {/* Writing style */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <FileTextIcon className="h-4 w-4 text-zinc-500" />
          <h2 className="text-sm font-medium text-zinc-300">Writing style</h2>
        </div>
        <div className="flex flex-wrap gap-2">
          {voice.style_descriptors.map((d) => (
            <Badge key={d} className="bg-zinc-800 text-zinc-300 border-0 text-xs">
              {d}
            </Badge>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-lg border border-zinc-800 bg-zinc-900 px-4 py-3">
            <p className="text-xs text-zinc-500 mb-1">Post length</p>
            <p className="text-sm text-zinc-300 capitalize">{voice.post_length}</p>
          </div>
          <div className="rounded-lg border border-zinc-800 bg-zinc-900 px-4 py-3">
            <p className="text-xs text-zinc-500 mb-1">Formality</p>
            <p className="text-sm text-zinc-300">
              {voice.writing_style.formality <= 3
                ? 'Casual'
                : voice.writing_style.formality <= 6
                ? 'Balanced'
                : 'Formal'}
              {' '}({voice.writing_style.formality}/10)
            </p>
          </div>
          {voice.writing_style.uses_data && (
            <div className="rounded-lg border border-zinc-800 bg-zinc-900 px-4 py-3">
              <p className="text-xs text-zinc-500 mb-1">Style traits</p>
              <p className="text-sm text-zinc-300">Data-driven</p>
            </div>
          )}
          {voice.writing_style.storytelling && (
            <div className="rounded-lg border border-zinc-800 bg-zinc-900 px-4 py-3">
              <p className="text-xs text-zinc-500 mb-1">Narrative style</p>
              <p className="text-sm text-zinc-300">Storytelling</p>
            </div>
          )}
        </div>
      </section>

      <Separator className="border-zinc-800" />

      {/* Audience & goal */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <UsersIcon className="h-4 w-4 text-zinc-500" />
          <h2 className="text-sm font-medium text-zinc-300">Audience</h2>
        </div>
        <div className="flex flex-wrap gap-2">
          {voice.audience.map((a) => (
            <Badge key={a} className="bg-zinc-800 text-zinc-300 border-0 text-xs">
              {a}
            </Badge>
          ))}
        </div>

        <div className="flex items-center gap-2 mt-6">
          <TargetIcon className="h-4 w-4 text-zinc-500" />
          <h2 className="text-sm font-medium text-zinc-300">Goal</h2>
        </div>
        <p className="text-sm text-zinc-400 rounded-lg border border-zinc-800 bg-zinc-900 px-4 py-3">
          {voice.goal}
        </p>
      </section>

      <Separator className="border-zinc-800" />

      {/* Never say */}
      {voice.never_say.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <BanIcon className="h-4 w-4 text-zinc-500" />
            <h2 className="text-sm font-medium text-zinc-300">Never say</h2>
          </div>
          <div className="flex flex-wrap gap-2">
            {voice.never_say.map((w) => (
              <Badge key={w} className="bg-zinc-900 text-red-400 border border-red-900/40 text-xs">
                {w}
              </Badge>
            ))}
          </div>
        </section>
      )}

      {/* Company context */}
      <Separator className="border-zinc-800" />
      <section className="space-y-3">
        <h2 className="text-sm font-medium text-zinc-300">About {company.name}</h2>
        <p className="text-sm text-zinc-400 rounded-lg border border-zinc-800 bg-zinc-900 px-4 py-3">
          {company.description}
        </p>
      </section>

      {vp?.updated_at && (
        <p className="text-xs text-zinc-600 text-center">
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
