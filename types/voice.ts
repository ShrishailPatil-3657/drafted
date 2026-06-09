export type Step0Answers = {
  name: string
  role: string
  company: string
  description: string
  founder_type?: string
}

export type Step1Answers = {
  audience: string[]
  goal: string
}

export type Step2Answers = {
  voice_text: string
  style_descriptors: string[]
}

export type Step3Answers = {
  never_say: string[]
  never_say_other: string
}

export type Step4Answers = {
  raw_posts: string[]
  post_length: 'concise' | 'standard' | 'long-form'
}

export type VoiceAnswers = {
  step0?: Step0Answers
  step1?: Step1Answers
  step2?: Step2Answers
  step3?: Step3Answers
  step4?: Step4Answers
}

export type VoiceProfileCompany = {
  name: string
  description: string
}

export type VoiceProfileFounder = {
  name: string
  role: string
}

export type VoiceProfileVoice = {
  style_descriptors: string[]
  never_say: string[]
  audience: string[]
  goal: string
  voice_text: string
  post_length: 'concise' | 'standard' | 'long-form'
  writing_style: {
    formality: number
    sentence_length: string
    uses_data: boolean
    storytelling: boolean
  }
}

export type GeneratedVoiceProfile = {
  company: VoiceProfileCompany
  founder: VoiceProfileFounder
  voice: VoiceProfileVoice
  prompt_context: string
  assessment_depth: 'quick' | 'full'
  version: number
  metrics?: VoiceMetrics
}

export type WizardState = {
  currentStep: number
  answers: VoiceAnswers
  isGeneratingPost: boolean
  previewPost: string
}

// ─── Founder Memory ───────────────────────────────────────────────────────────

export type FounderMemory = {
  beliefs: string[]
  anti_beliefs: string[]
  recurring_themes: string[]
  story_vault: {
    first_customer: string | null
    first_hire: string | null
    biggest_mistake: string | null
    pivot_moment: string | null
  }
  founder_dictionary: Record<string, number>
  founder_type: string | null
}

// ─── Voice Metrics ────────────────────────────────────────────────────────────

export type VoiceMetrics = {
  vulnerability_score: number | null
  contrarian_score: number | null
  specificity_score: number | null
  opening_style: string | null
  lesson_style: string | null
  storytelling_pref: string | null
  favorite_transitions: string[]
  favorite_patterns: string[]
  capitalization_style: string | null
}

// ─── Post Analytics ───────────────────────────────────────────────────────────

export type EditDiff = {
  hook_changed: boolean
  words_replaced: number
  shortened: boolean
  emotion_added: boolean
}

export type PostAnalytics = {
  recognition_score: number | null
  specificity_survival: number | null
  edit_diff: EditDiff | null
  original_draft: string | null
  final_content: string | null
  first_draft_accepted: boolean | null
}

// ─── Agent Extraction Types ───────────────────────────────────────────────────

export type StoryExtraction = {
  moment: string | null
  problem: string | null
  emotion: string | null
  realization: string | null
  lesson: string | null
}

export type BeliefExtraction = {
  beliefs: string[]
  anti_beliefs: string[]
}

export type EmotionExtraction = {
  primary_emotion: string
  secondary_emotion: string | null
  intensity: number
}

export type TensionExtraction = {
  external_conflict: string | null
  internal_conflict: string | null
}

// ─── Pre-Generation Context ───────────────────────────────────────────────────

export type PreGenerationContext = {
  story: StoryExtraction
  beliefs: string[]
  emotions: EmotionExtraction
  themes: string[]
  voice_signals: string[]
}
