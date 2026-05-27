'use client'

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
      <label className="text-sm font-medium text-zinc-700">
        {label}
        {required && <span className="text-zinc-400 ml-1">*</span>}
      </label>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full px-4 py-2.5 text-sm border border-zinc-200 rounded-xl bg-white text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-400 transition-colors"
      />
    </div>
  )
}

export function Step0BusinessContext({ value, initialName, onChange }: Props) {
  const update = (key: keyof Step0Answers) => (v: string) =>
    onChange({ ...value, [key]: v })

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-semibold text-zinc-900 tracking-tight">
          Let's start with your company.
        </h2>
        <p className="text-zinc-500 text-sm mt-1.5">
          Every post needs to know who you are and what you're building.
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
          <label className="text-sm font-medium text-zinc-700">
            What you do — one sentence <span className="text-zinc-400">*</span>
          </label>
          <input
            type="text"
            value={value.description ?? ''}
            onChange={(e) => update('description')(e.target.value)}
            placeholder="We help B2B founders write LinkedIn posts in their exact voice."
            className="w-full px-4 py-2.5 text-sm border border-zinc-200 rounded-xl bg-white text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-400 transition-colors"
          />
        </div>
        <Field
          label="Who buys from you (your ICP)"
          value={value.icp ?? ''}
          onChange={update('icp')}
          placeholder="Early-stage B2B SaaS founders with 1–50 employees"
        />
        <Field
          label="Website URL"
          value={value.website ?? ''}
          onChange={update('website')}
          placeholder="drafted.so"
        />
      </div>
    </div>
  )
}
