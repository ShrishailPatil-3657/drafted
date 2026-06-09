import { Skeleton } from "@/components/ui/skeleton"

export default function CreateLoading() {
  return (
    <div className="loading-enter mx-auto w-full max-w-4xl px-4 py-8 lg:py-10">
      {/* Header */}
      <div className="mb-6">
        <Skeleton className="h-7 w-44" style={{ animationDelay: "0ms" }} />
        <Skeleton className="mt-2 h-4 w-64" style={{ animationDelay: "50ms" }} />
      </div>

      {/* Stepper */}
      <div className="mb-5 flex items-center gap-2">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex items-center gap-2">
            <Skeleton className="h-3 w-12" style={{ animationDelay: `${80 + i * 25}ms` }} />
            {i < 3 && <div className="h-px w-6 bg-border" />}
          </div>
        ))}
      </div>

      {/* Composer card */}
      <div className="rounded-2xl border border-border/70 bg-card/40 p-5 sm:p-6">
        <div className="flex items-center justify-between">
          <Skeleton className="h-9 w-36 rounded-xl" style={{ animationDelay: "160ms" }} />
          <Skeleton className="h-5 w-16" style={{ animationDelay: "180ms" }} />
        </div>

        {/* Voice avatar + prompt */}
        <div className="mt-5 flex items-center gap-4">
          <Skeleton className="size-14 shrink-0 rounded-full" style={{ animationDelay: "200ms" }} />
          <Skeleton className="h-4 w-60" style={{ animationDelay: "220ms" }} />
        </div>

        {/* Text area */}
        <Skeleton className="mt-4 h-28 w-full rounded-xl" style={{ animationDelay: "240ms" }} />

        {/* Topic pills */}
        <div className="mt-5 flex flex-wrap gap-2">
          {[64, 52, 80, 70, 60, 48].map((w, i) => (
            <Skeleton
              key={i}
              className="h-8 rounded-full"
              style={{ width: w, animationDelay: `${260 + i * 20}ms` }}
            />
          ))}
        </div>

        {/* Footer actions */}
        <div className="mt-6 flex items-center justify-between border-t border-border/50 pt-5">
          <Skeleton className="h-4 w-32" style={{ animationDelay: "380ms" }} />
          <Skeleton className="h-10 w-28 rounded-full" style={{ animationDelay: "400ms" }} />
        </div>
      </div>
    </div>
  )
}
