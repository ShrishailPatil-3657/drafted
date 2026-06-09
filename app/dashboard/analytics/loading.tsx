export default function AnalyticsLoading() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-12 space-y-10 animate-pulse">
      {/* Header */}
      <div className="space-y-2">
        <div className="h-7 w-32 rounded bg-muted" />
        <div className="h-4 w-64 rounded bg-muted" />
      </div>

      {/* Top-line metric cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="rounded-xl border border-border bg-card px-4 py-3 space-y-1.5">
            <div className="h-6 w-12 rounded bg-muted" />
            <div className="h-3 w-20 rounded bg-muted" />
          </div>
        ))}
      </div>

      <div className="h-px bg-border" />

      {/* Recognition trend */}
      <div className="space-y-4">
        <div className="h-4 w-56 rounded bg-muted" />
        <div className="flex items-end gap-2">
          {[40, 64, 28, 52, 44, 72, 36, 60, 48, 56].map((h, i) => (
            <div key={i} className="w-8 rounded-sm bg-muted" style={{ height: h }} />
          ))}
        </div>
      </div>

      <div className="h-px bg-border" />

      {/* First draft acceptance */}
      <div className="space-y-4">
        <div className="h-4 w-44 rounded bg-muted" />
        <div className="rounded-xl border border-border bg-card p-4 space-y-3">
          <div className="h-10 w-20 rounded bg-muted" />
          <div className="h-2 w-full rounded-full bg-muted" />
          <div className="h-3 w-64 rounded bg-muted" />
        </div>
      </div>

      <div className="h-px bg-border" />

      {/* Rejection reasons */}
      <div className="space-y-4">
        <div className="h-4 w-40 rounded bg-muted" />
        <div className="space-y-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="space-y-1">
              <div className="flex justify-between">
                <div className="h-3 w-32 rounded bg-muted" />
                <div className="h-3 w-8 rounded bg-muted" />
              </div>
              <div className="h-1.5 w-full rounded-full bg-muted" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
