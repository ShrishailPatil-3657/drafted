import { Skeleton } from "@/components/ui/skeleton"

export default function AdminUserDetailLoading() {
  return (
    <div className="loading-enter mx-auto max-w-4xl space-y-8">
      {/* Back link */}
      <Skeleton className="h-4 w-20" style={{ animationDelay: "0ms" }} />

      {/* User header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-3">
          <Skeleton className="h-8 w-48" style={{ animationDelay: "60ms" }} />
          <Skeleton className="h-4 w-36" style={{ animationDelay: "90ms" }} />
          <div className="flex gap-1.5">
            <Skeleton className="h-5 w-12 rounded-full" style={{ animationDelay: "110ms" }} />
            <Skeleton className="h-5 w-16 rounded-full" style={{ animationDelay: "125ms" }} />
          </div>
        </div>
        <Skeleton className="h-8 w-24 rounded-lg" style={{ animationDelay: "80ms" }} />
      </div>

      {/* Stat cards row */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="rounded-xl border border-border bg-card p-4 space-y-1.5">
            <Skeleton className="h-3 w-20" style={{ animationDelay: `${200 + i * 25}ms` }} />
            <Skeleton className="h-8 w-14" style={{ animationDelay: `${215 + i * 25}ms` }} />
          </div>
        ))}
      </div>

      {/* Account section */}
      <section className="space-y-3">
        <Skeleton className="h-4 w-16" style={{ animationDelay: "320ms" }} />
        <div className="rounded-xl border border-border bg-card divide-y divide-border/60">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="flex items-center justify-between px-5 py-3.5">
              <Skeleton className="h-3.5 w-20" style={{ animationDelay: `${360 + i * 25}ms` }} />
              <Skeleton className="h-3.5 w-36" style={{ animationDelay: `${375 + i * 25}ms` }} />
            </div>
          ))}
        </div>
      </section>

      {/* Posts section */}
      <section className="space-y-3">
        <Skeleton className="h-4 w-12" style={{ animationDelay: "480ms" }} />
        <div className="space-y-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="rounded-xl border border-border bg-card px-5 py-4 space-y-2">
              <div className="flex items-center gap-2">
                <Skeleton className="h-5 w-16 rounded-full" style={{ animationDelay: `${510 + i * 40}ms` }} />
                <Skeleton className="h-4 w-14" style={{ animationDelay: `${525 + i * 40}ms` }} />
              </div>
              <Skeleton className="h-4 w-full" style={{ animationDelay: `${540 + i * 40}ms` }} />
              <Skeleton className="h-4 w-3/4" style={{ animationDelay: `${555 + i * 40}ms` }} />
            </div>
          ))}
        </div>
      </section>

      {/* Activity section */}
      <section className="space-y-3">
        <Skeleton className="h-4 w-16" style={{ animationDelay: "660ms" }} />
        <div className="space-y-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="flex items-center gap-3 rounded-xl border border-border/60 bg-muted/50 px-4 py-3">
              <Skeleton className="size-7 rounded-full shrink-0" style={{ animationDelay: `${690 + i * 30}ms` }} />
              <Skeleton className="h-4 flex-1" style={{ animationDelay: `${705 + i * 30}ms` }} />
              <Skeleton className="h-3 w-14 shrink-0" style={{ animationDelay: `${720 + i * 30}ms` }} />
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
