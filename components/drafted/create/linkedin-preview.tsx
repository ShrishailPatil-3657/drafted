"use client"

import * as React from "react"

/** Roughly where LinkedIn folds a post in the feed: ~3 lines or ~210 chars. */
function fold(text: string) {
  const byNewline = text.split("\n").slice(0, 3).join("\n")
  const base = byNewline.length < text.length ? byNewline : text
  if (base.length <= 210) return { head: base, truncated: base.length < text.length }
  return { head: base.slice(0, 210).trimEnd(), truncated: true }
}

// LinkedIn palette
const INK = "#000000E6" // primary text  (rgba 0,0,0,.9)
const DIM = "#00000099" // secondary     (rgba 0,0,0,.6)
const BLUE = "#0A66C2"

function Globe() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill={DIM} aria-hidden>
      <path d="M12 2a10 10 0 100 20 10 10 0 000-20zm6.93 6h-2.95a15.7 15.7 0 00-1.38-3.56A8.03 8.03 0 0118.93 8zM12 4c.83 1.2 1.48 2.53 1.91 4h-3.82c.43-1.47 1.08-2.8 1.91-4zM4.26 14a7.96 7.96 0 010-4h3.38a16.6 16.6 0 000 4H4.26zm.81 2h2.95c.32 1.25.78 2.45 1.38 3.56A7.99 7.99 0 015.07 16zm2.95-8H5.07a7.99 7.99 0 014.33-3.56A15.7 15.7 0 008.02 8zM12 20c-.83-1.2-1.48-2.53-1.91-4h3.82A13.7 13.7 0 0112 20zm2.34-6H9.66a14.7 14.7 0 010-4h4.68a14.7 14.7 0 010 4zm.25 5.56c.6-1.11 1.06-2.31 1.38-3.56h2.95a7.99 7.99 0 01-4.33 3.56zM16.36 14a16.6 16.6 0 000-4h3.38a7.96 7.96 0 010 4h-3.38z" />
    </svg>
  )
}

function ReactionCluster() {
  const reacts = [
    { bg: "#378FE9", path: "M6.94 9.5H4.5a1 1 0 00-1 1V18a1 1 0 001 1h2.44V9.5zm12.3.62a1.5 1.5 0 00-1.18-.62h-3.62l.5-2.6a1.6 1.6 0 00-3-.98L8.44 9.1V19h8.06a1.5 1.5 0 001.47-1.16l1.2-5.2a1.5 1.5 0 00-.93-1.52z" }, // like (thumb)
    { bg: "#DF704D", path: "M12 20s-6.5-4.35-9-8.4C1.3 8.8 2.6 5.5 5.6 5.5c1.7 0 3.1 1 3.9 2.3C10.3 6.5 11.7 5.5 13.4 5.5c3 0 4.3 3.3 2.6 6.1C18.5 15.65 12 20 12 20z" }, // love (heart)
    { bg: "#6DAE4F", path: "M12 3l2.5 5 5.5.5-4 3.8 1.2 5.4L12 20l-5.2 2.7L8 12.3 4 8.5 9.5 8 12 3z" }, // celebrate (star)
  ]
  return (
    <span className="flex items-center">
      {reacts.map((r, i) => (
        <span
          key={i}
          className="grid size-[18px] place-items-center rounded-full ring-2 ring-white"
          style={{ background: r.bg, marginLeft: i === 0 ? 0 : -5, zIndex: 3 - i }}
        >
          <svg width="11" height="11" viewBox="0 0 24 24" fill="#fff" aria-hidden>
            <path d={r.path} />
          </svg>
        </span>
      ))}
    </span>
  )
}

function Action({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <button className="flex flex-1 items-center justify-center gap-1.5 rounded-md py-2.5 transition-colors hover:bg-black/5" style={{ color: DIM }}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        {children}
      </svg>
      <span className="text-[0.82rem] font-semibold">{label}</span>
    </button>
  )
}

export function LinkedInPreview({
  content,
  name,
  headline,
  avatarUrl,
  mediaUrl,
  mediaType,
}: {
  content: string
  name: string
  headline: string
  avatarUrl?: string | null
  mediaUrl?: string | null
  mediaType?: "image" | "video" | null
}) {
  const text = content.trim() || "Your post will appear here as you write."
  const { head, truncated } = fold(text)
  const initials = React.useMemo(
    () => name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase() || "Y",
    [name]
  )

  return (
    <div>
      <p className="mb-2 text-[0.6rem] font-medium uppercase tracking-[0.1em] text-muted-foreground/60">
        Live LinkedIn preview
      </p>
      <div className="overflow-hidden rounded-lg border border-black/10 bg-white shadow-[0_2px_8px_rgba(0,0,0,0.12)]" style={{ fontFamily: "-apple-system, system-ui, 'Segoe UI', Roboto, sans-serif" }}>
        {/* header */}
        <div className="flex items-start gap-2 px-4 pt-3">
          {avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={avatarUrl} alt="" className="size-12 rounded-full object-cover" />
          ) : (
            <div className="grid size-12 place-items-center rounded-full bg-gradient-to-br from-[#283e4a] to-[#0a66c2] text-sm font-semibold text-white">
              {initials}
            </div>
          )}
          <div className="min-w-0 flex-1 leading-tight">
            <div className="flex items-center gap-1 text-[0.88rem] font-semibold" style={{ color: INK }}>
              <span className="truncate">{name}</span>
              <span className="font-normal" style={{ color: DIM }}>· 1st</span>
            </div>
            <div className="truncate text-[0.74rem]" style={{ color: DIM }}>{headline}</div>
            <div className="mt-0.5 flex items-center gap-1 text-[0.72rem]" style={{ color: DIM }}>
              now · <Globe />
            </div>
          </div>
          <button className="shrink-0 text-[0.82rem] font-semibold" style={{ color: BLUE }}>+ Follow</button>
        </div>

        {/* body */}
        <div className="whitespace-pre-line px-4 pb-1 pt-2 text-[0.86rem] leading-[1.45]" style={{ color: INK }}>
          {head}
          {truncated && <span style={{ color: DIM }}> …more</span>}
        </div>

        {/* media */}
        {mediaUrl && mediaType === "image" && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={mediaUrl} alt="" className="mt-1 max-h-[340px] w-full border-y border-black/5 object-cover" />
        )}
        {mediaUrl && mediaType === "video" && (
          <video src={mediaUrl} controls className="mt-1 max-h-[340px] w-full border-y border-black/5 bg-black object-contain" />
        )}

        {/* social proof */}
        <div className="flex items-center justify-between px-4 py-2 text-[0.72rem]" style={{ color: DIM }}>
          <span className="flex items-center gap-1">
            <ReactionCluster />
            <span className="ml-1">{name.split(" ")[0]} and 142 others</span>
          </span>
          <span>28 comments · 9 reposts</span>
        </div>

        {/* action bar */}
        <div className="mx-3 flex border-t border-black/10 pt-1 pb-1">
          <Action label="Like">
            <path d="M7 10v11" /><path d="M18 21H7V10l5-7a2 2 0 012.6 2.6L13 9h5a2 2 0 012 2.3l-1.4 7A2 2 0 0118 21z" />
          </Action>
          <Action label="Comment">
            <path d="M21 11.5a8.4 8.4 0 01-9 8.4 9 9 0 01-3.8-.8L3 21l1.9-5.2A8.4 8.4 0 0112 3a8.4 8.4 0 019 8.5z" />
          </Action>
          <Action label="Repost">
            <path d="M17 2l4 4-4 4" /><path d="M3 11V9a4 4 0 014-4h14" /><path d="M7 22l-4-4 4-4" /><path d="M21 13v2a4 4 0 01-4 4H3" />
          </Action>
          <Action label="Send">
            <path d="M22 2L11 13" /><path d="M22 2l-7 20-4-9-9-4 20-7z" />
          </Action>
        </div>
      </div>
    </div>
  )
}
