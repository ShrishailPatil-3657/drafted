import { Skeleton } from "@/components/ui/skeleton"

export default function ReviewLoading() {
  return (
    <div className="loading-enter mx-auto w-full max-w-3xl px-4 pb-28 pt-8 md:pb-12 lg:px-8">
      {/* Header */}
      <div className="mb-6">
        <Skeleton className="h-7 w-28" style={{ animationDelay: "0ms" }} />
        <Skeleton className="mt-2 h-4 w-80" style={{ animationDelay: "50ms" }} />
      </div>

      {/* Grouped post cards */}
      <div className="space-y-8">
        {[0, 1].map((group) => (
          <section key={group}>
            <Skeleton
              className="mb-2.5 h-4 w-64"
              style={{ animationDelay: `${120 + group * 200}ms` }}
            />
            <div className="space-y-3">
              {[0, 1].map((card) => (
                <div key={card} className="rounded-2xl border border-border bg-card/40 p-4">
                  <div className="mb-2 flex items-center gap-2">
                    <Skeleton
                      className="h-5 w-20 rounded-full"
                      style={{ animationDelay: `${150 + group * 200 + card * 60}ms` }}
                    />
                    <Skeleton
                      className="h-4 w-14"
                      style={{ animationDelay: `${170 + group * 200 + card * 60}ms` }}
                    />
                  </div>
                  <Skeleton className="h-4 w-full" style={{ animationDelay: `${190 + group * 200 + card * 60}ms` }} />
                  <Skeleton className="mt-2 h-4 w-11/12" style={{ animationDelay: `${210 + group * 200 + card * 60}ms` }} />
                  <Skeleton className="mt-2 h-4 w-2/3" style={{ animationDelay: `${230 + group * 200 + card * 60}ms` }} />
                  <div className="mt-3 flex gap-2 border-t border-border/60 pt-3">
                    <Skeleton className="h-7 w-36 rounded-full" style={{ animationDelay: `${250 + group * 200 + card * 60}ms` }} />
                    <Skeleton className="h-7 w-20 rounded-full" style={{ animationDelay: `${265 + group * 200 + card * 60}ms` }} />
                    <Skeleton className="h-7 w-16 rounded-full" style={{ animationDelay: `${280 + group * 200 + card * 60}ms` }} />
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}
