// Shown instantly while /dashboard/create server-renders, so clicking
// "Create Post" in the sidebar gives immediate feedback.
export default function CreateLoading() {
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 lg:py-10">
      <div className="mb-6">
        <div className="h-7 w-44 animate-pulse rounded-md bg-muted" />
        <div className="mt-2 h-4 w-64 animate-pulse rounded bg-muted/70" />
      </div>

      {/* stepper skeleton */}
      <div className="mb-5 flex items-center gap-2">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex items-center gap-2">
            <div className="h-3 w-12 animate-pulse rounded bg-muted/70" />
            {i < 3 && <div className="h-px w-6 bg-border" />}
          </div>
        ))}
      </div>

      {/* composer skeleton */}
      <div className="rounded-2xl border border-border/70 bg-card/40 p-5 sm:p-6">
        <div className="flex items-center justify-between">
          <div className="h-9 w-36 animate-pulse rounded-xl bg-muted" />
          <div className="h-5 w-16 animate-pulse rounded bg-muted/60" />
        </div>
        <div className="mt-5 flex items-center gap-4">
          <div className="size-14 animate-pulse rounded-full bg-signal/15" />
          <div className="h-4 w-60 animate-pulse rounded bg-muted/70" />
        </div>
        <div className="mt-4 h-28 w-full animate-pulse rounded-xl bg-muted/50" />
        <div className="mt-5 flex flex-wrap gap-2">
          {[64, 52, 80, 70, 60, 48].map((w, i) => (
            <div key={i} className="h-8 animate-pulse rounded-full bg-muted/60" style={{ width: w }} />
          ))}
        </div>
        <div className="mt-6 flex items-center justify-between border-t border-border/50 pt-5">
          <div className="h-4 w-32 animate-pulse rounded bg-muted/60" />
          <div className="h-10 w-28 animate-pulse rounded-full bg-muted" />
        </div>
      </div>
    </div>
  )
}
