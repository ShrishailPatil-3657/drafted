import { Skeleton } from "@/components/ui/skeleton"

export default function CalendarLoading() {
  return (
    <div className="loading-enter mx-auto w-full max-w-6xl px-4 pb-28 pt-8 md:pb-12 lg:px-8">
      {/* Header */}
      <div className="mb-6 space-y-2">
        <Skeleton className="h-7 w-40" style={{ animationDelay: "0ms" }} />
        <Skeleton className="h-4 w-72" style={{ animationDelay: "50ms" }} />
      </div>

      {/* Calendar grid + sidebar */}
      <div className="grid gap-6 lg:grid-cols-[1fr_18rem]">
        <Skeleton className="h-112 rounded-2xl" style={{ animationDelay: "120ms" }} />
        <Skeleton className="hidden h-112 rounded-2xl lg:block" style={{ animationDelay: "180ms" }} />
      </div>
    </div>
  )
}
