"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { Check, Sparkles, X } from "lucide-react"
import { Composer } from "./composer"
import { IdeaGenerator } from "./idea-generator"
import { Followup } from "./followup"
import { Variations } from "./variations"
import { Editor, type EditorMedia } from "./editor"
import type { TagCandidate } from "./tag-panel"
import { uploadPostImage } from "@/lib/create/upload"
import type { PostAngle } from "@/lib/create/angles"
import { useAnalytics } from "@/hooks/use-analytics"
import {
  detectPostMentions,
  generateFollowup,
  generateVariations,
  getRecognitionScore,
  publishPost,
  recordDislike,
  refinePost,
  saveDraft,
  schedulePost,
  searchMentions,
  type PostMention,
} from "@/actions/posts"
import type { MonthlyUsage } from "@/lib/usage"

type Stage = "compose" | "followup" | "variations" | "editor" | "done"
type Mode = "voice" | "text"

const STEPS: { key: Stage; label: string }[] = [
  { key: "compose", label: "Compose" },
  { key: "followup", label: "Hook" },
  { key: "variations", label: "Pick" },
  { key: "editor", label: "Polish" },
]

export function CreatePostFlow({
  author,
  linkedinConnected,
  hasVoiceProfile,
  usage,
  initialIdea,
  initialAngle,
}: {
  author: { name: string; headline: string; avatarUrl?: string | null }
  linkedinConnected: boolean
  hasVoiceProfile: boolean
  usage?: MonthlyUsage
  initialIdea?: string
  initialAngle?: string
}) {
  const router = useRouter()
  const { capture } = useAnalytics()
  const [stage, setStage] = React.useState<Stage>("compose")
  const [mode, setMode] = React.useState<Mode>("voice")

  const [idea, setIdea] = React.useState(initialIdea ?? "")
  const [angle, setAngle] = React.useState<PostAngle>(
    (["raw", "story", "lesson", "hot_take", "playbook", "win", "other"].includes(initialAngle ?? "")
      ? initialAngle
      : "raw") as PostAngle
  )
  const [customAngle, setCustomAngle] = React.useState("")
  const [followupQuestions, setFollowupQuestions] = React.useState<string[]>([])
  const [followupAnswers, setFollowupAnswers] = React.useState<string[]>([])
  const [variations, setVariations] = React.useState<string[]>([])
  const [activeVariation, setActiveVariation] = React.useState(0)
  const [content, setContent] = React.useState("")
  const [postId, setPostId] = React.useState<string | undefined>()
  const [media, setMedia] = React.useState<EditorMedia>(null)
  const [uploadingMedia, setUploadingMedia] = React.useState(false)
  const [mentions, setMentions] = React.useState<PostMention[]>([])
  const [detectedNames, setDetectedNames] = React.useState<string[]>([])

  const [busy, setBusy] = React.useState(false)
  const [refining, setRefining] = React.useState(false)
  const [publishing, setPublishing] = React.useState(false)
  const [scheduling, setScheduling] = React.useState(false)
  const [autosave, setAutosave] = React.useState<"idle" | "saving" | "saved">("idle")
  const [error, setError] = React.useState<string | null>(null)
  const [doneKind, setDoneKind] = React.useState<"published" | "scheduled">("published")
  const [recognitionScore, setRecognitionScore] = React.useState<number | null>(null)

  // ─── transitions ───
  async function runVariations(answers: string[], feedback = "", previous?: string[]) {
    setBusy(true)
    setError(null)
    const res = await generateVariations({
      idea,
      angle,
      customAngle: angle === "other" ? customAngle : undefined,
      followupQuestion: followupQuestions[0],
      followupAnswer: answers[0],
      followupAnswers: answers,
      feedback: feedback.trim() || undefined,
      previous: previous && previous.length ? previous : undefined,
    })
    setBusy(false)
    if (!res.success) return setError(res.error)
    setVariations(res.data.variations)
    setStage("variations")
  }

  async function onGenerate() {
    capture({ event: "post_compose_started", angle, mode })
    setBusy(true)
    setError(null)
    const res = await generateFollowup({ idea, angle })
    setBusy(false)
    if (res.success && res.data.questions.length > 0) {
      setFollowupAnswers(new Array(res.data.questions.length).fill(""))
      setFollowupQuestions(res.data.questions)
      setStage("followup")
    } else {
      // No follow-up available — go straight to writing.
      await runVariations([])
    }
  }

  async function onPickVariation(i: number) {
    const picked = variations[i] ?? ""
    capture({
      event: "post_variation_selected",
      angle,
      variation_index: i,
      word_count: picked.split(/\s+/).filter(Boolean).length,
    })
    setActiveVariation(i)
    setContent(picked)
    setMentions([])
    setDetectedNames([])
    setStage("editor")
    setAutosave("saving")
    const res = await saveDraft({
      content: picked,
      angle,
      sourceIdea: idea,
      followupQuestion: followupQuestions[0] || undefined,
      followupAnswer: followupAnswers[0] || undefined,
      variations,
    })
    if (res.success) {
      setPostId(res.data.post.id)
      setAutosave("saved")
    } else {
      setAutosave("idle")
      setError(res.error)
    }
    // Surface names to offer tagging (non-blocking).
    detectPostMentions({ content: picked }).then((r) => {
      if (r.success) setDetectedNames(r.data.names)
    })
  }

  // ─── editor autosave (debounced) ───
  const firstEditorRender = React.useRef(true)
  React.useEffect(() => {
    if (stage !== "editor" || !postId) return
    if (firstEditorRender.current) {
      firstEditorRender.current = false
      return
    }
    setAutosave("saving")
    const t = setTimeout(async () => {
      const res = await saveDraft({
        id: postId,
        content,
        angle,
        sourceIdea: idea,
        mediaUrl: media?.url ?? null,
        mediaType: media?.type ?? null,
      })
      setAutosave(res.success ? "saved" : "idle")
    }, 1200)
    return () => clearTimeout(t)
  }, [content, stage, postId, angle, idea, media])

  // ─── recognition score (debounced, editor only) ───
  React.useEffect(() => {
    if (stage !== "editor" || !content.trim() || !postId) return
    const t = setTimeout(async () => {
      const res = await getRecognitionScore({ postId, content })
      if (res.success) setRecognitionScore(res.data.score)
    }, 2000)
    return () => clearTimeout(t)
  }, [content, stage, postId])

  async function onRefine(instruction: string) {
    capture({ event: "post_refined", instruction })
    setRefining(true)
    setError(null)
    const res = await refinePost({ content, instruction })
    setRefining(false)
    if (res.success) setContent(res.data.content)
    else setError(res.error)
  }

  async function onAddImage(file: File) {
    setUploadingMedia(true)
    setError(null)
    const res = await uploadPostImage(file)
    setUploadingMedia(false)
    if ("url" in res) {
      capture({ event: "post_image_uploaded", file_type: file.type })
      const m: EditorMedia = { url: res.url, type: "image" }
      setMedia(m)
      if (postId) await saveDraft({ id: postId, content, angle, sourceIdea: idea, mediaUrl: m.url, mediaType: m.type })
    } else {
      setError(res.error)
    }
  }

  function onRemoveMedia() {
    capture({ event: "post_image_removed" })
    setMedia(null)
    if (postId) void saveDraft({ id: postId, content, angle, sourceIdea: idea, mediaUrl: null, mediaType: null })
  }

  async function onSearchMention(query: string) {
    const res = await searchMentions({ query })
    return res.success ? { candidates: res.data.candidates } : { error: res.error }
  }

  function onAddMention(c: TagCandidate) {
    if (mentions.some((m) => m.urn === c.urn)) return
    capture({ event: "post_mention_added", entity_type: c.urn.includes(":organization:") ? "organization" : "person" })
    // The tagged name must appear in the text for LinkedIn to anchor the tag.
    const nextContent = content.includes(c.name) ? content : `${content}\n\n${c.name}`
    const next = [...mentions, { name: c.name, urn: c.urn }]
    setMentions(next)
    if (nextContent !== content) setContent(nextContent)
    if (postId) void saveDraft({ id: postId, content: nextContent, mentions: next })
  }

  function onRemoveMention(urn: string) {
    const next = mentions.filter((m) => m.urn !== urn)
    setMentions(next)
    if (postId) void saveDraft({ id: postId, mentions: next })
  }

  async function onSaveDraft() {
    setAutosave("saving")
    const res = await saveDraft({
      id: postId,
      content,
      angle,
      sourceIdea: idea,
      mediaUrl: media?.url ?? null,
      mediaType: media?.type ?? null,
    })
    if (res.success) {
      capture({
        event: "post_draft_saved",
        angle,
        word_count: content.split(/\s+/).filter(Boolean).length,
      })
      setPostId(res.data.post.id)
      setAutosave("saved")
    } else setError(res.error)
  }

  async function onSchedule(whenIso: string) {
    if (!postId) return
    setScheduling(true)
    setError(null)
    const res = await schedulePost({ id: postId, content, scheduledFor: whenIso })
    setScheduling(false)
    if (res.success) {
      capture({
        event: "post_scheduled",
        angle,
        word_count: content.split(/\s+/).filter(Boolean).length,
        has_image: Boolean(media),
      })
      setDoneKind("scheduled")
      setStage("done")
    } else setError(res.error)
  }

  async function onPublish() {
    if (!postId) return
    setPublishing(true)
    setError(null)
    const res = await publishPost({ id: postId, content })
    setPublishing(false)
    if (res.success) {
      capture({
        event: "post_published",
        angle,
        word_count: content.split(/\s+/).filter(Boolean).length,
        has_image: Boolean(media),
        has_mentions: mentions.length > 0,
      })
      setDoneKind("published")
      setStage("done")
    } else setError(res.error)
  }

  function reset() {
    setStage("compose")
    setIdea("")
    setAngle("raw")
    setCustomAngle("")
    setFollowupQuestions([])
    setFollowupAnswers([])
    setVariations([])
    setContent("")
    setPostId(undefined)
    setMedia(null)
    setUploadingMedia(false)
    setMentions([])
    setDetectedNames([])
    setAutosave("idle")
    setRecognitionScore(null)
    firstEditorRender.current = true
  }

  const activeStepIndex = STEPS.findIndex((s) => s.key === stage)
  const betaEnded = usage?.betaExpired ?? false
  const ideasLeft = usage && !usage.hasAccess ? Math.max(0, usage.ideasLimit - usage.ideasUsed) : null
  const isBlocked = betaEnded || (ideasLeft !== null && ideasLeft === 0)

  if (isBlocked) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-4 text-center">
        {betaEnded ? (
          <>
            <div className="mb-4 grid size-14 place-items-center rounded-2xl bg-zinc-800">
              <Sparkles className="size-6 text-zinc-400" />
            </div>
            <h2 className="font-display text-xl font-semibold tracking-tight">Your beta has ended</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Your voice profile and posts are saved. Subscribe to pick up right where you left off.
            </p>
            <a
              href="/pricing"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-zinc-50 px-5 py-2.5 text-sm font-semibold text-zinc-950 transition-transform active:scale-95"
            >
              Subscribe to continue
            </a>
          </>
        ) : (
          <>
            <div className="mb-4 grid size-14 place-items-center rounded-2xl bg-zinc-800">
              <span className="text-2xl font-bold text-zinc-400">30</span>
            </div>
            <h2 className="font-display text-xl font-semibold tracking-tight">Ideas used up this month</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              You&apos;ve used all 30 ideas for {new Date().toLocaleString("default", { month: "long" })}.
              Resets on the 1st.
            </p>
            <a
              href="/pricing"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-zinc-50 px-5 py-2.5 text-sm font-semibold text-zinc-950 transition-transform active:scale-95"
            >
              Upgrade for unlimited
            </a>
            <p className="mt-3 text-xs text-zinc-600">$97/month · Cancel any time</p>
          </>
        )}
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 lg:py-10">
      <header className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight">Create a post</h1>
          <p className="mt-1 text-sm text-muted-foreground">Talk it out. We&rsquo;ll write it in your voice.</p>
        </div>
        {ideasLeft !== null && ideasLeft <= 5 && (
          <span className="shrink-0 rounded-full border border-border/60 px-3 py-1 text-xs font-medium text-muted-foreground">
            {ideasLeft} idea{ideasLeft === 1 ? "" : "s"} left
          </span>
        )}
      </header>

      {/* stepper */}
      {stage !== "done" && (
        <div className="mb-5 flex items-center gap-2">
          {STEPS.map((s, i) => (
            <React.Fragment key={s.key}>
              <span className={`text-xs font-medium ${i <= activeStepIndex ? "text-foreground" : "text-muted-foreground/50"}`}>
                {s.label}
              </span>
              {i < STEPS.length - 1 && (
                <span className={`h-px w-6 ${i < activeStepIndex ? "bg-foreground/40" : "bg-border"}`} />
              )}
            </React.Fragment>
          ))}
        </div>
      )}

      {!hasVoiceProfile && stage === "compose" && (
        <div className="mb-4 rounded-xl border border-border bg-card/50 px-4 py-3 text-sm text-muted-foreground">
          You haven&rsquo;t set up your voice profile yet, so posts will sound generic.{" "}
          <a href="/dashboard/voice" className="font-medium text-foreground underline underline-offset-4">
            Set up your voice
          </a>{" "}
          for posts that sound like you.
        </div>
      )}

      {error && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-border bg-card/50 px-4 py-3 text-sm">
          <span className="flex-1">{error}</span>
          <button onClick={() => setError(null)} className="text-muted-foreground hover:text-foreground" aria-label="Dismiss">
            <X className="size-4" />
          </button>
        </div>
      )}

      {stage === "compose" && (
        <IdeaGenerator
          onSelectIdea={(title, angle) => {
            setIdea(title)
            setAngle(angle)
          }}
        />
      )}

      {stage === "compose" && (
        <Composer
          idea={idea}
          setIdea={setIdea}
          angle={angle}
          setAngle={setAngle}
          customAngle={customAngle}
          setCustomAngle={setCustomAngle}
          mode={mode}
          setMode={setMode}
          onGenerate={onGenerate}
          generating={busy}
        />
      )}

      {stage === "followup" && (
        <Followup
          questions={followupQuestions}
          answers={followupAnswers}
          setAnswer={(i, v) => setFollowupAnswers((prev) => {
            const next = [...prev]
            next[i] = v
            return next
          })}
          onContinue={() => {
            capture({ event: "post_followup_completed", angle })
            runVariations(followupAnswers)
          }}
          onSkip={() => {
            capture({ event: "post_followup_skipped", angle })
            runVariations([])
          }}
          onBack={() => setStage("compose")}
          generating={busy}
        />
      )}

      {stage === "variations" && (
        <Variations
          variations={variations}
          onSelect={onPickVariation}
          onRegenerate={(notes) => {
            capture({ event: "post_variations_regenerated", angle })
            runVariations(followupAnswers, notes, variations)
          }}
          onBack={() => setStage("compose")}
          onDislike={(i, reason) => {
            capture({ event: "post_variation_disliked", angle, reason: reason ?? "no_reason" })
            recordDislike({ variationText: variations[i] ?? "", angle, idea, reason })
          }}
          regenerating={busy}
        />
      )}

      {stage === "editor" && (
        <Editor
          content={content}
          setContent={setContent}
          variations={variations}
          activeVariation={activeVariation}
          onSelectVariation={(i) => {
            setActiveVariation(i)
            setContent(variations[i] ?? "")
          }}
          author={author}
          media={media}
          onAddImage={onAddImage}
          onRemoveMedia={onRemoveMedia}
          uploadingMedia={uploadingMedia}
          mentions={mentions}
          detectedNames={detectedNames}
          onSearchMention={onSearchMention}
          onAddMention={onAddMention}
          onRemoveMention={onRemoveMention}
          linkedinConnected={linkedinConnected}
          autosave={autosave}
          refining={refining}
          onRefine={onRefine}
          onSaveDraft={onSaveDraft}
          onSchedule={onSchedule}
          onPublish={onPublish}
          publishing={publishing}
          scheduling={scheduling}
          recognitionScore={recognitionScore}
        />
      )}

      {stage === "done" && (
        <div className="rounded-2xl border border-signal/30 bg-signal-muted p-8 text-center">
          <div className="mx-auto grid size-12 place-items-center rounded-full bg-signal/15 text-signal">
            <Check className="size-6" />
          </div>
          <h2 className="mt-4 font-display text-xl font-semibold tracking-tight">
            {doneKind === "published" ? "Published. It's live on LinkedIn." : "Scheduled. It'll go out on time."}
          </h2>
          <p className="mt-1.5 text-sm text-muted-foreground">
            {doneKind === "published" ? "Nice work showing up." : "One less thing to think about."}
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <button onClick={reset} className="rounded-full bg-foreground px-5 py-2.5 text-sm font-semibold text-background">
              Write another
            </button>
            <button onClick={() => router.push("/dashboard")} className="rounded-full border border-border px-5 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
              Back to dashboard
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
