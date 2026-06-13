"use client"

import { useState, useEffect, useRef } from "react"
import {
  CalendarClock,
  Check,
  Copy,
  ExternalLink,
  Image as ImageIcon,
  Loader2,
  Mic,
  Send,
  Sparkles,
  Square,
  Tag,
  X,
} from "lucide-react"
import {
  deletePost,
  generateFollowup,
  getRecognitionScore,
  movePostToDraft,
  publishPost,
  recordDislike,
  refinePost,
  saveDraft,
  schedulePost,
} from "@/actions/posts"
import { angleLabel } from "@/lib/create/angles"
import { useVoiceCapture } from "@/components/drafted/create/use-voice-capture"
import { SchedulePicker } from "@/components/drafted/create/schedule-picker"
import { PostSuccessScreen, type SuccessState } from "@/components/drafted/posts/post-success-screen"
import { LinkedInPreview } from "@/components/drafted/create/linkedin-preview"

type PostRow = {
  id: string
  content: string
  status: string
  angle: string | null
  source_idea: string | null
  capture_id: string | null
  scheduled_for: string | null
  published_at: string | null
  linkedin_post_urn: string | null
  created_at: string
  updated_at: string
  recognition_score: number | null
}

type Mode = "idle" | "sharpening" | "rating" | "scheduling" | "rejecting"
type RatingContext = "approve" | "publish"
type SharpenTab = "detail" | "hook" | "direct"

const REJECTION_REASONS = [
  "Didn't sound like me",
  "Too generic",
  "Too long",
  "Too polished",
  "Wrong lesson",
  "Missed the point",
  "Other",
] as const

const HOOK_STYLES = [
  { key: "question", label: "Question", instruction: "Rewrite the opening hook as a compelling question that makes the reader stop and think." },
  { key: "story", label: "Story moment", instruction: "Rewrite the opening hook by dropping into a specific moment — a scene, a sentence, a detail that pulls the reader in." },
  { key: "bold", label: "Bold claim", instruction: "Rewrite the opening hook as a bold, direct statement the founder would stand behind." },
  { key: "contrarian", label: "Contrarian", instruction: "Rewrite the opening hook by challenging the obvious take — the thing everyone assumes but is wrong about." },
  { key: "number", label: "Data-led", instruction: "Rewrite the opening hook by leading with a specific number, stat, or concrete result." },
  { key: "howto", label: "How-to", instruction: "Rewrite the opening hook as a direct, actionable line — what you do, not what happened." },
] as const

type UserProfile = {
  name: string
  avatarUrl: string | null
  headline: string
}

export function PostSlidePanel({
  post,
  linkedinConnected,
  userProfile,
  onClose,
  onPatch,
  onRemove,
}: {
  post: PostRow
  linkedinConnected: boolean
  userProfile?: UserProfile
  onClose: () => void
  onPatch: (fields: Partial<PostRow>) => void
  onRemove: () => void
}) {
  const [content, setContent] = useState(post.content)
  const [mode, setMode] = useState<Mode>("idle")
  const [ratingCtx, setRatingCtx] = useState<RatingContext>("approve")
  const [pendingRating, setPendingRating] = useState<number | null>(null)
  const [pendingFeedbackText, setPendingFeedbackText] = useState("")
  const [rejectReason, setRejectReason] = useState<string | undefined>(undefined)
  const [rejectOtherText, setRejectOtherText] = useState("")
  const [rejectRating, setRejectRating] = useState<number | null>(null)
  const [sharpenTab, setSharpenTab] = useState<SharpenTab>("detail")
  const [showPreview, setShowPreview] = useState(false)
  const [questions, setQuestions] = useState<string[]>([])
  const [answers, setAnswers] = useState<string[]>([])
  const [currentQIdx, setCurrentQIdx] = useState(0)
  const [directInstruction, setDirectInstruction] = useState("")
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [successState, setSuccessState] = useState<SuccessState | null>(null)
  const [recognitionScore, setRecognitionScore] = useState<number | null>(post.recognition_score)

  const voice = useVoiceCapture((transcript) => {
    if (mode === "sharpening" && sharpenTab === "direct") {
      setDirectInstruction((prev) => (prev ? `${prev} ${transcript}` : transcript))
    } else if (mode === "sharpening" && sharpenTab === "detail") {
      setAnswers((prev) => {
        const next = [...prev]
        next[currentQIdx] = next[currentQIdx] ? `${next[currentQIdx]} ${transcript}` : transcript
        return next
      })
    } else {
      setContent((prev) => (prev ? `${prev} ${transcript}` : transcript))
    }
  })

  const recording = voice.status === "recording"
  const transcribing = voice.status === "transcribing"

  // sync content if a different post is opened
  useEffect(() => {
    setContent(post.content)
    setMode("idle")
    setError(null)
    setQuestions([])
    setAnswers([])
    setCurrentQIdx(0)
    setDirectInstruction("")
    setShowPreview(false)
    setPendingRating(null)
    setPendingFeedbackText("")
    setRejectReason(undefined)
    setRejectOtherText("")
    setRejectRating(null)
    setSuccessState(null)
    setRecognitionScore(post.recognition_score)
  }, [post.id, post.content, post.recognition_score])

  // Voice score: show the stored score (same value the create flow wrote). If a
  // legacy post has none, compute it once; when the user edits, refresh it
  // debounced — always via getRecognitionScore, so the number is consistent
  // across the create flow and this panel (no word-count proxy).
  useEffect(() => {
    const trimmed = content.trim()
    if (!trimmed) return
    const edited = content !== post.content
    if (!edited && post.recognition_score != null) return // stable read, no recompute
    const t = setTimeout(
      async () => {
        const res = await getRecognitionScore({ postId: post.id, content })
        if (res.success) setRecognitionScore(res.data.score)
      },
      edited ? 1500 : 0,
    )
    return () => clearTimeout(t)
  }, [content, post.id, post.content, post.recognition_score])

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
      const res = await saveDraft({ id: post.id, content })
      if (res.success) {
        onPatch({ content })
      } else {
        setError(res.error)
      }
    })
  }

  async function openSharpen() {
    setMode("sharpening")
    if (questions.length) return
    await run("sharpen", async () => {
      const res = await generateFollowup({
        idea: post.source_idea ?? content,
        angle: post.angle ?? "raw",
      })
      if (res.success) {
        setQuestions(res.data.questions.length ? res.data.questions : [res.data.question])
        setAnswers(res.data.questions.length ? res.data.questions.map(() => "") : [""])
        setCurrentQIdx(0)
      } else setError(res.error)
    })
  }

  async function applyRefinement(instruction: string) {
    await run("apply", async () => {
      const res = await refinePost({ content, instruction })
      if (res.success) {
        await saveDraft({ id: post.id, content: res.data.content })
        setContent(res.data.content)
        onPatch({ content: res.data.content })
        setMode("idle")
        setQuestions([])
        setAnswers([])
        setCurrentQIdx(0)
        setDirectInstruction("")
      } else setError(res.error)
    })
  }

  function advanceQuestion() {
    const current = answers[currentQIdx]?.trim()
    if (!current) return
    setCurrentQIdx((i) => i + 1)
  }

  async function applySharpen() {
    const qaPairs = questions
      .map((q, i) => (answers[i]?.trim() ? `Q: ${q} A: ${answers[i]!.trim()}` : null))
      .filter(Boolean)
    if (!qaPairs.length) return
    await applyRefinement(
      `Work these details in and sharpen the post around them. ${qaPairs.join(" ")}`,
    )
  }

  async function applyHookStyle(instruction: string) {
    await applyRefinement(`${instruction} Keep the body of the post intact — only change the opening hook.`)
  }

  async function applyDirectInstruction() {
    if (!directInstruction.trim()) return
    await applyRefinement(directInstruction.trim())
  }

  async function approveAndSchedule(iso: string) {
    await run("schedule", async () => {
      const res = await schedulePost({
        id: post.id,
        content,
        scheduledFor: iso,
        rating: pendingRating ?? undefined,
        feedbackText: pendingFeedbackText.trim() || undefined,
      })
      if (res.success) {
        onPatch({ status: "scheduled", scheduled_for: iso })
        setMode("idle")
        setPendingRating(null)
        setPendingFeedbackText("")
        setSuccessState({ type: "scheduled", scheduledFor: iso })
      } else setError(res.error)
    })
  }

  async function publishNow() {
    await run("publish", async () => {
      const res = await publishPost({
        id: post.id,
        content,
        rating: pendingRating ?? undefined,
        feedbackText: pendingFeedbackText.trim() || undefined,
      })
      if (res.success) {
        onPatch({ status: "published", published_at: new Date().toISOString() })
        setPendingRating(null)
        setPendingFeedbackText("")
        setSuccessState({ type: "published", urn: post.linkedin_post_urn })
      } else setError(res.error)
    })
  }

  async function reject() {
    await run("reject", async () => {
      const reason =
        rejectReason === "Other" && rejectOtherText.trim()
          ? rejectOtherText.trim()
          : rejectReason
      await recordDislike({
        variationText: content,
        angle: post.angle ?? undefined,
        idea: post.source_idea ?? undefined,
        reason,
        rating: rejectRating ?? undefined,
      })
      const res = await deletePost({ id: post.id })
      if (res.success) onRemove()
      else setError(res.error)
    })
  }

  async function doDelete() {
    await run("delete", async () => {
      const res = await deletePost({ id: post.id })
      if (res.success) onRemove()
      else setError(res.error)
    })
  }

  async function copyText() {
    try {
      await navigator.clipboard.writeText(content)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1500)
    } catch {
      setError("Could not copy.")
    }
  }

  const charCount = content.length
  const isPublished = post.status === "published"
  const isNeedsReview = post.status === "review"
  const isDraft = post.status === "draft"
  const isScheduled = post.status === "scheduled"

  // Real voice-recognition score from post_analytics (written by the create flow
  // and the background generator). Null until computed for legacy posts.
  const scoreColor =
    recognitionScore == null
      ? "bg-muted-foreground/40"
      : recognitionScore >= 7
        ? "bg-green-500"
        : recognitionScore >= 5
          ? "bg-amber-500"
          : "bg-red-500"
  const scoreText =
    recognitionScore == null
      ? "text-muted-foreground"
      : recognitionScore >= 7
        ? "text-green-500"
        : recognitionScore >= 5
          ? "text-amber-500"
          : "text-red-500"

  if (successState) {
    return (
      <div className="flex h-full flex-col overflow-hidden">
        <PostSuccessScreen
          state={successState}
          postContent={content}
          onClose={() => {
            setSuccessState(null)
            onClose()
          }}
        />
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col overflow-hidden">
      {/* Header */}
      <div className="flex shrink-0 items-center justify-between border-b border-border px-5 py-3.5">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-foreground">Edit post</span>
          <span className="rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-medium capitalize text-muted-foreground">
            {post.status === "review" ? "Needs Review" : post.status}
          </span>
          {post.angle && (
            <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-medium text-primary">
              {angleLabel(post.angle)}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="grid size-7 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          aria-label="Close panel"
        >
          <X className="size-4" />
        </button>
      </div>

      {/* Scrollable body */}
      <div className="flex-1 overflow-y-auto px-5 py-4">
        {/* Recognition score */}
        <div className="mb-4 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-muted-foreground">Sounds like you</span>
            <span className={`text-[11px] font-semibold tabular-nums ${scoreText}`}>
              {recognitionScore != null ? `${recognitionScore}/10` : "…"}
            </span>
          </div>
          <div className="h-1 w-full overflow-hidden rounded-full bg-muted">
            <div
              className={`h-full rounded-full transition-all ${scoreColor}`}
              style={{ width: `${(recognitionScore ?? 0) * 10}%` }}
            />
          </div>
        </div>

        {/* Textarea */}
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          disabled={isPublished}
          rows={12}
          maxLength={3000}
          className="w-full resize-none rounded-xl border border-border bg-background px-3.5 py-3 text-sm leading-relaxed outline-none focus-visible:ring-2 focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-70"
        />
        <div className="mt-1 flex justify-end">
          <span className={`text-[11px] tabular-nums ${charCount > 2800 ? "text-amber-500" : "text-muted-foreground/50"}`}>
            {charCount}/3000
          </span>
        </div>

        {/* Tool row */}
        {!isPublished && (
          <div className="mt-3 flex flex-wrap gap-2">
            <ToolBtn
              icon={<Sparkles className="size-3.5" />}
              label="Sharpen"
              active={mode === "sharpening"}
              onClick={() => mode === "sharpening" ? setMode("idle") : openSharpen()}
            />
            <ToolBtn
              icon={<Tag className="size-3.5" />}
              label="Preview"
              active={showPreview}
              onClick={() => setShowPreview((v) => !v)}
            />
            <ToolBtn
              icon={<Mic className="size-3.5" />}
              label={recording ? "Stop" : transcribing ? "…" : "Voice"}
              active={recording}
              onClick={() => recording ? voice.stop() : void voice.start()}
              disabled={transcribing}
            />
          </div>
        )}

        {/* Sharpen section */}
        {mode === "sharpening" && (
          <div className="mt-3 rounded-xl border border-primary/20 bg-primary/5 p-3 space-y-3">
            <div className="flex gap-1 rounded-lg border border-border/60 bg-background p-0.5 w-fit">
              {([["detail", "Add detail"], ["hook", "Change hook"], ["direct", "My suggestion"]] as const).map(([tab, label]) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setSharpenTab(tab)}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${sharpenTab === tab ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"}`}
                >
                  {label}
                </button>
              ))}
            </div>

            {sharpenTab === "detail" && (
              <>
                {busy === "sharpen" && !questions.length ? (
                  <p className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Loader2 className="size-4 animate-spin" /> Digging into your idea…
                  </p>
                ) : questions.length > 0 && (
                  <>
                    {/* Progress dots */}
                    {questions.length > 1 && (
                      <div className="flex items-center gap-1.5">
                        {questions.map((_, i) => (
                          <span
                            key={i}
                            className={`size-1.5 rounded-full transition-colors ${
                              i < currentQIdx
                                ? "bg-primary"
                                : i === currentQIdx
                                  ? "bg-foreground"
                                  : "bg-border"
                            }`}
                          />
                        ))}
                        <span className="ml-1 text-[11px] text-muted-foreground">
                          {currentQIdx + 1} of {questions.length}
                        </span>
                      </div>
                    )}

                    <p className="text-sm font-medium">{questions[currentQIdx]}</p>

                    <div className="flex items-end gap-2">
                      <textarea
                        value={answers[currentQIdx] ?? ""}
                        onChange={(e) => {
                          const val = e.target.value
                          setAnswers((prev) => {
                            const next = [...prev]
                            next[currentQIdx] = val
                            return next
                          })
                        }}
                        rows={2}
                        disabled={transcribing}
                        placeholder={recording ? "Listening…" : transcribing ? "Transcribing…" : "A specific detail works best"}
                        className="flex-1 resize-none rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/40 disabled:opacity-60"
                      />
                      <button
                        type="button"
                        onClick={() => recording ? voice.stop() : void voice.start()}
                        disabled={transcribing}
                        aria-label={recording ? "Stop" : "Speak"}
                        className={`mb-0.5 grid size-9 shrink-0 place-items-center rounded-lg border transition-colors disabled:opacity-50 ${recording ? "border-transparent bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:text-foreground"}`}
                      >
                        {transcribing ? <Loader2 className="size-3.5 animate-spin" /> : recording ? <Square className="size-3.5 fill-current" /> : <Mic className="size-3.5" />}
                      </button>
                    </div>

                    <div className="flex gap-2">
                      {currentQIdx < questions.length - 1 ? (
                        <PillBtn
                          onClick={advanceQuestion}
                          disabled={!answers[currentQIdx]?.trim()}
                          primary
                        >
                          Next →
                        </PillBtn>
                      ) : (
                        <PillBtn
                          onClick={applySharpen}
                          disabled={!answers[currentQIdx]?.trim() || busy === "apply"}
                          primary
                        >
                          {busy === "apply" ? <Loader2 className="size-3.5 animate-spin" /> : <Sparkles className="size-3.5" />}
                          Apply
                        </PillBtn>
                      )}
                      <PillBtn onClick={() => setMode("idle")}><X className="size-3.5" /> Cancel</PillBtn>
                    </div>
                  </>
                )}
              </>
            )}

            {sharpenTab === "hook" && (
              <>
                <p className="text-xs text-muted-foreground">Pick a hook style — rewrites only the opening line.</p>
                <div className="flex flex-wrap gap-1.5">
                  {HOOK_STYLES.map((style) => (
                    <button
                      key={style.key}
                      type="button"
                      disabled={busy === "apply"}
                      onClick={() => applyHookStyle(style.instruction)}
                      className="rounded-full border border-border px-3 py-1.5 text-xs font-medium text-foreground/80 transition-colors hover:border-foreground/40 hover:text-foreground disabled:opacity-50"
                    >
                      {busy === "apply" ? <Loader2 className="inline size-3 animate-spin mr-1" /> : null}
                      {style.label}
                    </button>
                  ))}
                </div>
                <PillBtn onClick={() => setMode("idle")}><X className="size-3.5" /> Cancel</PillBtn>
              </>
            )}

            {sharpenTab === "direct" && (
              <>
                <p className="text-xs text-muted-foreground">Tell me exactly what to change.</p>
                <div className="flex items-end gap-2">
                  <textarea
                    value={directInstruction}
                    onChange={(e) => setDirectInstruction(e.target.value)}
                    rows={2}
                    disabled={transcribing}
                    placeholder={recording ? "Listening…" : transcribing ? "Transcribing…" : "e.g. Make the hook shorter, add the $10k number"}
                    className="flex-1 resize-none rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/40 disabled:opacity-60"
                  />
                  <button
                    type="button"
                    onClick={() => recording ? voice.stop() : void voice.start()}
                    disabled={transcribing}
                    aria-label={recording ? "Stop" : "Speak"}
                    className={`mb-0.5 grid size-9 shrink-0 place-items-center rounded-lg border transition-colors disabled:opacity-50 ${recording ? "border-transparent bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:text-foreground"}`}
                  >
                    {transcribing ? <Loader2 className="size-3.5 animate-spin" /> : recording ? <Square className="size-3.5 fill-current" /> : <Mic className="size-3.5" />}
                  </button>
                </div>
                <div className="flex gap-2">
                  <PillBtn onClick={applyDirectInstruction} disabled={!directInstruction.trim() || busy === "apply"} primary>
                    {busy === "apply" ? <Loader2 className="size-3.5 animate-spin" /> : <Sparkles className="size-3.5" />}
                    Rewrite
                  </PillBtn>
                  <PillBtn onClick={() => setMode("idle")}><X className="size-3.5" /> Cancel</PillBtn>
                </div>
              </>
            )}
          </div>
        )}

        {/* LinkedIn preview */}
        {showPreview && (
          <div className="mt-3">
            <LinkedInPreview
              content={content}
              name={userProfile?.name ?? "You"}
              headline={userProfile?.headline ?? "Founder"}
              avatarUrl={userProfile?.avatarUrl}
            />
          </div>
        )}

        {/* Rating step (before scheduling or publish now) */}
        {mode === "rating" && (
          <div className="mt-3 rounded-xl border border-border bg-card/60 p-4 space-y-3">
            <p className="text-xs font-medium text-foreground/70">How much do you like this post?</p>
            <div className="flex flex-wrap gap-1.5">
              {[1,2,3,4,5,6,7,8,9,10].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setPendingRating(pendingRating === n ? null : n)}
                  className={`size-8 rounded-lg text-xs font-semibold transition-colors ${
                    pendingRating === n
                      ? "bg-foreground text-background"
                      : "border border-border text-foreground/60 hover:border-foreground/40 hover:text-foreground"
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={pendingFeedbackText}
              onChange={(e) => setPendingFeedbackText(e.target.value)}
              placeholder="What works about it? (optional)"
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring/40 placeholder:text-muted-foreground/40"
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (ratingCtx === "publish") {
                    void publishNow()
                    setMode("idle")
                  } else {
                    setMode("scheduling")
                  }
                }}
                disabled={busy === "publish" || busy === "schedule"}
                className="inline-flex items-center gap-1.5 rounded-full bg-foreground px-4 py-1.5 text-xs font-semibold text-background transition-transform active:scale-95 disabled:opacity-50"
              >
                {(busy === "publish" || busy === "schedule") ? <Loader2 className="size-3 animate-spin" /> : null}
                {ratingCtx === "publish" ? "Publish now" : "Continue →"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setPendingRating(null)
                  setPendingFeedbackText("")
                  if (ratingCtx === "publish") {
                    void publishNow()
                    setMode("idle")
                  } else {
                    setMode("scheduling")
                  }
                }}
                className="text-xs text-muted-foreground/60 hover:text-muted-foreground"
              >
                Skip
              </button>
            </div>
          </div>
        )}

        {/* Scheduling picker */}
        {mode === "scheduling" && (
          <div className="mt-3">
            <SchedulePicker
              initial={post.scheduled_for ? new Date(post.scheduled_for) : undefined}
              onConfirm={(iso) => approveAndSchedule(iso)}
              onCancel={() => setMode("idle")}
              busy={busy === "schedule"}
            />
          </div>
        )}

        {/* Rejection reasons */}
        {mode === "rejecting" && (
          <div className="mt-3 rounded-xl border border-border bg-card/60 p-4 space-y-3">
            <div>
              <p className="mb-2 text-xs font-medium text-foreground/70">What was wrong with this post?</p>
              <div className="flex flex-wrap gap-1.5">
                {REJECTION_REASONS.map((reason) => (
                  <button
                    key={reason}
                    type="button"
                    onClick={() => setRejectReason(rejectReason === reason ? undefined : reason)}
                    className={`rounded-full border px-2.5 py-1 text-xs transition-colors ${
                      rejectReason === reason
                        ? "border-destructive/60 bg-destructive/10 text-foreground"
                        : "border-border text-foreground/70 hover:border-destructive/40 hover:text-foreground"
                    }`}
                  >
                    {reason}
                  </button>
                ))}
              </div>
              {rejectReason === "Other" && (
                <textarea
                  value={rejectOtherText}
                  onChange={(e) => setRejectOtherText(e.target.value)}
                  rows={2}
                  autoFocus
                  placeholder="What was wrong with it?"
                  className="mt-2 w-full resize-none rounded-lg border border-border bg-background px-3 py-2 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring/40 placeholder:text-muted-foreground/40"
                />
              )}
            </div>
            <div>
              <p className="mb-2 text-xs font-medium text-foreground/70">How close did it get? <span className="text-muted-foreground/50 font-normal">(optional)</span></p>
              <div className="flex flex-wrap gap-1.5">
                {[1,2,3,4,5,6,7,8,9,10].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setRejectRating(rejectRating === n ? null : n)}
                    className={`size-8 rounded-lg text-xs font-semibold transition-colors ${
                      rejectRating === n
                        ? "bg-foreground text-background"
                        : "border border-border text-foreground/60 hover:border-foreground/40 hover:text-foreground"
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                disabled={busy === "reject"}
                onClick={() => reject()}
                className="inline-flex items-center gap-1.5 rounded-full border border-destructive/40 px-4 py-1.5 text-xs font-semibold text-destructive transition-colors hover:bg-destructive/10 disabled:opacity-50"
              >
                {busy === "reject" ? <Loader2 className="size-3 animate-spin" /> : null}
                Reject post
              </button>
              <button
                type="button"
                onClick={() => { setMode("idle"); setRejectReason(undefined); setRejectOtherText(""); setRejectRating(null) }}
                className="text-xs text-muted-foreground/50 hover:text-muted-foreground"
              >
                Never mind
              </button>
            </div>
          </div>
        )}

        {error && <p className="mt-3 text-xs text-destructive">{error}</p>}
      </div>

      {/* Sticky footer */}
      <div className="shrink-0 border-t border-border bg-background px-5 py-4 space-y-2.5">
        {/* Save unsaved content indicator */}
        {content !== post.content && !isPublished && (
          <div className="flex items-center justify-between rounded-lg bg-muted/60 px-3 py-2">
            <span className="text-xs text-muted-foreground">Unsaved changes</span>
            <button
              type="button"
              onClick={saveEdit}
              disabled={busy === "save"}
              className="inline-flex items-center gap-1.5 rounded-full bg-foreground px-3 py-1 text-xs font-semibold text-background transition-transform active:scale-95 disabled:opacity-50"
            >
              {busy === "save" ? <Loader2 className="size-3 animate-spin" /> : <Check className="size-3" />}
              Save
            </button>
          </div>
        )}

        {/* Primary CTA */}
        {!isPublished && mode !== "rating" && mode !== "scheduling" && mode !== "rejecting" && (
          <>
            {linkedinConnected ? (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => { setRatingCtx("approve"); setMode(isScheduled ? "scheduling" : "rating") }}
                  disabled={busy === "schedule"}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-foreground py-2.5 text-sm font-semibold text-background transition-transform active:scale-[0.98] disabled:opacity-50"
                >
                  <CalendarClock className="size-4" />
                  {isNeedsReview ? "Approve & schedule" : isScheduled ? "Reschedule" : "Schedule"}
                </button>
                <button
                  type="button"
                  onClick={() => { setRatingCtx("publish"); setMode("rating") }}
                  disabled={busy === "publish"}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-foreground py-2.5 text-sm font-semibold text-background transition-transform active:scale-[0.98] disabled:opacity-50"
                >
                  {busy === "publish" ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
                  Post now
                </button>
              </div>
            ) : (
              <div className="rounded-xl border border-border bg-muted/40 px-4 py-3 space-y-2">
                <p className="text-xs font-medium text-foreground/80">Connect LinkedIn to schedule or publish posts.</p>
                <a
                  href="/api/linkedin/connect"
                  className="inline-flex items-center gap-1.5 rounded-full bg-foreground px-4 py-1.5 text-xs font-semibold text-background transition-transform active:scale-95"
                >
                  <ExternalLink className="size-3.5" />
                  Connect LinkedIn
                </a>
              </div>
            )}
          </>
        )}

        {/* Secondary actions */}
        {!isPublished && mode === "idle" && (
          <div className="flex flex-wrap gap-2">
            <PillBtn onClick={copyText}>
              <Copy className="size-3.5" />
              {copied ? "Copied" : "Copy"}
            </PillBtn>

            {isNeedsReview && (
              <PillBtn
                onClick={async () => {
                  await run("draft", async () => {
                    const res = await movePostToDraft({ id: post.id })
                    if (res.success) onPatch({ status: "draft" })
                    else setError(res.error)
                  })
                }}
                disabled={busy === "draft"}
              >
                {busy === "draft" ? <Loader2 className="size-3.5 animate-spin" /> : null}
                Save as draft
              </PillBtn>
            )}

            {isNeedsReview ? (
              <PillBtn onClick={() => setMode("rejecting")} className="ml-auto text-muted-foreground">
                <X className="size-3.5" /> Reject
              </PillBtn>
            ) : (
              <PillBtn onClick={doDelete} disabled={busy === "delete"} className="ml-auto text-muted-foreground">
                {busy === "delete" ? <Loader2 className="size-3.5 animate-spin" /> : <X className="size-3.5" />}
                Delete
              </PillBtn>
            )}
          </div>
        )}

        {/* Published state */}
        {isPublished && (
          <div className="flex flex-wrap gap-2">
            <PillBtn onClick={copyText}>
              <Copy className="size-3.5" />
              {copied ? "Copied" : "Copy text"}
            </PillBtn>
            {post.linkedin_post_urn && (
              <PillBtn
                onClick={() =>
                  window.open(
                    `https://www.linkedin.com/feed/update/${post.linkedin_post_urn}`,
                    "_blank",
                    "noopener"
                  )
                }
              >
                <ExternalLink className="size-3.5" /> View on LinkedIn
              </PillBtn>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

function ToolBtn({
  icon,
  label,
  active,
  onClick,
  disabled,
}: {
  icon: React.ReactNode
  label: string
  active?: boolean
  onClick: () => void
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-50 ${
        active
          ? "border-foreground/40 bg-foreground text-background"
          : "border-border text-muted-foreground hover:text-foreground"
      }`}
    >
      {icon}
      {label}
    </button>
  )
}

function PillBtn({
  children,
  onClick,
  disabled,
  primary,
  title,
  className = "",
}: {
  children: React.ReactNode
  onClick: () => void
  disabled?: boolean
  primary?: boolean
  title?: string
  className?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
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
