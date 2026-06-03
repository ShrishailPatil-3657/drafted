export default function CalendarLoading() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-28 pt-8 md:pb-12 lg:px-8">
      <div className="mb-6 space-y-2">
        <div className="h-7 w-40 animate-pulse rounded-md bg-muted" />
        <div className="h-4 w-72 animate-pulse rounded-md bg-muted" />
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_18rem]">
        <div className="h-[28rem] animate-pulse rounded-2xl border border-border bg-card/40" />
        <div className="hidden h-[28rem] animate-pulse rounded-2xl border border-border bg-card/40 lg:block" />
      </div>
    </div>
  )
}
