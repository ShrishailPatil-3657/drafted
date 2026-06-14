import { Skeleton } from "@/components/ui/skeleton"

export default function IdeasLoading() {
  return (
    <div className="loading-enter mx-auto w-full max-w-5xl px-4 pb-28 pt-8 md:pb-12 lg:px-8">
      {/* Header */}
      <div className="mb-6 flex items-center justify-between gap-4">
        <div>
          <Skeleton className="h-7 w-20" style={{ animationDelay: "0ms" }} />
          <Skeleton className="mt-2 h-4 w-64" style={{ animationDelay: "50ms" }} />
        </div>
      </div>

      {/* Idea cards grid */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            className="rounded-2xl border border-border bg-card/40 p-4 space-y-3"
          >
            <div className="flex items-center gap-2">
              <Skeleton className="h-5 w-16 rounded-full" style={{ animationDelay: `${120 + i * 40}ms` }} />
              <Skeleton className="h-4 w-14" style={{ animationDelay: `${135 + i * 40}ms` }} />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-4 w-full" style={{ animationDelay: `${150 + i * 40}ms` }} />
              <Skeleton className="h-4 w-5/6" style={{ animationDelay: `${165 + i * 40}ms` }} />
              <Skeleton className="h-4 w-3/4" style={{ animationDelay: `${180 + i * 40}ms` }} />
            </div>
            <div className="flex gap-2 pt-1 border-t border-border/60">
              <Skeleton className="h-7 w-28 rounded-full" style={{ animationDelay: `${200 + i * 40}ms` }} />
              <Skeleton className="h-7 w-16 rounded-full" style={{ animationDelay: `${215 + i * 40}ms` }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
