export type Step0Answers = {
  name: string
  role: string
  company: string
  description: string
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
}

export type WizardState = {
  currentStep: number
  answers: VoiceAnswers
  isGeneratingPost: boolean
  previewPost: string
}
