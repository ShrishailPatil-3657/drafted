'use client'

import * as React from 'react'
import { Check } from 'lucide-react'
import { savePostFooter } from '@/actions/voice'
import { Button } from '@/components/ui/button'

export function PostFooterSection({ initialFooter }: { initialFooter: string }) {
  const [footer, setFooter] = React.useState(initialFooter)
  const [status, setStatus] = React.useState<'idle' | 'saving' | 'saved' | 'error'>('idle')
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null)

  async function handleSave() {
    setStatus('saving')
    setErrorMsg(null)
    const res = await savePostFooter(footer)
    if (res.success) {
      setStatus('saved')
      setTimeout(() => setStatus('idle'), 2500)
    } else {
      setStatus('error')
      setErrorMsg(res.error ?? 'Something went wrong.')
    }
  }

  return (
    <section className="space-y-4">
      <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-widest">Post Footer</h2>
      <div className="rounded-xl border border-border bg-card p-5 space-y-4">
        <div>
          <p className="text-sm font-medium text-foreground">Signature</p>
          <p className="text-xs text-muted-foreground mt-0.5">
            Appended to every generated post. You can still edit or remove it per post.
          </p>
        </div>
        <textarea
          value={footer}
          onChange={(e) => { setFooter(e.target.value); setStatus('idle') }}
          rows={4}
          placeholder={`e.g. -DM\n\nor\n\nEnjoy this? ♻️ Repost it to your network and follow [Name] for more.`}
          className="w-full resize-none rounded-xl border border-border/80 bg-background/40 px-4 py-3.5 text-[0.9rem] leading-relaxed text-foreground outline-none transition-colors focus:border-foreground/30 placeholder:text-muted-foreground/50"
        />
        {status === 'error' && errorMsg && (
          <p className="text-xs text-destructive">{errorMsg}</p>
        )}
        <div className="flex items-center justify-between">
          <span className="text-xs text-muted-foreground/60">
            {footer.length > 0 ? `${footer.length} chars` : 'No footer set'}
          </span>
          <Button
            onClick={handleSave}
            disabled={status === 'saving'}
            variant="outline"
            size="sm"
            className="gap-1.5"
          >
            {status === 'saved' ? (
              <><Check className="h-3.5 w-3.5" /> Saved</>
            ) : status === 'saving' ? (
              'Saving…'
            ) : (
              'Save footer'
            )}
          </Button>
        </div>
      </div>
    </section>
  )
}
