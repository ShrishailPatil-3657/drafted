export default function VoiceProfileLoading() {
  return (
    <div className="max-w-2xl mx-auto px-4 py-12 space-y-10 animate-pulse">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-2">
          <div className="h-2.5 w-28 rounded bg-muted" />
          <div className="h-7 w-44 rounded bg-muted" />
          <div className="h-4 w-36 rounded bg-muted" />
        </div>
        <div className="h-8 w-20 rounded-lg bg-muted" />
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="rounded-xl border border-border bg-card px-4 py-3 space-y-2 text-center">
            <div className="h-8 w-14 rounded bg-muted mx-auto" />
            <div className="h-3 w-20 rounded bg-muted mx-auto" />
          </div>
        ))}
      </div>

      <div className="h-px bg-border" />

      {/* Memory section */}
      <div className="space-y-4">
        <div className="h-4 w-48 rounded bg-muted" />
        <div className="flex flex-wrap gap-2">
          {[80, 112, 96, 72, 104].map((w, i) => (
            <div key={i} className="h-7 rounded-full bg-muted" style={{ width: w }} />
          ))}
        </div>
        <div className="space-y-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-12 rounded-lg bg-muted" />
          ))}
        </div>
      </div>

      <div className="h-px bg-border" />

      {/* Fingerprint section */}
      <div className="space-y-4">
        <div className="h-4 w-40 rounded bg-muted" />
        <div className="flex flex-wrap gap-2">
          {[72, 88, 96, 80].map((w, i) => (
            <div key={i} className="h-7 rounded-full bg-muted" style={{ width: w }} />
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-14 rounded-lg bg-muted" />
          ))}
        </div>
      </div>
    </div>
  )
}
