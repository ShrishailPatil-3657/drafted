"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { Check, Sparkles, X } from "lucide-react"
import { Composer } from "./composer"
import { IdeaGenerator } from "./idea-generator"
import { Followup } from "./followup"
import { Variations } from "./variations"
import { Editor } from "./editor"
import type { PostAngle } from "@/lib/create/angles"
import { useAnalytics } from "@/hooks/use-analytics"
import { usePostEditor } from "@/hooks/use-post-editor"
import {
  generateFollowup,
  generateVariations,
  publishPost,
  recordDislike,
  saveDraft,
  schedulePost,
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
  const [postId, setPostId] = React.useState<string | undefined>()

  // Shared editor brain (content, refine, media, tagging, recognition score).
  const editor = usePostEditor({
    postId,
    initialContent: "",
    angle,
    sourceIdea: idea,
    persist: true,
    onRefined: () => capture({ event: "post_refined", instruction: "improve_panel" }),
    onImageUploaded: (file_type) => capture({ event: "post_image_uploaded", file_type }),
    onImageRemoved: () => capture({ event: "post_image_removed" }),
    onMentionAdded: (entity_type) => capture({ event: "post_mention_added", entity_type }),
  })
  const content = editor.content
  const setContent = editor.setContent
  const media = editor.media

  const [busy, setBusy] = React.useState(false)
  const [publishing, setPublishing] = React.useState(false)
  const [scheduling, setScheduling] = React.useState(false)
  const [autosave, setAutosave] = React.useState<"idle" | "saving" | "saved">("idle")
  const [error, setError] = React.useState<string | null>(null)
  const [doneKind, setDoneKind] = React.useState<"published" | "scheduled">("published")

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
    editor.setMentions([])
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
    void editor.detectNames(picked)
  }

  // ─── editor content autosave (debounced) ───
  // Media/mention/refine persistence is owned by usePostEditor; this only mirrors
  // plain typing into the draft row.
  const firstEditorRender = React.useRef(true)
  React.useEffect(() => {
    if (stage !== "editor" || !postId) return
    if (firstEditorRender.current) {
      firstEditorRender.current = false
      return
    }
    setAutosave("saving")
    const t = setTimeout(async () => {
      const res = await saveDraft({ id: postId, content, angle, sourceIdea: idea })
      setAutosave(res.success ? "saved" : "idle")
    }, 1200)
    return () => clearTimeout(t)
  }, [content, stage, postId, angle, idea])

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
        has_mentions: editor.mentions.length > 0,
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
    setPostId(undefined)
    editor.reset()
    setAutosave("idle")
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
          editor={editor}
          variations={variations}
          activeVariation={activeVariation}
          onSelectVariation={(i) => {
            setActiveVariation(i)
            setContent(variations[i] ?? "")
          }}
          author={author}
          linkedinConnected={linkedinConnected}
          autosave={autosave}
          onSaveDraft={onSaveDraft}
          onSchedule={onSchedule}
          onPublish={onPublish}
          publishing={publishing}
          scheduling={scheduling}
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
