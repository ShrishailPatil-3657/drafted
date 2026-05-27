<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Drafted — Agent Instructions

> **Read CLAUDE.md first.** It is the authoritative source for every decision in this codebase.

## Key Next.js 16 changes

- `middleware.ts` is now `proxy.ts` — export a named `proxy` function, not `middleware`
- All of `cookies()`, `params`, `headers()`, `draftMode()`, `searchParams` are **async** — always `await` them
- Turbopack is the default bundler — no barrel files (`index.ts`), they break Turbopack's tree shaking

## Drafted-specific rules

- **AI calls:** Only ever import from `@/lib/ai/client` — never from `groq-sdk` or `@anthropic-ai/sdk` directly
- **DB calls:** Server Components / Server Actions use `@/lib/supabase/server`, Client Components use `@/lib/supabase/client`
- **Mutations:** Use Server Actions (`actions/*.ts`), not API Routes — except Stripe webhooks and LinkedIn OAuth
- **Components:** Never modify `components/ui/` — extend inside `components/drafted/`
- **Styling:** Tailwind utilities only, CSS variables for theme, `tw-animate-css` for animations

## Banned words (never appear in any user-facing string)
`game-changer` · `powerful` · `seamless` · `leverage` · `synergy` · `exciting to share` · `thrilled to announce` · `revolutionary` · `best-in-class` · `cutting-edge` · `robust` · `holistic` · `empower` · `supercharge` · `next-level` · `unlock` · `journey` · `ecosystem` · `paradigm` · `disruptive`
