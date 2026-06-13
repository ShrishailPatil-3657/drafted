"use client"

import * as React from "react"
import { AtSign, Search, X } from "lucide-react"
import type { PostMention } from "@/actions/posts"

export type TagCandidate = { name: string; urn: string; headline?: string; type: "person" | "organization" }

export function TagPanel({
  mentions,
  detectedNames,
  connected,
  onSearch,
  onAdd,
  onRemove,
  open: openProp,
  onOpenChange,
}: {
  mentions: PostMention[]
  detectedNames: string[]
  connected: boolean
  onSearch: (query: string) => Promise<{ candidates: TagCandidate[] } | { error: string }>
  onAdd: (c: TagCandidate) => void
  onRemove: (urn: string) => void
  /** Optional controlled open state (so a toolbar button can drive it). */
  open?: boolean
  onOpenChange?: (open: boolean) => void
}) {
  const [openState, setOpenState] = React.useState(false)
  const open = openProp ?? openState
  const setOpen = (next: boolean) => {
    setOpenState(next)
    onOpenChange?.(next)
  }
  const [query, setQuery] = React.useState("")
  const [results, setResults] = React.useState<TagCandidate[]>([])
  const [searching, setSearching] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  async function runSearch(q: string) {
    if (!q.trim()) return
    setSearching(true)
    setError(null)
    setResults([])
    const res = await onSearch(q)
    setSearching(false)
    if ("candidates" in res) setResults(res.candidates)
    else setError(res.error)
  }

  const untagged = detectedNames.filter((n) => !mentions.some((m) => m.name === n))

  return (
    <div className="mt-3 rounded-xl border border-border/70 bg-background/40 p-3">
      <button
        onClick={() => setOpen(!open)}
        className="flex w-full items-center gap-2 text-left text-sm font-medium text-foreground"
      >
        <AtSign className="size-4 text-muted-foreground" />
        Tag people or companies
        {mentions.length > 0 && (
          <span className="rounded-full bg-muted px-2 py-0.5 text-[0.7rem] text-muted-foreground">{mentions.length}</span>
        )}
        <span className="ml-auto text-xs text-muted-foreground/60">{open ? "Hide" : "Add tags"}</span>
      </button>

      {/* already-tagged chips */}
      {mentions.length > 0 && (
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {mentions.map((m) => (
            <span key={m.urn} className="inline-flex items-center gap-1 rounded-full bg-signal-muted px-2.5 py-1 text-xs text-foreground">
              @{m.name}
              <button onClick={() => onRemove(m.urn)} aria-label={`Untag ${m.name}`} className="text-muted-foreground hover:text-foreground">
                <X className="size-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      {open && (
        <div className="mt-3">
          {!connected ? (
            <p className="text-xs text-muted-foreground">
              <a href="/api/linkedin/connect" className="font-medium text-foreground underline underline-offset-4">Connect LinkedIn</a> to tag people and companies.
            </p>
          ) : (
            <>
              {untagged.length > 0 && (
                <div className="mb-2.5">
                  <p className="mb-1.5 text-[0.62rem] font-medium uppercase tracking-wide text-muted-foreground/70">We noticed in your post</p>
                  <div className="flex flex-wrap gap-1.5">
                    {untagged.map((n) => (
                      <button
                        key={n}
                        onClick={() => { setQuery(n); runSearch(n) }}
                        className="rounded-full border border-border px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:border-foreground/40 hover:text-foreground"
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground/60" />
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && runSearch(query)}
                    placeholder="Search a name or company…"
                    className="w-full rounded-lg border border-border/80 bg-card py-2 pl-8 pr-3 text-sm text-foreground outline-none focus:border-foreground/30"
                  />
                </div>
                <button
                  onClick={() => runSearch(query)}
                  disabled={searching || !query.trim()}
                  className="rounded-lg bg-foreground px-3.5 py-2 text-sm font-medium text-background disabled:opacity-40"
                >
                  {searching ? "…" : "Search"}
                </button>
              </div>

              {error && <p className="mt-2 text-xs text-muted-foreground">{error}</p>}

              {results.length > 0 && (
                <div className="mt-2 divide-y divide-border/50 overflow-hidden rounded-lg border border-border/70">
                  {results.map((c) => (
                    <button
                      key={c.urn}
                      onClick={() => { onAdd(c); setResults([]); setQuery("") }}
                      className="flex w-full items-center gap-2 px-3 py-2 text-left transition-colors hover:bg-muted/50"
                    >
                      <span className="grid size-7 place-items-center rounded-full bg-muted text-[0.6rem] font-semibold text-muted-foreground">
                        {c.type === "organization" ? "▦" : c.name.slice(0, 1)}
                      </span>
                      <span className="flex-1">
                        <span className="block text-sm text-foreground">{c.name}</span>
                        {c.headline && <span className="block text-xs text-muted-foreground/70">{c.headline}</span>}
                      </span>
                      <span className="text-xs text-muted-foreground/60">Tag</span>
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}
