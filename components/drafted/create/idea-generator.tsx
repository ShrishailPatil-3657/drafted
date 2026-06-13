"use client"

import * as React from "react"
import Link from "next/link"
import { Bookmark, BookmarkCheck, Loader2, RefreshCw, Sparkles, TrendingUp, X } from "lucide-react"
import { generatePostIdeas, saveIdea, type PostIdea } from "@/actions/ideas"
import { angleLabel } from "@/lib/create/angles"
import type { PostAngle } from "@/lib/create/angles"

export function IdeaGenerator({
  onSelectIdea,
}: {
  onSelectIdea: (title: string, angle: PostAngle) => void
}) {
  const [open, setOpen] = React.useState(false)
  const [loading, setLoading] = React.useState(false)
  const [ideas, setIdeas] = React.useState<PostIdea[]>([])
  const [error, setError] = React.useState<string | null>(null)

  async function fetchIdeas() {
    setLoading(true)
    setError(null)
    const res = await generatePostIdeas()
    setLoading(false)
    if (res.success) {
      setIdeas(res.data)
    } else {
      setError(res.error)
    }
  }

  function handleOpen() {
    setOpen(true)
    if (ideas.length === 0) fetchIdeas()
  }

  function handleSelect(idea: PostIdea) {
    onSelectIdea(idea.title, idea.angle)
    setOpen(false)
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={handleOpen}
        className="mb-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-border/70 px-4 py-2.5 text-sm text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground"
      >
        <Sparkles className="size-3.5 shrink-0" />
        Not sure what to post? Get 8 ideas based on your voice + what&rsquo;s trending
        <span className="ml-auto text-xs opacity-50">→</span>
      </button>
    )
  }

  return (
    <div className="mb-4 rounded-2xl border border-border/70 bg-card/40 p-4">
      {/* Header */}
      <div className="mb-3 flex items-center gap-2">
        <Sparkles className="size-3.5 text-muted-foreground shrink-0" />
        <p className="flex-1 text-xs text-muted-foreground">
          {loading
            ? "Pulling your context + what’s trending…"
            : "8 ideas · 4 trending takes + 4 from your story"}
        </p>
        <Link
          href="/dashboard/ideas"
          title="View saved ideas"
          className="grid size-6 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <Bookmark className="size-3.5" />
        </Link>
        {!loading && ideas.length > 0 && (
          <button
            type="button"
            onClick={fetchIdeas}
            title="Get new ideas"
            className="grid size-6 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <RefreshCw className="size-3.5" />
          </button>
        )}
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="grid size-6 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <X className="size-3.5" />
        </button>
      </div>

      {/* Loading skeletons */}
      {loading && (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="animate-pulse space-y-2 rounded-xl border border-border/50 bg-card p-3"
            >
              <div className="h-3.5 w-4/5 rounded bg-muted" />
              <div className="h-3 w-full rounded bg-muted" />
              <div className="h-3 w-3/5 rounded bg-muted" />
              <div className="mt-3 flex items-center justify-between">
                <div className="h-4 w-14 rounded-full bg-muted" />
                <div className="h-5 w-20 rounded-full bg-muted" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Error */}
      {!loading && error && (
        <div className="rounded-xl border border-border bg-card/50 px-4 py-3 text-sm text-muted-foreground">
          {error}
          <button
            type="button"
            onClick={fetchIdeas}
            className="ml-2 underline underline-offset-2 hover:text-foreground"
          >
            Try again
          </button>
        </div>
      )}

      {/* Ideas grid — two labelled groups */}
      {!loading && ideas.length > 0 && (
        <div className="space-y-4">
          {/* Trending group */}
          {ideas.some((i) => i.trending) && (
            <div>
              <p className="mb-2 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-orange-500/80">
                <TrendingUp className="size-3" /> Trending takes
              </p>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {ideas
                  .filter((i) => i.trending)
                  .map((idea, i) => (
                    <IdeaCard
                      key={`t-${i}`}
                      idea={idea}
                      onSelect={() => handleSelect(idea)}
                    />
                  ))}
              </div>
            </div>
          )}

          {/* Personal group */}
          {ideas.some((i) => !i.trending) && (
            <div>
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/60">
                From your story
              </p>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {ideas
                  .filter((i) => !i.trending)
                  .map((idea, i) => (
                    <IdeaCard
                      key={`p-${i}`}
                      idea={idea}
                      onSelect={() => handleSelect(idea)}
                    />
                  ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

type SaveState = "idle" | "saving" | "saved"

function IdeaCard({ idea, onSelect }: { idea: PostIdea; onSelect: () => void }) {
  const [saveState, setSaveState] = React.useState<SaveState>("idle")

  async function handleSave(e: React.MouseEvent) {
    e.stopPropagation()
    if (saveState !== "idle") return
    setSaveState("saving")
    const res = await saveIdea({ title: idea.title, hook: idea.hook, angle: idea.angle })
    setSaveState(res.success ? "saved" : "idle")
  }

  return (
    <article className="flex flex-col rounded-xl border border-border/60 bg-card p-3 transition-colors hover:border-foreground/20">
      <p className="text-sm font-semibold leading-snug text-foreground">{idea.title}</p>
      {idea.hook && (
        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
          &ldquo;{idea.hook}&rdquo;
        </p>
      )}
      <div className="mt-3 flex items-center gap-2">
        <span className="rounded-full border border-border/70 px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
          {angleLabel(idea.angle)}
        </span>
        <div className="ml-auto flex items-center gap-1.5">
          {/* Save button */}
          <button
            type="button"
            onClick={handleSave}
            disabled={saveState !== "idle"}
            title={saveState === "saved" ? "Saved to drafts" : "Save to drafts"}
            className={`grid size-6 place-items-center rounded-md transition-colors disabled:cursor-default ${
              saveState === "saved"
                ? "text-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {saveState === "saving" ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : saveState === "saved" ? (
              <BookmarkCheck className="size-3.5" />
            ) : (
              <Bookmark className="size-3.5" />
            )}
          </button>
          {/* Use button */}
          <button
            type="button"
            onClick={onSelect}
            className="inline-flex items-center gap-1 rounded-full bg-foreground px-2.5 py-1 text-[11px] font-semibold text-background transition-transform active:scale-95"
          >
            Use this →
          </button>
        </div>
      </div>
    </article>
  )
}
