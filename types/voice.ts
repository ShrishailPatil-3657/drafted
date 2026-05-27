export type Step0Answers = {
  name: string
  role: string
  company: string
  description: string
  icp: string
  website: string
}

export type Step1Answers = {
  industry: string[]
  stage: string
}

export type Step2Answers = {
  audience: string[]
}

export type Step3Answers = {
  topics: string[]
  topics_other: string
}

export type Step4Answers = {
  tone: string[]
}

export type Step5Answers = {
  personality_text: string
}

export type Step6Answers = {
  never_say: string[]
  never_say_other: string
}

export type Step7Answers = {
  goal: string
}

export type Step8Answers = {
  raw_posts: string[]
}

export type Step9Answers = {
  selected_post_index: number | null
}

export type Step10Answers = {
  reference_post: string | null
}

export type VoiceAnswers = {
  step0?: Step0Answers
  step1?: Step1Answers
  step2?: Step2Answers
  step3?: Step3Answers
  step4?: Step4Answers
  step5?: Step5Answers
  step6?: Step6Answers
  step7?: Step7Answers
  step8?: Step8Answers
  step9?: Step9Answers
  step10?: Step10Answers
}

export type VoiceProfileCompany = {
  name: string
  description: string
  website: string
  stage: string
  industry: string
}

export type VoiceProfileFounder = {
  name: string
  role: string
  icp: string
}

export type VoiceProfileVoice = {
  tone: string[]
  never_say: string[]
  topics: string[]
  audience: string[]
  goal: string
  personality_text: string
  writing_style: {
    formality: number
    sentence_length: string
    uses_data: boolean
    storytelling: boolean
  }
}

export type VoiceProfileCalibration = {
  selected_post_index: number | null
  reference_post: string | null
}

export type GeneratedVoiceProfile = {
  company: VoiceProfileCompany
  founder: VoiceProfileFounder
  voice: VoiceProfileVoice
  calibration: VoiceProfileCalibration
  prompt_context: string
  assessment_depth: 'quick' | 'full'
  version: number
}

export type WizardState = {
  currentStep: number
  answers: VoiceAnswers
  showOther: Record<number, boolean>
  isGeneratingPost: boolean
  previewPost: string
}
