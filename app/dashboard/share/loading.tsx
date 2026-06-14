import { Skeleton } from "@/components/ui/skeleton"

export default function ShareLoading() {
  return (
    <div className="loading-enter flex min-h-[60vh] flex-col items-center justify-center gap-6 px-4">
      <div className="w-full max-w-lg space-y-4">
        {/* Title */}
        <Skeleton className="mx-auto h-6 w-48" style={{ animationDelay: "0ms" }} />
        <Skeleton className="mx-auto h-4 w-72" style={{ animationDelay: "50ms" }} />

        {/* Text area */}
        <Skeleton className="h-40 w-full rounded-2xl" style={{ animationDelay: "100ms" }} />

        {/* Action buttons */}
        <div className="flex gap-3">
          <Skeleton className="h-11 flex-1 rounded-full" style={{ animationDelay: "160ms" }} />
          <Skeleton className="h-11 w-24 rounded-full" style={{ animationDelay: "180ms" }} />
        </div>
      </div>
    </div>
  )
}
