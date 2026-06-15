# Drafted OS — CLAUDE.md

> Read this before touching anything. This is the source of truth for every build decision, architecture pattern, quality bar, and convention in this codebase. When in doubt about any decision — code, copy, design, or feature — come back here first.

---

## 01 · What We're Building

**Drafted OS** (product name; the repo/code namespace stays "Drafted"/`drafted`) is an AI content engine for B2B founders. It writes LinkedIn posts in the founder's exact voice — so they show up consistently, build an audience, and generate inbound leads without spending hours writing.

**Core loop:** Take a founder's raw ideas → build a persistent AI voice profile → generate polished, voice-accurate LinkedIn posts → schedule them → measure what lands → feed data back → improve compoundingly.

**The one-liner:** Drafted OS is the AI content engine that writes your LinkedIn posts in your exact voice — so you show up consistently, build your audience, and generate inbound leads without spending hours writing.

**30-day goal:** Working product, 10 paying customers, $2,000–$5,000 MRR.

**Founder:** Shrishail Patil

---

## 02 · Tech Stack

| Layer | Choice | Notes |
|-------|--------|-------|
| Framework | **Next.js 16** (App Router) | Latest stable. Turbopack default. React 19.2. |
| Language | **TypeScript 5.1+** strict | No `any`. No `@ts-ignore`. Ever. |
| Runtime | **Node.js 20.9+** | Next.js 16 minimum requirement |
| Database | **Supabase** (PostgreSQL) | Auth + DB in one. Free tier covers MVP. |
| DB client | `@supabase/ssr` direct | No ORM. Auto-generated types = type safety without Drizzle overhead. |
| Auth | **Supabase Auth** | Sessions managed via middleware. |
| Styling | **Tailwind CSS v4** | Zero-config content detection. 10x faster builds. |
| UI primitives | **shadcn/ui + 21st.dev** | Luxury aesthetic. You own the code — it lives in `components/ui/`. |
| Animations | **Framer Motion** | Linear/Vercel-level polish. Client components only. |
| Animation utils | **tw-animate-css** | Replaces deprecated `tailwindcss-animate`. |
| AI — MVP | **Groq** (Llama 4 Scout) | Free tier. 300–500 tok/s. 512K context. OpenAI-SDK compatible. |
| AI — Production | **Claude API** (Anthropic) | Best voice fidelity. Upgrade via one file change. |
| AI SDK | **Vercel AI SDK** (`ai`) | Unified streaming for Groq + Claude. Same interface, swap providers. |
| Payments | **Polar** | Merchant of Record (handles global tax). Checkout + customer portal via `@polar-sh/sdk`; webhook via API route. |
| Email | **Resend** | 3,000 emails/month free tier. |
| Analytics | **PostHog** | 1M events/month free. Installed from day one. |
| Images | **fal.ai** | Defer to Week 2+. Free credits cover MVP. |
| Scheduling | **Supabase cron + LinkedIn API** | Week 3 feature. |
| Deployment | **Vercel** | Zero-config Next.js. Hobby tier for MVP. |

---

## 03 · Architecture

### Folder Structure

```
drafted/
├── app/
│   ├── (auth)/                 # Public routes: login, signup, onboarding quiz
│   ├── (dashboard)/            # Protected routes: editor, calendar, analytics, settings
│   ├── api/                    # API Routes ONLY for: Polar webhooks, LinkedIn OAuth
│   ├── layout.tsx              # Root layout with providers
│   └── globals.css             # Tailwind v4 + CSS variables
├── components/
│   ├── ui/                     # shadcn/ui + 21st.dev primitives — NEVER modify directly
│   └── drafted/                # All Drafted-specific components, built on top of ui/
├── lib/
│   ├── ai/
│   │   └── client.ts           # THE ONLY FILE to change when upgrading Groq → Claude API
│   ├── supabase/
│   │   ├── server.ts           # For: Server Components, Server Actions, Route Handlers
│   │   ├── client.ts           # For: Client Components only
│   │   └── middleware.ts       # Session refresh logic
│   └── validators/             # Zod schemas — shared across Server Actions + forms
├── actions/                    # All Server Actions, organized by domain
│   ├── auth.ts
│   ├── voice.ts
│   └── posts.ts
├── hooks/                      # Client-side React hooks
├── types/
│   └── supabase.ts             # Auto-generated — NEVER edit manually
└── middleware.ts               # Next.js middleware — Supabase session refresh on every request
```

### Data Flow

```
User interaction
  → Server Action (actions/*.ts)        ← default for all mutations
  → lib/supabase/server.ts
  → Supabase PostgreSQL

AI generation
  → Server Action
  → lib/ai/client.ts                    ← Groq now, Claude API later
  → Vercel AI SDK stream
  → Client via useChat / useCompletion
```

### Server Actions vs API Routes

| Use Server Actions for | Use API Routes (`app/api/`) for |
|------------------------|---------------------------------|
| All form submissions | Polar webhooks |
| All database mutations | LinkedIn OAuth callback |
| AI post generation | LinkedIn API publishing |
| User settings updates | Any inbound external webhook |
| Voice profile saves | |

---

## 04 · Development Commands

```bash
# First-time setup
npm install
npx supabase start                                                    # Start local Supabase instance

# Daily development
npm run dev                                                           # Next.js 16 + Turbopack

# Database — run this after EVERY schema change
npx supabase gen types typescript --local > types/supabase.ts

# Push / reset local schema
npx supabase db push                                                  # Apply migrations
npx supabase db reset                                                 # Wipe and reset local DB

# Quality gates — must all pass before shipping anything
npm run typecheck                                                      # tsc --noEmit
npm run lint                                                           # ESLint
npm run build                                                          # Production build
```

---

## 05 · Code Conventions

### TypeScript
- Strict mode always. Zero `any`. Zero `@ts-ignore`. Zero `as unknown as X`.
- All Supabase query return types come from `types/supabase.ts` (auto-generated).
- Never write database types by hand.

### Next.js 16 Async APIs — always await these
```typescript
// In Next.js 16, ALL of these are Promises — never access without await
const cookieStore = await cookies()
const { id } = await params
const headersList = await headers()
const { isEnabled } = await draftMode()
const searchParams = await searchParams  // in page components
```

### Naming
- **Files:** `kebab-case.ts` / `kebab-case.tsx`
- **Components:** `PascalCase.tsx`
- **Server Actions:** verb-first — `generatePost`, `saveVoiceProfile`, `deletePost`
- **Supabase tables:** `snake_case` (Postgres convention)
- **Env vars:** `SCREAMING_SNAKE_CASE`
- **No barrel files** (`index.ts`) — use explicit imports. Keeps Turbopack fast.

### Components
- **Server Components by default.** Add `"use client"` only when you need: event handlers, browser APIs, Framer Motion, or React hooks requiring browser state.
- **Never modify `components/ui/`** — these are raw shadcn/21st.dev primitives. Wrap and extend inside `components/drafted/`.
- **Framer Motion only in client components** — wrap animated sections, keep motion APIs separate from core UI logic.
- **One primary action per screen** — if a user has to guess what to do next, the screen failed.

### AI Layer
```typescript
// ✅ Always — go through the abstraction
import { generatePost, buildVoiceProfile } from '@/lib/ai/client'

// ❌ Never — don't import Groq or Anthropic SDK anywhere except lib/ai/client.ts
import Groq from 'groq-sdk'
import Anthropic from '@anthropic-ai/sdk'
```

### Styling
- Tailwind utility classes only. No inline styles. No CSS modules.
- Theme via CSS variables (shadcn's system) — never hardcode hex values.
- Use `tw-animate-css` for animations — `tailwindcss-animate` is deprecated in Tailwind v4.
- Monochromatic palette: zinc-950 background, zinc-50 surfaces, zinc-500 body text.

### Supabase
- Always call `await cookies()` before any Supabase server client call — required for authenticated requests to work correctly with Next.js caching.
- Use `lib/supabase/server.ts` in Server Components and Server Actions.
- Use `lib/supabase/client.ts` in Client Components only.
- Middleware (`middleware.ts`) handles session refresh — never do this manually.

---

## 06 · Product Quality Bars

These are not aspirational targets. They are the minimum bar to ship.

| Standard | Bar | If missed |
|----------|-----|-----------|
| Time to first generated post | ≤ 8 minutes from signup | Cut onboarding steps, not quality |
| Voice approval rate (new profile) | > 60% without major edits | Fix voice system, not the UI |
| Voice approval rate (30-day profile) | > 70% | Improve prompt, not copy |
| Trial → paid conversion | > 25% | Pricing or value problem — investigate |
| TypeScript errors | Zero | Block ship |
| Production build | Must pass locally | Block ship |
| Generated post quality | Passes "would they actually say this?" test | Fix the prompt |

---

## 07 · Brand Identity

### Logo & Wordmark

The Drafted wordmark uses **Satoshi Medium** weight. This applies everywhere the name "Drafted" appears in code as a text fallback, in emails, and in any component where the logo font is referenced.

**Logo files live in `brand_assets/` at the project root:**

| File | Use |
|------|-----|
| `Drafted icon + text (dark).png` | Default — dark backgrounds (app, emails, dark UI) |
| `Drafted icon + text (light).png` | Light backgrounds |
| `Drafted Logo Icon. (Light).png` | Icon-only — light backgrounds (favicons, small UI) |
| `Drafted Logo Icon (Dark).png` | Icon-only — dark backgrounds |

**Rules:**
- Always prefer the PNG logo files over text fallbacks.
- Dark version on dark backgrounds (the app uses `oklch(0.07 0.005 240)` backgrounds — use dark logo).
- Light version on white/light backgrounds.
- When the logo must be rendered as text (e.g. emails where image delivery is uncertain), use: `font-family: 'Satoshi', sans-serif; font-weight: 500;`
- Never recreate the wordmark in custom SVG or custom CSS — use the provided files.

---

## 07b · Brand Voice Rules

Every string that a user reads — UI labels, error messages, emails, onboarding copy, empty states — must follow these rules.

**The voice in four words:** Direct · Confident · Human · Sharp

**Say this:**
- "Your post is drafted. Go publish it."
- "This costs $X/month. No surprises."
- "Your voice. Not ours. Not a template."
- "We listened. Here's what we built."
- "LinkedIn is where buyers decide. You should be there."

**Never say any of these — they are banned from every Drafted surface:**
`game-changer` · `powerful` · `seamless` · `leverage` · `synergy` · `exciting to share` · `thrilled to announce` · `revolutionary` · `best-in-class` · `cutting-edge` · `robust` · `holistic` · `empower` · `supercharge` · `next-level` · `unlock` · `journey` · `ecosystem` · `paradigm` · `disruptive`

**The brand test — run before writing any copy:**
1. Does this sound like a founder talking to another founder?
2. Is every word earning its place, or is there filler?
3. Would a smart 22-year-old who builds things be proud of this?
4. Does this reinforce that we are the industry standard?
5. Is there a single banned word in here?

---

## 08 · Environment Variables

```bash
# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

# AI — MVP (Groq, free tier)
GROQ_API_KEY=

# AI — Production (swap when ready — only lib/ai/client.ts changes)
ANTHROPIC_API_KEY=

# Payments — Polar (Merchant of Record). Product IDs are hardcoded in lib/payments/client.ts.
POLAR_SERVER=production
POLAR_ACCESS_TOKEN=
POLAR_WEBHOOK_SECRET=
NEXT_PUBLIC_PAYMENTS_LIVE=

# Email
RESEND_API_KEY=

# Analytics
NEXT_PUBLIC_POSTHOG_KEY=
NEXT_PUBLIC_POSTHOG_HOST=https://app.posthog.com

# LinkedIn API (Week 3+)
LINKEDIN_CLIENT_ID=
LINKEDIN_CLIENT_SECRET=
```

---

## 09 · The Non-Negotiables

These apply to every line of code, every component, every output — no exceptions.

1. **Never produce generic AI output** — every generated post must pass the "would they actually say this?" test before it reaches the user.
2. **Never write `any`** — TypeScript strict mode is non-negotiable.
3. **Never modify `components/ui/`** — extend only, inside `components/drafted/`.
4. **Never call AI providers directly** — always through `lib/ai/client.ts`.
5. **Never add onboarding steps** that don't directly contribute to voice quality — the 8-minute target is a hard constraint.
6. **Never ship a broken build** — `npm run build` and `npm run typecheck` must pass.
7. **Never use banned words** in any copy — not in UI, not in emails, not in comments.

---

## 10 · AI Provider Upgrade Path

When graduating from Groq → Claude API:

1. Edit **`lib/ai/client.ts` only** — swap provider, keep the same exported interface.
2. Set `ANTHROPIC_API_KEY` in environment (Vercel + local `.env.local`).
3. Done. Zero changes needed in actions, components, pages, or UI.

This is the only file that changes.

---

## 11 · 30-Day Build Phases (Reference)

| Week | Focus | Milestone |
|------|-------|-----------|
| 1 (Days 1–7) | Scaffold + auth + voice quiz + post generation + editor + Stripe + calendar | Working prototype. First real users generating posts. |
| 2 (Days 8–14) | User feedback + carousel generator + image gen + public launch | $400 MRR. Carousel + image generation live. |
| 3 (Days 15–21) | Post scheduler + voice memo input + LinkedIn analytics + affiliate program | Full MVP. 5 paying customers. |
| 4 (Days 22–30) | Team workspace + cold DM campaign + SEO articles + revenue push | 10–15 customers. $2,000–$5,000 MRR. |
