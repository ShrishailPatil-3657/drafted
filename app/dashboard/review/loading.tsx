import { Skeleton } from "@/components/ui/skeleton"

/** Loading skeleton for Review — mirrors the header and grouped post cards. */
export default function Loading() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-28 pt-8 md:pb-12 lg:px-8">
      <div className="mb-6">
        <Skeleton className="h-7 w-28" />
        <Skeleton className="mt-2 h-4 w-80" />
      </div>

      <div className="space-y-8">
        {[0, 1].map((group) => (
          <section key={group}>
            <Skeleton className="mb-2.5 h-4 w-64" />
            <div className="space-y-3">
              {[0, 1].map((card) => (
                <div key={card} className="rounded-2xl border border-border bg-card/40 p-4">
                  <div className="mb-2 flex items-center gap-2">
                    <Skeleton className="h-5 w-20 rounded-full" />
                    <Skeleton className="h-4 w-14" />
                  </div>
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="mt-2 h-4 w-11/12" />
                  <Skeleton className="mt-2 h-4 w-2/3" />
                  <div className="mt-3 flex gap-2 border-t border-border/60 pt-3">
                    <Skeleton className="h-7 w-36 rounded-full" />
                    <Skeleton className="h-7 w-20 rounded-full" />
                    <Skeleton className="h-7 w-16 rounded-full" />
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
