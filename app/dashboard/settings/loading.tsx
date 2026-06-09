export default function SettingsLoading() {
  return (
    <div className="max-w-2xl mx-auto px-4 py-12 space-y-10 animate-pulse">
      {/* Header */}
      <div className="space-y-2">
        <div className="h-7 w-28 rounded bg-muted" />
        <div className="h-4 w-44 rounded bg-muted" />
      </div>

      {/* Account section */}
      <div className="space-y-4">
        <div className="h-3 w-20 rounded bg-muted" />
        <div className="rounded-xl border border-border bg-card divide-y divide-border">
          <div className="px-5 py-4 space-y-1.5">
            <div className="h-3 w-12 rounded bg-muted" />
            <div className="h-4 w-36 rounded bg-muted" />
          </div>
          <div className="px-5 py-4 space-y-1.5">
            <div className="h-3 w-12 rounded bg-muted" />
            <div className="h-4 w-48 rounded bg-muted" />
          </div>
        </div>
      </div>

      <div className="h-px bg-border" />

      {/* Voice Profile section */}
      <div className="space-y-4">
        <div className="h-3 w-28 rounded bg-muted" />
        <div className="rounded-xl border border-border bg-card p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-muted" />
            <div className="space-y-1.5">
              <div className="h-4 w-32 rounded bg-muted" />
              <div className="h-3 w-48 rounded bg-muted" />
            </div>
          </div>
          <div className="h-8 w-16 rounded-lg bg-muted" />
        </div>
      </div>

      <div className="h-px bg-border" />

      {/* Post Footer section */}
      <div className="space-y-4">
        <div className="h-3 w-24 rounded bg-muted" />
        <div className="h-20 rounded-xl bg-muted" />
      </div>

      <div className="h-px bg-border" />

      {/* Subscription section */}
      <div className="space-y-4">
        <div className="h-3 w-28 rounded bg-muted" />
        <div className="rounded-xl border border-border bg-card p-5 space-y-5">
          <div className="flex items-center justify-between">
            <div className="space-y-1.5">
              <div className="h-4 w-16 rounded bg-muted" />
              <div className="h-3 w-36 rounded bg-muted" />
            </div>
            <div className="h-6 w-14 rounded-full bg-muted" />
          </div>
          <div className="h-9 w-full rounded-lg bg-muted" />
        </div>
      </div>
    </div>
  )
}
