import { Skeleton } from "@/components/ui/skeleton"

export default function AdminBetaLoading() {
  return (
    <div className="loading-enter space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <Skeleton className="h-7 w-40" style={{ animationDelay: "0ms" }} />
          <Skeleton className="h-4 w-56" style={{ animationDelay: "50ms" }} />
        </div>
        <Skeleton className="h-9 w-36 rounded-lg" style={{ animationDelay: "40ms" }} />
      </div>

      {/* Tab bar */}
      <div className="flex gap-1 p-1 rounded-xl w-fit bg-muted">
        {[80, 68, 76, 68].map((w, i) => (
          <Skeleton
            key={i}
            className="h-8 rounded-lg"
            style={{ width: w, animationDelay: `${100 + i * 20}ms` }}
          />
        ))}
      </div>

      {/* Table */}
      <div className="rounded-xl overflow-hidden border border-border">
        {/* Header row */}
        <div className="flex items-center gap-4 bg-muted px-4 py-3 border-b border-border">
          {[56, 120, 72, 80, 36, 64].map((w, i) => (
            <Skeleton
              key={i}
              className="h-3"
              style={{ width: w, animationDelay: `${180 + i * 15}ms` }}
            />
          ))}
        </div>

        {/* Data rows */}
        {[0, 1, 2].map((row) => (
          <div
            key={row}
            className="flex items-center gap-4 px-4 py-3.5 border-b border-border/50 last:border-0 even:bg-muted/30"
          >
            <Skeleton className="h-4 w-28" style={{ animationDelay: `${280 + row * 60}ms` }} />
            <Skeleton className="h-4 w-36" style={{ animationDelay: `${295 + row * 60}ms` }} />
            <Skeleton className="h-4 w-16" style={{ animationDelay: `${310 + row * 60}ms` }} />
            <Skeleton className="h-4 w-16" style={{ animationDelay: `${325 + row * 60}ms` }} />
            <Skeleton className="h-4 w-8" style={{ animationDelay: `${340 + row * 60}ms` }} />
            <Skeleton className="h-5 w-16 rounded-full" style={{ animationDelay: `${355 + row * 60}ms` }} />
          </div>
        ))}
      </div>
    </div>
  )
}
