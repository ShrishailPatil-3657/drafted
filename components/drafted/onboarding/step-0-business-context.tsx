'use client'

import { useEffect } from 'react'
import type { Step0Answers } from '@/types/voice'

type Props = {
  value: Partial<Step0Answers>
  initialName: string
  onChange: (value: Partial<Step0Answers>) => void
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  required,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  placeholder?: string
  required?: boolean
}) {
  return (
    <div className="space-y-1.5">
      <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
        {label}
        {required && <span className="text-zinc-400 dark:text-zinc-500 ml-1">*</span>}
      </label>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        maxLength={100}
        className="w-full px-4 py-2.5 text-sm border border-zinc-200 rounded-xl bg-white text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-400 dark:border-zinc-700 dark:bg-zinc-800/60 dark:text-zinc-50 dark:placeholder:text-zinc-500 dark:focus:border-zinc-500 transition-colors"
      />
    </div>
  )
}

const FOUNDER_TYPES = [
  { value: 'indie_hacker', label: 'Indie Hacker' },
  { value: 'saas', label: 'SaaS Founder' },
  { value: 'agency', label: 'Agency Founder' },
  { value: 'dtc', label: 'DTC Brand' },
  { value: 'solopreneur', label: 'Solopreneur' },
  { value: 'vc_backed', label: 'VC-backed' },
  { value: 'developer', label: 'Developer Founder' },
]

export function Step0BusinessContext({ value, initialName, onChange }: Props) {
  const update = (key: keyof Step0Answers) => (v: string) =>
    onChange({ ...value, [key]: v })

  // Seed answer state with the Google-autofilled name so canProceed() sees it
  useEffect(() => {
    if (!value.name && initialName) {
      onChange({ ...value, name: initialName })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs text-zinc-400 dark:text-zinc-500 uppercase tracking-[0.08em] mb-1">About you</p>
        <h2 className="font-display text-[1.75rem] font-semibold text-zinc-900 dark:text-zinc-50 tracking-tight leading-[1.2]">
          Let&rsquo;s start with the basics.
        </h2>
        <p className="text-zinc-500 dark:text-zinc-400 text-base leading-relaxed mt-2">
          We use this to personalise every post we generate.
        </p>
      </div>
      <div className="space-y-4">
        <Field
          label="Your name"
          value={value.name ?? initialName}
          onChange={update('name')}
          placeholder="Shrishail Patil"
          required
        />
        <Field
          label="Your role"
          value={value.role ?? ''}
          onChange={update('role')}
          placeholder="Founder & CEO"
          required
        />
        <Field
          label="Company or product name"
          value={value.company ?? ''}
          onChange={update('company')}
          placeholder="Drafted"
          required
        />
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
            What you do — one sentence <span className="text-zinc-400 dark:text-zinc-500">*</span>
          </label>
          <input
            type="text"
            value={value.description ?? ''}
            onChange={(e) => update('description')(e.target.value)}
            placeholder="We help B2B founders write LinkedIn posts in their exact voice."
            className="w-full px-4 py-2.5 text-sm border border-zinc-200 rounded-xl bg-white text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-400 dark:border-zinc-700 dark:bg-zinc-800/60 dark:text-zinc-50 dark:placeholder:text-zinc-500 dark:focus:border-zinc-500 transition-colors"
          />
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
            Which founder are you? <span className="text-zinc-400 dark:text-zinc-500">(optional)</span>
          </label>
          <div className="flex flex-wrap gap-2">
            {FOUNDER_TYPES.map((ft) => {
              const selected = value.founder_type === ft.value
              return (
                <button
                  key={ft.value}
                  type="button"
                  onClick={() => update('founder_type')(selected ? '' : ft.value)}
                  className={`rounded-full border px-3.5 py-1.5 text-sm transition-colors ${
                    selected
                      ? 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-50 dark:text-zinc-900'
                      : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400 dark:border-zinc-700 dark:bg-zinc-800/60 dark:text-zinc-300 dark:hover:border-zinc-500'
                  }`}
                >
                  {ft.label}
                </button>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
