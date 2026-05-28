# Drafted — Build Tracker

Legend: `[x]` done · `[~]` in progress · `[ ]` not started

---

## Week 1 — Scaffold · Auth · Voice · Generation · Editor · Stripe · Calendar

### Foundation
- [x] Project scaffold — Next.js 16, TypeScript strict, Tailwind v4, Supabase
- [x] Supabase auth + middleware (`lib/supabase/`, `proxy.ts`)
- [x] Auth callback route (`app/api/auth/callback/route.ts`)
- [x] AI client abstraction (`lib/ai/client.ts`) — Groq now, Claude API later, one file swap
- [x] Add `GROQ_API_KEY` to `.env.local` (get free key at console.groq.com)
- [x] Server actions scaffold — auth, posts, voice (`actions/`)

### Auth
- [x] Login / sign-up page — magic link flow (`components/drafted/login-page.tsx`)
- [ ] Post-login redirect to onboarding (first-time) or dashboard (returning)

### Onboarding & Voice Profile
- [x] Onboarding wizard shell — 11-step layout, Framer Motion transitions, progress bar
- [x] Step 0 — Business context
- [x] Step 1 — World / industry
- [x] Step 2 — Audience
- [x] Step 3 — Territory (topics)
- [x] Step 4 — Personality
- [x] Step 5 — Voice text sample
- [x] Step 6 — Red lines (what not to say)
- [x] Step 7 — Goal
- [x] Step 8 — Paste past posts
- [x] Step 9 — Best post
- [x] Step 10 — Inspiration accounts
- [x] Right panel — AI streaming post preview (triggers on steps 5–9)
- [x] Voice preview API route (`app/api/voice/preview/route.ts`)
- [x] Save voice profile to Supabase on wizard completion
- [x] Voice profile DB schema — `voice_profiles` table with RLS policies

### Post Generation
- [ ] Post generation server action (`actions/posts.ts` — full implementation)
- [ ] Post editor page (`app/(dashboard)/editor/page.tsx`)
- [ ] Streaming post output — `useChat` / `useCompletion` wired to AI client
- [ ] Tone / format controls (short, long, list, story)
- [ ] Regenerate button
- [ ] Copy to clipboard

### Dashboard Shell
- [ ] Dashboard layout with sidebar nav (`app/(dashboard)/layout.tsx`)
- [ ] Home / feed page
- [ ] Settings page (voice profile edit)

### Stripe Payments
- [ ] Stripe product + price created in dashboard
- [ ] Checkout session server action
- [ ] Stripe webhook handler (`app/api/stripe/webhook/route.ts`)
- [ ] Subscription status stored in Supabase
- [ ] Paywall — block generation after trial limit

### Calendar / Scheduling (basic)
- [ ] Calendar view page (`app/(dashboard)/calendar/page.tsx`)
- [ ] Schedule post — pick date/time, save to DB
- [ ] Scheduled posts list

---

## Week 2 — Feedback · Carousel · Image Gen · Public Launch

- [ ] Post feedback loop — thumbs up/down, "what worked" note
- [ ] Voice profile auto-improvement from feedback
- [ ] Carousel post generator (multi-slide LinkedIn format)
- [ ] Image generation via fal.ai (cover images for posts)
- [ ] Public landing page (`app/page.tsx` — real marketing copy)
- [ ] Pricing page
- [ ] $400 MRR milestone

---

## Week 3 — Scheduler · Voice Memo · LinkedIn Analytics · Affiliate

- [ ] LinkedIn OAuth (`app/api/linkedin/callback/route.ts`)
- [ ] Direct publish to LinkedIn via API
- [ ] Post scheduler — Supabase cron + LinkedIn API
- [ ] Voice memo input — audio → transcript → post
- [ ] LinkedIn analytics pull — impressions, reactions, comments
- [ ] Analytics dashboard page
- [ ] Affiliate / referral program
- [ ] 5 paying customers milestone

---

## Week 4 — Team · DM · SEO · Revenue Push

- [ ] Team workspace — invite members, shared voice profiles
- [ ] Cold DM campaign tooling
- [ ] SEO articles (programmatic pages)
- [ ] Revenue push — outbound, partnerships
- [ ] 10–15 customers · $2,000–$5,000 MRR milestone

---

## Ongoing / Cross-cutting

- [ ] PostHog full instrumentation — pageviews, onboarding funnel, post generation events
- [ ] Error handling + toast notifications across all server actions
- [ ] Empty states for all dashboard pages
- [ ] Mobile-responsive audit
- [ ] `npm run typecheck` + `npm run build` passing at all times
