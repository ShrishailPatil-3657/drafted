import { Skeleton } from "@/components/ui/skeleton"

export default function AdminOverviewLoading() {
  return (
    <div className="loading-enter mx-auto max-w-6xl space-y-8">
      {/* Header */}
      <div className="space-y-2">
        <Skeleton className="h-8 w-28" style={{ animationDelay: "0ms" }} />
        <Skeleton className="h-4 w-64" style={{ animationDelay: "50ms" }} />
      </div>

      {/* People stat cards */}
      <section className="space-y-3">
        <Skeleton className="h-4 w-14" style={{ animationDelay: "80ms" }} />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="rounded-xl border border-border bg-card p-5 space-y-2">
              <Skeleton className="h-3 w-20" style={{ animationDelay: `${120 + i * 25}ms` }} />
              <Skeleton className="h-9 w-16" style={{ animationDelay: `${135 + i * 25}ms` }} />
            </div>
          ))}
        </div>
      </section>

      {/* LinkedIn stat cards */}
      <section className="space-y-3">
        <Skeleton className="h-4 w-16" style={{ animationDelay: "240ms" }} />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="rounded-xl border border-border bg-card p-5 space-y-2">
              <Skeleton className="h-3 w-24" style={{ animationDelay: `${280 + i * 25}ms` }} />
              <Skeleton className="h-9 w-12" style={{ animationDelay: `${295 + i * 25}ms` }} />
              <Skeleton className="h-3 w-32" style={{ animationDelay: `${310 + i * 25}ms` }} />
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
