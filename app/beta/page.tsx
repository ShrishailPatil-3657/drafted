import { BetaApplyForm } from "@/components/drafted/beta/beta-apply-form"

export default function BetaPage() {
  return (
    <div className="w-full max-w-md bg-white rounded-2xl p-8 shadow-sm border border-zinc-100">
      <div className="mb-8 space-y-2">
        <p className="text-xs uppercase tracking-widest text-zinc-400">Private beta</p>
        <h1 className="text-2xl font-semibold text-zinc-900 tracking-tight">
          Request access to Drafted OS.
        </h1>
        <p className="text-sm text-zinc-500 leading-relaxed">
          A week of full access. Your voice profile, your posts, live on LinkedIn. No credit card.
        </p>
      </div>
      <BetaApplyForm />
    </div>
  )
}
