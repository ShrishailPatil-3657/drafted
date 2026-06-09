import { Skeleton } from "@/components/ui/skeleton"

export default function DashboardLoading() {
  return (
    <div className="mx-auto w-full max-w-[1180px] px-4 py-8 lg:px-8 lg:py-10">
      {/* Greeting + VoiceRing */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <Skeleton className="h-3 w-36" />
          <Skeleton className="mt-2 h-8 w-60" />
          <Skeleton className="mt-2.5 h-4 w-72" />
        </div>
        <Skeleton className="h-[54px] w-52 shrink-0 rounded-2xl" />
      </div>

      {/* CaptureBar */}
      <div className="mt-6">
        <Skeleton className="h-12 w-full rounded-2xl" />
      </div>

      {/* NextMove + GrowthGlance */}
      <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
        <Skeleton className="h-56 rounded-2xl" />
        <Skeleton className="h-56 rounded-2xl" />
      </div>

      {/* ImpressionsChart */}
      <div className="mt-8">
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>

      {/* ContentPipeline */}
      <div className="mt-9">
        <Skeleton className="mb-3 h-5 w-32" />
        <div className="flex gap-3">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-40 flex-1 rounded-2xl" />
          ))}
        </div>
      </div>

      {/* RecentPerformance */}
      <div className="mt-9 space-y-3">
        <Skeleton className="h-5 w-40" />
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-16 w-full rounded-xl" />
        ))}
      </div>
    </div>
  )
}
