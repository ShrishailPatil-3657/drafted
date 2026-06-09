import { Skeleton } from "@/components/ui/skeleton"

export default function AnalyticsLoading() {
  return (
    <div className="loading-enter mx-auto max-w-2xl space-y-10 px-4 py-12">
      {/* Header */}
      <div className="space-y-2">
        <Skeleton className="h-7 w-32" style={{ animationDelay: "0ms" }} />
        <Skeleton className="h-4 w-64" style={{ animationDelay: "50ms" }} />
      </div>

      {/* Metric cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="space-y-1.5 rounded-xl border border-border bg-card px-4 py-3">
            <Skeleton className="h-6 w-12" style={{ animationDelay: `${100 + i * 30}ms` }} />
            <Skeleton className="h-3 w-20" style={{ animationDelay: `${120 + i * 30}ms` }} />
          </div>
        ))}
      </div>

      <div className="h-px bg-border" />

      {/* Recognition trend */}
      <div className="space-y-4">
        <Skeleton className="h-4 w-56" style={{ animationDelay: "220ms" }} />
        <div className="flex items-end gap-2">
          {[40, 64, 28, 52, 44, 72, 36, 60, 48, 56].map((h, i) => (
            <Skeleton
              key={i}
              className="w-8 rounded-sm"
              style={{ height: h, animationDelay: `${240 + i * 15}ms` }}
            />
          ))}
        </div>
      </div>

      <div className="h-px bg-border" />

      {/* First draft acceptance */}
      <div className="space-y-4">
        <Skeleton className="h-4 w-44" style={{ animationDelay: "400ms" }} />
        <div className="space-y-3 rounded-xl border border-border bg-card p-4">
          <Skeleton className="h-10 w-20" style={{ animationDelay: "420ms" }} />
          <Skeleton className="h-2 w-full rounded-full" style={{ animationDelay: "440ms" }} />
          <Skeleton className="h-3 w-64" style={{ animationDelay: "460ms" }} />
        </div>
      </div>

      <div className="h-px bg-border" />

      {/* Rejection reasons */}
      <div className="space-y-4">
        <Skeleton className="h-4 w-40" style={{ animationDelay: "500ms" }} />
        <div className="space-y-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="space-y-1">
              <div className="flex justify-between">
                <Skeleton className="h-3 w-32" style={{ animationDelay: `${520 + i * 30}ms` }} />
                <Skeleton className="h-3 w-8" style={{ animationDelay: `${530 + i * 30}ms` }} />
              </div>
              <Skeleton className="h-1.5 w-full rounded-full" style={{ animationDelay: `${540 + i * 30}ms` }} />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
