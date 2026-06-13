"use client"

import { useCallback, useEffect, useState } from "react"
import {
  detectPostMentions,
  generateFollowup,
  getRecognitionScore,
  refinePost,
  saveDraft,
  searchMentions,
  type PostMention,
} from "@/actions/posts"
import type { TagCandidate } from "@/components/drafted/create/tag-panel"
import { uploadPostImage } from "@/lib/create/upload"
import { HOOK_ONLY_SUFFIX } from "@/lib/create/refine-presets"

export type PostEditorMedia = { url: string; type: "image" | "video" } | null

type FollowupState = {
  questions: string[]
  answers: string[]
  setAnswer: (i: number, v: string) => void
  loading: boolean
  load: () => void
  apply: () => void
  reset: () => void
}

export type UsePostEditor = ReturnType<typeof usePostEditor>

/**
 * The shared brain for every post editor surface (create flow, My Posts panel,
 * review queue). Owns content, refine (incl. follow-up Q&A and hook styles),
 * media upload, @mention tagging, voice score, and persistence.
 *
 * When `persist` is true (panel/review) refinements and media/mention changes are
 * written to the post row via `saveDraft`. The create flow autosaves separately,
 * so it passes `persist: false` and persists through its own pipeline.
 */
export function usePostEditor(opts: {
  postId?: string
  initialContent: string
  initialMedia?: PostEditorMedia
  initialMentions?: PostMention[] | null
  initialScore?: number | null
  angle?: string | null
  sourceIdea?: string | null
  persist: boolean
  /** Called on every content change (edit or refine) — fires per keystroke. */
  onContentChange?: (content: string) => void
  /** Called only after a refine result is applied (and persisted when persist). */
  onRefined?: (content: string) => void
  /** Called after media changes so the host can mirror it (e.g. for publish). */
  onMediaChange?: (media: PostEditorMedia) => void
  /** Called after mentions change. */
  onMentionsChange?: (mentions: PostMention[]) => void
  /** Analytics: fired on a successful image upload, with the file's mime type. */
  onImageUploaded?: (fileType: string) => void
  /** Analytics: fired when an attached image is removed. */
  onImageRemoved?: () => void
  /** Analytics: fired when a mention is added, with its entity type. */
  onMentionAdded?: (entityType: "person" | "organization") => void
}) {
  const {
    postId,
    initialContent,
    initialMedia = null,
    initialMentions,
    initialScore = null,
    angle,
    sourceIdea,
    persist,
    onContentChange,
    onRefined,
    onMediaChange,
    onMentionsChange,
    onImageUploaded,
    onImageRemoved,
    onMentionAdded,
  } = opts

  const [content, setContentState] = useState(initialContent)
  const [media, setMedia] = useState<PostEditorMedia>(initialMedia)
  const [uploadingMedia, setUploadingMedia] = useState(false)
  const [mentions, setMentions] = useState<PostMention[]>(initialMentions ?? [])
  const [detectedNames, setDetectedNames] = useState<string[]>([])
  const [refining, setRefining] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [recognitionScore, setRecognitionScore] = useState<number | null>(initialScore)

  // follow-up Q&A
  const [questions, setQuestions] = useState<string[]>([])
  const [answers, setAnswers] = useState<string[]>([])
  const [followupLoading, setFollowupLoading] = useState(false)

  // Surfaces that reuse one instance across posts (none today — every surface
  // keys/remounts) would re-seed here. Kept minimal: no re-sync effect, so a
  // late-arriving postId (create flow) never clobbers in-progress content.

  const reset = useCallback(() => {
    setContentState("")
    setMedia(null)
    setMentions([])
    setDetectedNames([])
    setRecognitionScore(null)
    setQuestions([])
    setAnswers([])
    setError(null)
  }, [])

  const setContent = useCallback(
    (v: string) => {
      setContentState(v)
      onContentChange?.(v)
    },
    [onContentChange],
  )

  // ─── recognition score (debounced) ───
  useEffect(() => {
    const trimmed = content.trim()
    if (!trimmed || !postId) return
    const edited = content !== initialContent
    if (!edited && initialScore != null) return
    const t = setTimeout(
      async () => {
        const res = await getRecognitionScore({ postId, content })
        if (res.success) setRecognitionScore(res.data.score)
      },
      edited ? 1500 : 0,
    )
    return () => clearTimeout(t)
  }, [content, postId, initialContent, initialScore])

  // ─── refine ───
  const refine = useCallback(
    async (instruction: string) => {
      if (!content.trim()) return
      setRefining(true)
      setError(null)
      try {
        const res = await refinePost({ content, instruction })
        if (!res.success) {
          setError(res.error)
          return
        }
        const next = res.data.content
        if (persist && postId) await saveDraft({ id: postId, content: next })
        setContent(next)
        onRefined?.(next)
      } finally {
        setRefining(false)
      }
    },
    [content, persist, postId, setContent, onRefined],
  )

  const applyHookStyle = useCallback(
    (instruction: string) => refine(`${instruction}${HOOK_ONLY_SUFFIX}`),
    [refine],
  )

  // ─── follow-up Q&A ───
  const loadFollowup = useCallback(async () => {
    if (questions.length) return
    setFollowupLoading(true)
    setError(null)
    try {
      const res = await generateFollowup({
        idea: sourceIdea ?? content,
        angle: angle ?? "raw",
      })
      if (res.success) {
        const qs = res.data.questions.length ? res.data.questions : [res.data.question]
        setQuestions(qs)
        setAnswers(qs.map(() => ""))
      } else setError(res.error)
    } finally {
      setFollowupLoading(false)
    }
  }, [questions.length, sourceIdea, content, angle])

  const setAnswer = useCallback((i: number, v: string) => {
    setAnswers((prev) => {
      const next = [...prev]
      next[i] = v
      return next
    })
  }, [])

  const applyFollowup = useCallback(async () => {
    const qaPairs = questions
      .map((q, i) => (answers[i]?.trim() ? `Q: ${q} A: ${answers[i]!.trim()}` : null))
      .filter(Boolean)
    if (!qaPairs.length) return
    await refine(`Work these details in and sharpen the post around them. ${qaPairs.join(" ")}`)
    setQuestions([])
    setAnswers([])
  }, [questions, answers, refine])

  const resetFollowup = useCallback(() => {
    setQuestions([])
    setAnswers([])
  }, [])

  const followup: FollowupState = {
    questions,
    answers,
    setAnswer,
    loading: followupLoading,
    load: loadFollowup,
    apply: applyFollowup,
    reset: resetFollowup,
  }

  // ─── media ───
  const onAddImage = useCallback(
    async (file: File) => {
      setUploadingMedia(true)
      setError(null)
      const res = await uploadPostImage(file)
      setUploadingMedia(false)
      if ("url" in res) {
        const m: PostEditorMedia = { url: res.url, type: "image" }
        setMedia(m)
        onMediaChange?.(m)
        onImageUploaded?.(file.type)
        if (persist && postId) await saveDraft({ id: postId, mediaUrl: m.url, mediaType: m.type })
      } else {
        setError(res.error)
      }
    },
    [persist, postId, onMediaChange, onImageUploaded],
  )

  const onRemoveMedia = useCallback(() => {
    setMedia(null)
    onMediaChange?.(null)
    onImageRemoved?.()
    if (persist && postId) void saveDraft({ id: postId, mediaUrl: null, mediaType: null })
  }, [persist, postId, onMediaChange, onImageRemoved])

  // ─── mentions ───
  const detectNames = useCallback(async (text: string) => {
    const r = await detectPostMentions({ content: text })
    if (r.success) setDetectedNames(r.data.names)
  }, [])

  const onSearchMention = useCallback(async (query: string) => {
    const res = await searchMentions({ query })
    return res.success ? { candidates: res.data.candidates } : { error: res.error }
  }, [])

  const onAddMention = useCallback(
    (c: TagCandidate) => {
      if (mentions.some((m) => m.urn === c.urn)) return
      // The tagged name must appear in the text for LinkedIn to anchor the tag.
      const nextContent = content.includes(c.name) ? content : `${content}\n\n${c.name}`
      const next = [...mentions, { name: c.name, urn: c.urn }]
      setMentions(next)
      onMentionsChange?.(next)
      onMentionAdded?.(c.urn.includes(":organization:") ? "organization" : "person")
      if (nextContent !== content) setContent(nextContent)
      if (persist && postId) void saveDraft({ id: postId, content: nextContent, mentions: next })
    },
    [mentions, content, persist, postId, setContent, onMentionsChange, onMentionAdded],
  )

  const onRemoveMention = useCallback(
    (urn: string) => {
      const next = mentions.filter((m) => m.urn !== urn)
      setMentions(next)
      onMentionsChange?.(next)
      if (persist && postId) void saveDraft({ id: postId, mentions: next })
    },
    [mentions, persist, postId, onMentionsChange],
  )

  return {
    content,
    setContent,
    reset,
    error,
    setError,
    recognitionScore,
    // refine
    refining,
    refine,
    applyHookStyle,
    followup,
    // media
    media,
    setMedia,
    uploadingMedia,
    onAddImage,
    onRemoveMedia,
    // mentions
    mentions,
    setMentions,
    detectedNames,
    detectNames,
    onSearchMention,
    onAddMention,
    onRemoveMention,
  }
}
