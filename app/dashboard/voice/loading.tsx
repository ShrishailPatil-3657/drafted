import { Skeleton } from "@/components/ui/skeleton"

export default function VoiceProfileLoading() {
  return (
    <div className="loading-enter mx-auto max-w-2xl space-y-10 px-4 py-12">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-2.5 w-28" style={{ animationDelay: "0ms" }} />
          <Skeleton className="h-7 w-44" style={{ animationDelay: "40ms" }} />
          <Skeleton className="h-4 w-36" style={{ animationDelay: "80ms" }} />
        </div>
        <Skeleton className="h-8 w-20 rounded-lg" style={{ animationDelay: "60ms" }} />
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="space-y-2 rounded-xl border border-border bg-card px-4 py-3 text-center">
            <Skeleton className="mx-auto h-8 w-14" style={{ animationDelay: `${140 + i * 40}ms` }} />
            <Skeleton className="mx-auto h-3 w-20" style={{ animationDelay: `${160 + i * 40}ms` }} />
          </div>
        ))}
      </div>

      <div className="h-px bg-border" />

      {/* Memory section */}
      <div className="space-y-4">
        <Skeleton className="h-4 w-48" style={{ animationDelay: "280ms" }} />
        <div className="flex flex-wrap gap-2">
          {[80, 112, 96, 72, 104].map((w, i) => (
            <Skeleton
              key={i}
              className="h-7 rounded-full"
              style={{ width: w, animationDelay: `${300 + i * 20}ms` }}
            />
          ))}
        </div>
        <div className="space-y-2">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-12 rounded-lg" style={{ animationDelay: `${400 + i * 35}ms` }} />
          ))}
        </div>
      </div>

      <div className="h-px bg-border" />

      {/* Fingerprint section */}
      <div className="space-y-4">
        <Skeleton className="h-4 w-40" style={{ animationDelay: "510ms" }} />
        <div className="flex flex-wrap gap-2">
          {[72, 88, 96, 80].map((w, i) => (
            <Skeleton
              key={i}
              className="h-7 rounded-full"
              style={{ width: w, animationDelay: `${530 + i * 20}ms` }}
            />
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-14 rounded-lg" style={{ animationDelay: `${610 + i * 25}ms` }} />
          ))}
        </div>
      </div>
    </div>
  )
}
