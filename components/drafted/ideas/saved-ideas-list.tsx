"use client"

import * as React from "react"
import Link from "next/link"
import { Lightbulb, Loader2, Trash2 } from "lucide-react"
import { deletePost } from "@/actions/posts"
import { angleLabel } from "@/lib/create/angles"

type SavedIdea = {
  id: string
  source_idea: string | null
  content: string
  angle: string | null
  created_at: string
}

export function SavedIdeasList({ ideas }: { ideas: SavedIdea[] }) {
  const [items, setItems] = React.useState(ideas)

  React.useEffect(() => setItems(ideas), [ideas])

  function handleDeleted(id: string) {
    setItems((prev) => prev.filter((i) => i.id !== id))
  }

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border/70 px-6 py-16 text-center">
        <div className="grid size-11 place-items-center rounded-full border border-border/70 text-muted-foreground">
          <Lightbulb className="size-5" />
        </div>
        <p className="mt-4 text-sm font-medium text-foreground">No saved ideas yet</p>
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">
          Save an idea from the generator and it shows up here, ready to turn into a post.
        </p>
        <Link
          href="/dashboard/create"
          className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-foreground px-4 py-2 text-sm font-semibold text-background transition-transform active:scale-95"
        >
          Get ideas →
        </Link>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
      {items.map((idea) => (
        <IdeaCard key={idea.id} idea={idea} onDeleted={() => handleDeleted(idea.id)} />
      ))}
    </div>
  )
}

function IdeaCard({ idea, onDeleted }: { idea: SavedIdea; onDeleted: () => void }) {
  const [deleting, setDeleting] = React.useState(false)

  const title = idea.source_idea ?? "Untitled idea"
  const useHref = `/dashboard/create?idea=${encodeURIComponent(title)}${
    idea.angle ? `&angle=${encodeURIComponent(idea.angle)}` : ""
  }`

  async function handleDelete() {
    if (deleting) return
    setDeleting(true)
    const res = await deletePost({ id: idea.id })
    if (res.success) {
      onDeleted()
    } else {
      setDeleting(false)
    }
  }

  return (
    <article className="flex flex-col rounded-xl border border-border/60 bg-card p-3 transition-colors hover:border-foreground/20">
      <p className="text-sm font-semibold leading-snug text-foreground">{title}</p>
      {idea.content && (
        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
          &ldquo;{idea.content}&rdquo;
        </p>
      )}
      <div className="mt-3 flex items-center gap-2">
        <span className="rounded-full border border-border/70 px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
          {angleLabel(idea.angle)}
        </span>
        <div className="ml-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleDelete}
            disabled={deleting}
            title="Delete idea"
            className="grid size-6 place-items-center rounded-md text-muted-foreground transition-colors hover:text-foreground disabled:cursor-default"
          >
            {deleting ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Trash2 className="size-3.5" />
            )}
          </button>
          <Link
            href={useHref}
            className="inline-flex items-center gap-1 rounded-full bg-foreground px-2.5 py-1 text-[11px] font-semibold text-background transition-transform active:scale-95"
          >
            Use this →
          </Link>
        </div>
      </div>
    </article>
  )
}
