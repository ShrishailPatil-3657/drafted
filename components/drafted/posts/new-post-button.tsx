"use client"

import { useState } from "react"
import { Plus } from "lucide-react"
import { NewPostModal } from "@/components/drafted/posts/new-post-modal"

export function NewPostButton() {
  const [open, setOpen] = useState(false)

  return (
    <>
      {open && <NewPostModal onClose={() => setOpen(false)} />}
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-full bg-foreground px-4 py-2 text-sm font-semibold text-background transition-transform active:scale-95"
      >
        <Plus className="size-4" />
        New post
      </button>
    </>
  )
}
