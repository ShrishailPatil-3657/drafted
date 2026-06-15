'use server'

import { cookies } from 'next/headers'
import { after } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { buildVoicePreviewPrompt, extractMemoryFromSamplePosts } from '@/lib/ai/client'
import { upsertFounderMemory } from '@/actions/memory'
import { getDashboardAccess } from '@/lib/usage'
import type { VoiceAnswers, GeneratedVoiceProfile } from '@/types/voice'

export async function saveVoiceProfile(
  answers: VoiceAnswers
): Promise<{ success: boolean; error?: string; hasAccess?: boolean }> {
  await cookies()
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    return { success: false, error: 'Not authenticated' }
  }

  const step0 = answers.step0
  const step1 = answers.step1
  const step2 = answers.step2
  const step3 = answers.step3
  const step4 = answers.step4

  const { system, prompt } = buildVoicePreviewPrompt(answers)

  const descriptors = step2?.style_descriptors ?? []

  const generated_profile: GeneratedVoiceProfile = {
    company: {
      name: step0?.company ?? '',
      description: step0?.description ?? '',
    },
    founder: {
      name: step0?.name ?? '',
      role: step0?.role ?? '',
    },
    voice: {
      style_descriptors: descriptors,
      never_say: [
        ...(step3?.never_say ?? []),
        ...(step3?.never_say_other ? [step3.never_say_other] : []),
      ],
      audience: step1?.audience ?? [],
      goal: step1?.goal ?? '',
      voice_text: step2?.voice_text ?? '',
      post_length: step4?.post_length ?? 'standard',
      writing_style: {
        formality: descriptors.includes('Polished and considered') ? 0.7 : 0.2,
        sentence_length: descriptors.includes('Concise and direct') ? 'short_punchy' : 'medium',
        uses_data: descriptors.includes('Anchors points in data'),
        storytelling: descriptors.includes('Leads with narrative'),
      },
    },
    prompt_context: `${prompt}\n\nSystem: ${system}`,
    assessment_depth: 'quick',
    version: 1,
  }

  const { error: upsertError } = await supabase
    .from('voice_profiles')
    .upsert(
      {
        user_id: user.id,
        answers,
        generated_profile,
      },
      { onConflict: 'user_id' }
    )

  if (upsertError) {
    console.error('[saveVoiceProfile] upsert:', upsertError)
    return { success: false, error: 'Failed to save profile. Please try again.' }
  }

  const founderName = step0?.name?.trim()

  const { error: profileError } = await supabase
    .from('profiles')
    .update({
      onboarding_completed: true,
      ...(founderName ? { full_name: founderName } : {}),
    })
    .eq('id', user.id)

  if (profileError) {
    console.error('[saveVoiceProfile] profile update:', profileError)
    return { success: false, error: 'Failed to save profile. Please try again.' }
  }

  // Decide where onboarding sends them next: into the app if they already have
  // access (beta/plan/admin), otherwise to pricing to start a trial.
  const { hasAccess } = await getDashboardAccess(supabase, user.id, user.email)

  // Fire-and-forget: extract beliefs/themes/dictionary from sample posts and seed founder memory
  const samplePosts = step4?.raw_posts?.filter(Boolean) ?? []
  const founderType = step0?.founder_type ?? null
  after(async () => {
    try {
      const extracted = samplePosts.length
        ? await extractMemoryFromSamplePosts(samplePosts)
        : { beliefs: [], anti_beliefs: [], themes: [], dictionary: {} }

      await upsertFounderMemory({
        beliefs: extracted.beliefs,
        anti_beliefs: extracted.anti_beliefs,
        recurring_themes: extracted.themes,
        founder_dictionary: extracted.dictionary,
        founder_type: founderType,
      })
    } catch (err) {
      console.error('[saveVoiceProfile] memory extraction:', err)
    }
  })

  return { success: true, hasAccess }
}

export async function savePostFooter(
  footer: string
): Promise<{ success: boolean; error?: string }> {
  await cookies()
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { success: false, error: 'Not authenticated' }

  const { error } = await supabase
    .from('voice_profiles')
    .upsert({ user_id: user.id, post_footer: footer.trim() || null }, { onConflict: 'user_id' })

  if (error) {
    console.error('[savePostFooter]', error)
    return { success: false, error: 'Could not save footer.' }
  }
  return { success: true }
}

export async function getVoiceProfile() {
  await cookies()
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return null

  const { data } = await supabase
    .from('voice_profiles')
    .select('*')
    .eq('user_id', user.id)
    .single()

  return data
}
