'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { buildVoicePreviewPrompt } from '@/lib/ai/client'
import type { VoiceAnswers, GeneratedVoiceProfile } from '@/types/voice'

export async function saveVoiceProfile(
  answers: VoiceAnswers
): Promise<{ success: boolean; error?: string }> {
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
  const step5 = answers.step5
  const step6 = answers.step6
  const step7 = answers.step7
  const step9 = answers.step9
  const step10 = answers.step10

  const { system, prompt } = buildVoicePreviewPrompt(answers)

  const generated_profile: GeneratedVoiceProfile = {
    company: {
      name: step0?.company ?? '',
      description: step0?.description ?? '',
      website: step0?.website ?? '',
      stage: step1?.stage ?? '',
      industry: step1?.industry.join(', ') ?? '',
    },
    founder: {
      name: step0?.name ?? '',
      role: step0?.role ?? '',
      icp: step0?.icp ?? '',
    },
    voice: {
      tone: step4?.tone ?? [],
      never_say: [
        ...(step6?.never_say ?? []),
        ...(step6?.never_say_other ? [step6.never_say_other] : []),
      ],
      topics: [
        ...(step3?.topics ?? []),
        ...(step3?.topics_other ? [step3.topics_other] : []),
      ],
      audience: step2?.audience ?? [],
      goal: step7?.goal ?? '',
      personality_text: step5?.personality_text ?? '',
      writing_style: {
        formality: step4?.tone.includes('Polished') ? 0.7 : 0.2,
        sentence_length: step4?.tone.includes('Direct & punchy')
          ? 'short_punchy'
          : 'medium',
        uses_data: step4?.tone.includes('Data-driven') ?? false,
        storytelling: step4?.tone.includes('Storyteller') ?? false,
      },
    },
    calibration: {
      selected_post_index: step9?.selected_post_index ?? null,
      reference_post: step10?.reference_post ?? null,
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
    return { success: false, error: upsertError.message }
  }

  const { error: profileError } = await supabase
    .from('profiles')
    .update({ onboarding_completed: true })
    .eq('id', user.id)

  if (profileError) {
    return { success: false, error: profileError.message }
  }

  redirect('/dashboard')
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
