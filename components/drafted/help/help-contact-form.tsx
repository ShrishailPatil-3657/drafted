"use client"

import { useRef, useTransition, useState } from "react"
import { sendSupportEmail } from "@/actions/support"
import { Button } from "@/components/ui/button"
import { CheckCircleIcon } from "lucide-react"

export function HelpContactForm() {
  const formRef = useRef<HTMLFormElement>(null)
  const [isPending, startTransition] = useTransition()
  const [state, setState] = useState<{ success: boolean; error?: string } | null>(null)

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    startTransition(async () => {
      const result = await sendSupportEmail(data)
      setState(result)
      if (result.success) formRef.current?.reset()
    })
  }

  if (state?.success) {
    return (
      <div className="rounded-2xl border border-border bg-card/40 p-6 flex flex-col items-center gap-3 text-center">
        <CheckCircleIcon className="size-8 text-green-500/80" />
        <p className="font-medium text-foreground">Message sent.</p>
        <p className="text-sm text-muted-foreground">
          We&apos;ll reply to your email. Most replies within 24 hours.
        </p>
        <button
          type="button"
          className="text-xs text-muted-foreground underline underline-offset-2 mt-1"
          onClick={() => setState(null)}
        >
          Send another
        </button>
      </div>
    )
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-1.5">
        <label htmlFor="subject" className="text-sm font-medium text-foreground">
          Subject
        </label>
        <input
          id="subject"
          name="subject"
          type="text"
          required
          maxLength={200}
          placeholder="What's this about?"
          className="w-full rounded-xl border border-border bg-card/40 px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/50 outline-none focus:border-foreground/30 focus:ring-0 transition-colors"
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="message" className="text-sm font-medium text-foreground">
          Message
        </label>
        <textarea
          id="message"
          name="message"
          required
          maxLength={2000}
          rows={6}
          placeholder="Describe your issue or question…"
          className="w-full rounded-xl border border-border bg-card/40 px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/50 outline-none focus:border-foreground/30 focus:ring-0 transition-colors resize-none"
        />
      </div>

      {state?.error && (
        <p className="text-sm text-destructive">{state.error}</p>
      )}

      <Button type="submit" disabled={isPending} className="w-full">
        {isPending ? "Sending…" : "Send message"}
      </Button>

      <p className="text-center text-xs text-muted-foreground">
        Reaches{" "}
        <span className="text-foreground">contact@draftedos.com</span>
      </p>
    </form>
  )
}
