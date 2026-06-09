import { Skeleton } from "@/components/ui/skeleton"

export default function DashboardLoading() {
  return (
    <div className="loading-enter mx-auto w-full max-w-295 px-4 py-8 lg:px-8 lg:py-10">
      {/* Greeting + VoiceRing */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <Skeleton className="h-3 w-36" style={{ animationDelay: "0ms" }} />
          <Skeleton className="mt-2 h-8 w-60" style={{ animationDelay: "40ms" }} />
          <Skeleton className="mt-2.5 h-4 w-72" style={{ animationDelay: "80ms" }} />
        </div>
        <Skeleton className="h-[54px] w-52 shrink-0 rounded-2xl" style={{ animationDelay: "60ms" }} />
      </div>

      {/* CaptureBar */}
      <div className="mt-6">
        <Skeleton className="h-12 w-full rounded-2xl" style={{ animationDelay: "120ms" }} />
      </div>

      {/* NextMove + GrowthGlance */}
      <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
        <Skeleton className="h-56 rounded-2xl" style={{ animationDelay: "160ms" }} />
        <Skeleton className="h-56 rounded-2xl" style={{ animationDelay: "200ms" }} />
      </div>

      {/* ImpressionsChart */}
      <div className="mt-8">
        <Skeleton className="h-64 w-full rounded-2xl" style={{ animationDelay: "240ms" }} />
      </div>

      {/* ContentPipeline */}
      <div className="mt-9">
        <Skeleton className="mb-3 h-5 w-32" style={{ animationDelay: "280ms" }} />
        <div className="flex gap-3">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton
              key={i}
              className="h-40 flex-1 rounded-2xl"
              style={{ animationDelay: `${300 + i * 30}ms` }}
            />
          ))}
        </div>
      </div>

      {/* RecentPerformance */}
      <div className="mt-9 space-y-3">
        <Skeleton className="h-5 w-40" style={{ animationDelay: "320ms" }} />
        {[0, 1, 2].map((i) => (
          <Skeleton
            key={i}
            className="h-16 w-full rounded-xl"
            style={{ animationDelay: `${360 + i * 40}ms` }}
          />
        ))}
      </div>
    </div>
  )
}
