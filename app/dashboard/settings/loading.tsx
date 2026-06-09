import { Skeleton } from "@/components/ui/skeleton"

export default function SettingsLoading() {
  return (
    <div className="loading-enter mx-auto max-w-2xl space-y-10 px-4 py-12">
      {/* Header */}
      <div className="space-y-2">
        <Skeleton className="h-7 w-28" style={{ animationDelay: "0ms" }} />
        <Skeleton className="h-4 w-44" style={{ animationDelay: "50ms" }} />
      </div>

      {/* Account section */}
      <div className="space-y-4">
        <Skeleton className="h-3 w-20" style={{ animationDelay: "100ms" }} />
        <div className="divide-y divide-border rounded-xl border border-border bg-card">
          <div className="space-y-1.5 px-5 py-4">
            <Skeleton className="h-3 w-12" style={{ animationDelay: "120ms" }} />
            <Skeleton className="h-4 w-36" style={{ animationDelay: "140ms" }} />
          </div>
          <div className="space-y-1.5 px-5 py-4">
            <Skeleton className="h-3 w-12" style={{ animationDelay: "160ms" }} />
            <Skeleton className="h-4 w-48" style={{ animationDelay: "180ms" }} />
          </div>
        </div>
      </div>

      <div className="h-px bg-border" />

      {/* Voice Profile section */}
      <div className="space-y-4">
        <Skeleton className="h-3 w-28" style={{ animationDelay: "240ms" }} />
        <div className="flex items-center justify-between gap-4 rounded-xl border border-border bg-card p-5">
          <div className="flex items-center gap-3">
            <Skeleton className="h-10 w-10 rounded-lg" style={{ animationDelay: "260ms" }} />
            <div className="space-y-1.5">
              <Skeleton className="h-4 w-32" style={{ animationDelay: "280ms" }} />
              <Skeleton className="h-3 w-48" style={{ animationDelay: "300ms" }} />
            </div>
          </div>
          <Skeleton className="h-8 w-16 shrink-0 rounded-lg" style={{ animationDelay: "310ms" }} />
        </div>
      </div>

      <div className="h-px bg-border" />

      {/* Post Footer section */}
      <div className="space-y-4">
        <Skeleton className="h-3 w-24" style={{ animationDelay: "360ms" }} />
        <Skeleton className="h-20 w-full rounded-xl" style={{ animationDelay: "380ms" }} />
      </div>

      <div className="h-px bg-border" />

      {/* Subscription section */}
      <div className="space-y-4">
        <Skeleton className="h-3 w-28" style={{ animationDelay: "420ms" }} />
        <div className="space-y-5 rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between">
            <div className="space-y-1.5">
              <Skeleton className="h-4 w-16" style={{ animationDelay: "440ms" }} />
              <Skeleton className="h-3 w-36" style={{ animationDelay: "460ms" }} />
            </div>
            <Skeleton className="h-6 w-14 rounded-full" style={{ animationDelay: "450ms" }} />
          </div>
          <Skeleton className="h-9 w-full rounded-lg" style={{ animationDelay: "480ms" }} />
        </div>
      </div>
    </div>
  )
}
