import { Skeleton } from "@/components/ui/skeleton"

export default function HelpLoading() {
  return (
    <div className="loading-enter mx-auto max-w-xl space-y-8 px-4 py-12">
      {/* Header */}
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <Skeleton className="size-5 rounded" style={{ animationDelay: "0ms" }} />
          <Skeleton className="h-7 w-16" style={{ animationDelay: "30ms" }} />
        </div>
        <Skeleton className="h-4 w-64" style={{ animationDelay: "60ms" }} />
      </div>

      {/* Contact form */}
      <div className="space-y-4">
        <div className="space-y-1.5">
          <Skeleton className="h-3.5 w-14" style={{ animationDelay: "100ms" }} />
          <Skeleton className="h-10 w-full rounded-lg" style={{ animationDelay: "120ms" }} />
        </div>
        <div className="space-y-1.5">
          <Skeleton className="h-3.5 w-16" style={{ animationDelay: "160ms" }} />
          <Skeleton className="h-32 w-full rounded-lg" style={{ animationDelay: "180ms" }} />
        </div>
        <Skeleton className="h-10 w-28 rounded-lg" style={{ animationDelay: "220ms" }} />
      </div>

      {/* Coming soon card */}
      <div className="rounded-xl border border-border bg-card/40 p-4 space-y-1.5">
        <Skeleton className="h-4 w-24" style={{ animationDelay: "280ms" }} />
        <Skeleton className="h-3.5 w-full" style={{ animationDelay: "300ms" }} />
        <Skeleton className="h-3.5 w-4/5" style={{ animationDelay: "315ms" }} />
      </div>
    </div>
  )
}
