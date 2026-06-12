import { HelpContactForm } from "@/components/drafted/help/help-contact-form"
import { LifeBuoyIcon } from "lucide-react"

export const metadata = { title: "Help — Drafted OS" }

export default function HelpPage() {
  return (
    <div className="mx-auto max-w-xl px-4 py-12 space-y-8">
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <LifeBuoyIcon className="size-5 text-muted-foreground" />
          <h1 className="text-2xl font-semibold tracking-tight">Help</h1>
        </div>
        <p className="text-sm text-muted-foreground">
          Send us a message and we&apos;ll get back to you.
        </p>
      </div>

      <HelpContactForm />

      <div className="rounded-xl border border-border bg-card/40 p-4 space-y-1">
        <p className="text-xs font-medium text-foreground">Coming soon</p>
        <p className="text-xs text-muted-foreground">
          An AI support assistant is on the way — it will answer questions about Drafted OS instantly, 24/7.
        </p>
      </div>
    </div>
  )
}
