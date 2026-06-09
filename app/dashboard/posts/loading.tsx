import { Skeleton } from "@/components/ui/skeleton"

export default function PostsLoading() {
  return (
    <div className="loading-enter mx-auto w-full max-w-3xl px-4 pb-28 pt-8 md:pb-12 lg:px-8">
      {/* Header */}
      <div className="mb-6">
        <Skeleton className="h-7 w-40" style={{ animationDelay: "0ms" }} />
        <Skeleton className="mt-2 h-4 w-72" style={{ animationDelay: "50ms" }} />
      </div>

      {/* Tab pills */}
      <div className="mb-5 flex flex-wrap gap-1.5">
        {(["w-16", "w-20", "w-20", "w-24", "w-24"] as const).map((w, i) => (
          <Skeleton
            key={i}
            className={`h-8 ${w} rounded-full`}
            style={{ animationDelay: `${80 + i * 30}ms` }}
          />
        ))}
      </div>

      {/* Post rows */}
      <div className="space-y-3">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="rounded-2xl border border-border bg-card/40 p-4"
          >
            <div className="mb-3 flex items-center gap-2">
              <Skeleton className="h-5 w-16 rounded-full" style={{ animationDelay: `${200 + i * 50}ms` }} />
              <Skeleton className="h-5 w-20 rounded-full" style={{ animationDelay: `${220 + i * 50}ms` }} />
              <Skeleton className="h-4 w-16" style={{ animationDelay: `${240 + i * 50}ms` }} />
            </div>
            <Skeleton className="h-4 w-full" style={{ animationDelay: `${260 + i * 50}ms` }} />
            <Skeleton className="mt-2 h-4 w-11/12" style={{ animationDelay: `${280 + i * 50}ms` }} />
            <Skeleton className="mt-2 h-4 w-3/4" style={{ animationDelay: `${300 + i * 50}ms` }} />
          </div>
        ))}
      </div>
    </div>
  )
}
