"use client"

import { useMemo, useState, useTransition } from "react"
import Link from "next/link"
import {
  ArrowRight,
  CalendarClock,
  Check,
  Loader2,
  Mic,
  Pencil,
  PenLine,
  RotateCw,
  Send,
  Sparkles,
  Square,
  Trash2,
  X,
} from "lucide-react"
import {
  deletePost,
  generateFollowup,
  generateFromCapture,
  publishPost,
  recordDislike,
  refinePost,
  saveDraft,
  schedulePost,
} from "@/actions/posts"
import { angleLabel } from "@/lib/create/angles"
import { SchedulePicker } from "@/components/drafted/create/schedule-picker"
import { useVoiceCapture } from "@/components/drafted/create/use-voice-capture"

type CaptureRow = {
  id: string
  raw_text: string
  source: string
  status: string
  created_at: string
}
type PostRow = {
  id: string
  content: string
  angle: string | null
  source_idea: string | null
  capture_id: string | null
  created_at: string
}

export function ReviewQueue({
  captures,
  posts,
  linkedinConnected,
}: {
  captures: CaptureRow[]
  posts: PostRow[]
  linkedinConnected: boolean
}) {
  const [postList, setPostList] = useState<PostRow[]>(posts)
  const [captureState, setCaptureState] = useState<CaptureRow[]>(captures)

  const groups = useMemo(() => {
    const byCapture = new Map<string, PostRow[]>()
    const ungrouped: PostRow[] = []
    for (const p of postList) {
      if (p.capture_id) {
        const arr = byCapture.get(p.capture_id) ?? []
        arr.push(p)
        byCapture.set(p.capture_id, arr)
      } else {
        ungrouped.push(p)
      }
    }
    return { byCapture, ungrouped }
  }, [postList])

  function removePost(id: string) {
    setPostList((prev) => prev.filter((p) => p.id !== id))
  }
  function updatePost(id: string, content: string) {
    setPostList((prev) => prev.map((p) => (p.id === id ? { ...p, content } : p)))
  }

  const visibleCaptures = captureState.filter((capture) => {
    const capturePosts = groups.byCapture.get(capture.id) ?? []
    return capture.status === "processing" || capture.status === "failed" || capturePosts.length > 0
  })
  const isEmpty = visibleCaptures.length === 0 && groups.ungrouped.length === 0

  if (isEmpty) {
    return (
      <div className="rounded-2xl border border-border bg-card/40 p-8 text-center">
        <p className="text-base font-semibold">No posts to review.</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Drop a raw thought and I&rsquo;ll draft posts in your voice.
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 rounded-full bg-foreground px-4 py-2.5 text-sm font-semibold text-background transition-transform active:scale-95"
          >
            Drop a thought
            <ArrowRight className="size-4" />
          </Link>
          <Link
            href="/dashboard/create"
            className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2.5 text-sm font-medium text-foreground/80 transition-colors hover:text-foreground"
          >
            <PenLine className="size-4" />
            Write a post
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {captureState.map((capture) => {
        const capturePosts = groups.byCapture.get(capture.id) ?? []
        const cooking = capture.status === "processing"
        const failed = capture.status === "failed"
        // A ready capture whose posts were all handled drops out of the queue.
        if (!cooking && !failed && capturePosts.length === 0) return null

        return (
          <section key={capture.id}>
            <div className="mb-2.5 flex items-start justify-between gap-3">
              <p className="text-sm text-muted-foreground">
                <span className="text-muted-foreground/60">From your thought:</span>{" "}
                <span className="text-foreground">&ldquo;{truncate(capture.raw_text, 90)}&rdquo;</span>
              </p>
            </div>

            {cooking && <CookingNote />}
            {failed && (
              <FailedNote
                captureId={capture.id}
                onRetry={() =>
                  setCaptureState((prev) =>
                    prev.map((c) => (c.id === capture.id ? { ...c, status: "processing" } : c))
                  )
                }
              />
            )}

            <div className="space-y-3">
              {capturePosts.map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  linkedinConnected={linkedinConnected}
                  onRemove={() => removePost(post.id)}
                  onUpdate={(content) => updatePost(post.id, content)}
                />
              ))}
            </div>
          </section>
        )
      })}

      {groups.ungrouped.length > 0 && (
        <section>
          <p className="mb-2.5 text-sm text-muted-foreground/60">Drafts to review</p>
          <div className="space-y-3">
            {groups.ungrouped.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                linkedinConnected={linkedinConnected}
                onRemove={() => removePost(post.id)}
                onUpdate={(content) => updatePost(post.id, content)}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

function CookingNote() {
  return (
    <div className="mb-3 flex items-center gap-2 rounded-xl border border-border bg-card/40 px-4 py-3 text-sm text-muted-foreground">
      <Loader2 className="size-4 animate-spin text-primary" />
      Cooking your posts… check back in a moment.
    </div>
  )
}

function FailedNote({ captureId, onRetry }: { captureId: string; onRetry: () => void }) {
  const [pending, start] = useTransition()
  return (
    <div className="mb-3 flex items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm">
      <span className="text-muted-foreground">Generation didn&rsquo;t finish.</span>
      <button
        type="button"
        disabled={pending}
        onClick={() => start(async () => {
          await generateFromCapture({ captureId })
          onRetry()
        })}
        className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 font-medium transition-colors hover:text-foreground disabled:opacity-50"
      >
        {pending ? <Loader2 className="size-3.5 animate-spin" /> : <RotateCw className="size-3.5" />}
        Retry
      </button>
    </div>
  )
}

type Mode = "idle" | "editing" | "scheduling" | "sharpening"

function PostCard({
  post,
  linkedinConnected,
  onRemove,
  onUpdate,
}: {
  post: PostRow
  linkedinConnected: boolean
  onRemove: () => void
  onUpdate: (content: string) => void
}) {
  const [mode, setMode] = useState<Mode>("idle")
  const [draft, setDraft] = useState(post.content)
  const [question, setQuestion] = useState<string | null>(null)
  const [answer, setAnswer] = useState("")
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const voice = useVoiceCapture((transcript) => {
    setAnswer((prev) => (prev ? `${prev} ${transcript}` : transcript))
  })
  const recording = voice.status === "recording"
  const transcribing = voice.status === "transcribing"

  async function run<T>(key: string, fn: () => Promise<T>) {
    setBusy(key)
    setError(null)
    try {
      return await fn()
    } finally {
      setBusy(null)
    }
  }

  async function saveEdit() {
    await run("save", async () => {
      const res = await saveDraft({ id: post.id, content: draft })
      if (res.success) {
        onUpdate(draft)
        setMode("idle")
      } else setError(res.error)
    })
  }

  async function openSharpen() {
    setMode("sharpening")
    if (question) return
    await run("sharpen", async () => {
      const res = await generateFollowup({
        idea: post.source_idea ?? post.content,
        angle: post.angle ?? "raw",
      })
      if (res.success) setQuestion(res.data.question)
      else setError(res.error)
    })
  }

  async function applySharpen() {
    if (!answer.trim() || !question) return
    await run("apply", async () => {
      const res = await refinePost({
        content: post.content,
        instruction: `Work this detail in and sharpen the hook around it. Q: ${question} A: ${answer.trim()}`,
      })
      if (res.success) {
        onUpdate(res.data.content)
        setDraft(res.data.content)
        setMode("idle")
        setAnswer("")
        setQuestion(null)
      } else setError(res.error)
    })
  }

  async function approve(iso: string) {
    await run("schedule", async () => {
      const res = await schedulePost({ id: post.id, content: post.content, scheduledFor: iso })
      if (res.success) onRemove()
      else setError(res.error)
    })
  }

  async function publishNow() {
    await run("publish", async () => {
      const res = await publishPost({ id: post.id, content: post.content })
      if (res.success) onRemove()
      else setError(res.error)
    })
  }

  async function reject() {
    await run("reject", async () => {
      await recordDislike({
        variationText: post.content,
        angle: post.angle ?? undefined,
        idea: post.source_idea ?? undefined,
      })
      const res = await deletePost({ id: post.id })
      if (res.success) onRemove()
      else setError(res.error)
    })
  }

  return (
    <article className="rounded-2xl border border-border bg-card/40 p-4">
      <div className="mb-2 flex items-center gap-2">
        <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-medium text-primary">
          {angleLabel(post.angle)}
        </span>
        <span className="text-[11px] text-muted-foreground">
          {post.content.trim().split(/\s+/).length} words
        </span>
      </div>

      {mode === "editing" ? (
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          rows={8}
          className="w-full resize-y rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm leading-relaxed outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
        />
      ) : (
        <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground/90">{post.content}</p>
      )}

      {mode === "sharpening" && (
        <div className="mt-3 rounded-xl border border-primary/20 bg-primary/4 p-3">
          {busy === "sharpen" && !question ? (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" /> Finding the sharpest question…
            </p>
          ) : (
            <>
              <p className="text-sm font-medium">{question}</p>
              <div className="mt-2 flex items-end gap-2">
                <textarea
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  rows={2}
                  disabled={transcribing}
                  placeholder={
                    recording
                      ? "Listening… tap the square when done"
                      : transcribing
                        ? "Transcribing…"
                        : "Your answer — a specific detail works best"
                  }
                  className="flex-1 resize-none rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/40 disabled:opacity-60"
                />
                <button
                  type="button"
                  onClick={() => (recording ? voice.stop() : void voice.start())}
                  disabled={transcribing}
                  aria-label={recording ? "Stop recording" : "Speak your answer"}
                  className={`mb-0.5 grid size-9 shrink-0 place-items-center rounded-lg border transition-colors disabled:opacity-50 ${
                    recording
                      ? "border-transparent bg-primary text-primary-foreground"
                      : "border-border text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {transcribing ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : recording ? (
                    <Square className="size-3.5 fill-current" />
                  ) : (
                    <Mic className="size-3.5" />
                  )}
                </button>
              </div>
              {voice.error && <p className="mt-1 text-xs text-destructive">{voice.error}</p>}
              <div className="mt-2 flex gap-2">
                <PillBtn onClick={applySharpen} disabled={!answer.trim() || busy === "apply"} primary>
                  {busy === "apply" ? <Loader2 className="size-3.5 animate-spin" /> : <Sparkles className="size-3.5" />}
                  Sharpen
                </PillBtn>
                <PillBtn onClick={() => setMode("idle")}>
                  <X className="size-3.5" /> Cancel
                </PillBtn>
              </div>
            </>
          )}
        </div>
      )}

      {mode === "scheduling" && (
        <SchedulePicker
          onConfirm={(iso) => approve(iso)}
          onCancel={() => setMode("idle")}
          busy={busy === "schedule"}
        />
      )}

      {error && <p className="mt-2 text-xs text-destructive">{error}</p>}

      {mode !== "scheduling" && (
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border/60 pt-3">
          {mode === "editing" ? (
            <>
              <PillBtn onClick={saveEdit} disabled={busy === "save"} primary>
                {busy === "save" ? <Loader2 className="size-3.5 animate-spin" /> : <Check className="size-3.5" />}
                Save
              </PillBtn>
              <PillBtn onClick={() => { setDraft(post.content); setMode("idle") }}>
                <X className="size-3.5" /> Cancel
              </PillBtn>
            </>
          ) : (
            <>
              <PillBtn onClick={() => setMode("scheduling")} primary>
                <CalendarClock className="size-3.5" /> Approve &amp; schedule
              </PillBtn>
              {linkedinConnected && (
                <PillBtn onClick={publishNow} disabled={busy === "publish"}>
                  {busy === "publish" ? <Loader2 className="size-3.5 animate-spin" /> : <Send className="size-3.5" />}
                  Publish now
                </PillBtn>
              )}
              <PillBtn onClick={() => setMode("editing")}>
                <Pencil className="size-3.5" /> Edit
              </PillBtn>
              <PillBtn onClick={openSharpen}>
                <Sparkles className="size-3.5" /> Sharpen
              </PillBtn>
              <PillBtn onClick={reject} disabled={busy === "reject"} className="ml-auto text-muted-foreground">
                {busy === "reject" ? <Loader2 className="size-3.5 animate-spin" /> : <Trash2 className="size-3.5" />}
                Reject
              </PillBtn>
            </>
          )}
        </div>
      )}
    </article>
  )
}

function PillBtn({
  children,
  onClick,
  disabled,
  primary,
  className = "",
}: {
  children: React.ReactNode
  onClick: () => void
  disabled?: boolean
  primary?: boolean
  className?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-50 ${
        primary
          ? "bg-foreground text-background active:scale-95"
          : "border border-border text-foreground/80 hover:text-foreground"
      } ${className}`}
    >
      {children}
    </button>
  )
}

function truncate(s: string, n: number) {
  return s.length > n ? `${s.slice(0, n).trim()}…` : s
}
