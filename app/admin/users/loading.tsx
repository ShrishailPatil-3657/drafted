import { Skeleton } from "@/components/ui/skeleton"

export default function AdminUsersLoading() {
  return (
    <div className="loading-enter mx-auto max-w-6xl space-y-8">
      {/* Header */}
      <div className="space-y-2">
        <Skeleton className="h-8 w-20" style={{ animationDelay: "0ms" }} />
        <Skeleton className="h-4 w-36" style={{ animationDelay: "50ms" }} />
      </div>

      {/* Users table */}
      <div className="rounded-xl overflow-hidden border border-border">
        {/* Header row */}
        <div className="flex items-center gap-4 bg-muted px-4 py-3 border-b border-border">
          {[96, 144, 72, 72, 60, 80].map((w, i) => (
            <Skeleton
              key={i}
              className="h-3"
              style={{ width: w, animationDelay: `${80 + i * 15}ms` }}
            />
          ))}
        </div>

        {/* Data rows */}
        {[0, 1, 2, 3, 4, 5, 6].map((row) => (
          <div
            key={row}
            className="flex items-center gap-4 px-4 py-3.5 border-b border-border/50 last:border-0 even:bg-muted/30"
          >
            <Skeleton className="h-4 w-24" style={{ animationDelay: `${180 + row * 35}ms` }} />
            <Skeleton className="h-4 w-40" style={{ animationDelay: `${195 + row * 35}ms` }} />
            <Skeleton className="h-5 w-16 rounded-full" style={{ animationDelay: `${210 + row * 35}ms` }} />
            <Skeleton className="h-4 w-16" style={{ animationDelay: `${225 + row * 35}ms` }} />
            <Skeleton className="h-4 w-12" style={{ animationDelay: `${240 + row * 35}ms` }} />
            <Skeleton className="h-4 w-16" style={{ animationDelay: `${255 + row * 35}ms` }} />
          </div>
        ))}
      </div>
    </div>
  )
}
