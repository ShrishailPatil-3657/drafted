import { Skeleton } from "@/components/ui/skeleton"

/** Loading skeleton for My Posts — mirrors the header, tab pills, and rows. */
export default function Loading() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-28 pt-8 md:pb-12 lg:px-8">
      <div className="mb-6">
        <Skeleton className="h-7 w-40" />
        <Skeleton className="mt-2 h-4 w-72" />
      </div>

      <div className="mb-5 flex flex-wrap gap-1.5">
        {["w-16", "w-20", "w-20", "w-24", "w-24"].map((w, i) => (
          <Skeleton key={i} className={`h-8 ${w} rounded-full`} />
        ))}
      </div>

      <div className="space-y-3">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="rounded-2xl border border-border bg-card/40 p-4">
            <div className="mb-3 flex items-center gap-2">
              <Skeleton className="h-5 w-16 rounded-full" />
              <Skeleton className="h-5 w-20 rounded-full" />
              <Skeleton className="h-4 w-16" />
            </div>
            <Skeleton className="h-4 w-full" />
            <Skeleton className="mt-2 h-4 w-11/12" />
            <Skeleton className="mt-2 h-4 w-3/4" />
          </div>
        ))}
      </div>
    </div>
  )
}
