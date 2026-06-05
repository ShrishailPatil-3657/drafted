# Post Feedback Loop — Design Spec

**Date:** 2026-06-06
**Status:** Approved, ready for implementation

---

## Problem

The AI generates posts in the founder's voice, but today it learns nothing after each session. Every generation starts from the same voice profile built at onboarding. The founder's real preferences — what they approve unchanged, what they edit heavily, what they reject outright — are invisible to the system.

---

## Goal

Close the loop: turn every approval, edit, and rejection into a signal that makes the next generation better. Two compounding layers — immediate prompt injection and periodic voice profile enrichment — backed by both explicit ratings and implicit edit signals.

---

## Approach: Two-Layer Feedback System

### Layer 1 — Prompt injection (immediate)
Good posts get injected as examples into every AI generation call. Works from the first rating. No enrichment needed — just pass the examples.

### Layer 2 — Voice profile enrichment (compounding)
Every 5th rating triggers a background AI pass. It reads all quality signals (rated posts, rejections, dislikes) and rewrites a `feedback_learnings` block inside the voice profile. Future generations include those learnings. Compounds over weeks.

---

## Data Model

### `posts` table — two new columns

| Column | Type | Description |
|--------|------|-------------|
| `quality_signal` | `text` nullable, check `('good','bad')` | Explicit founder rating. Set by thumbs up/down or auto-set at publish. |
| `original_content` | `text` nullable | Set once at creation, never updated. Compared to final published content to detect implicit edit signal. |

### `voice_profiles` table — two new columns

| Column | Type | Description |
|--------|------|-------------|
| `feedback_learnings` | `jsonb` nullable | Written by Layer 2 enrichment. Never overwrites `generated_profile`. Structure: `{ insights: string[], avoid: string[], examples_of_what_works: string[] }` |
| `last_enriched_at` | `timestamptz` nullable | Tracks when the last enrichment ran. Used to gate re-enrichment. |

### `generation_feedback` table — unchanged
Already exists. Stores per-session rejection signals from the create flow (angle, variation text, reason). Used as input to Layer 2 enrichment.

---

## Signal Collection

### Explicit rating — thumbs up / thumbs down
Founder rates published posts via the dashboard "Recent posts" card (replacing the fake `RecentPerformance` component). One tap = `quality_signal = 'good'` or `'bad'` written to the post.

### Implicit signal — edit detection
`original_content` is stored at post creation (insert only, never updated on subsequent `saveDraft` calls). At publish time, the action computes string similarity between `original_content` and the final published `content`:
- ≥90% similar → auto-set `quality_signal = 'good'` (founder approved without meaningful changes)
- <70% similar → leave `quality_signal = null` (heavily edited; ambiguous — could be voice mismatch or just refinement)

Similarity check: character-level, `1 - levenshtein(a, b) / max(len(a), len(b))`. Pure JS, no dependency.

### Generation-time rejection
When a post is rejected from the Review Queue, `recordDislike` is called before deletion (currently missing — it only calls `deletePost`). Passes: `variationText`, `angle`, `idea`.

When a user regenerates in the Create flow, `previous` (the earlier variation texts) and `feedback` (typed note) are passed to `generateVariations`. The action already accepts these params; the `Variations` component just isn't wiring them yet.

---

## Layer 1 — Prompt Injection

`generateDistinctPosts` and `generatePostVariations` gain an optional `examplePosts?: string[]` param.

When the action is called, it first fetches the user's top 10 posts where `quality_signal = 'good'`, ordered by `published_at DESC`. These are passed to the AI function.

When `examplePosts` is non-empty, `buildVoiceSystemPrompt` appends:

```
Posts that resonated with this founder's audience — study the rhythm, structure, and opening:
<post 1>
---
<post 2>
...
```

No structural change to the interface. The prompt grows by a few hundred tokens; acceptable given Llama 4 Scout's 512K context.

---

## Layer 2 — Voice Profile Enrichment

### Trigger
Inside `ratePost`, after writing the signal: count total posts where `quality_signal IS NOT NULL` for this user. If `count % 5 === 0`, fire `after(() => runVoiceEnrichment(userId))`. So enrichment runs in the background on every 5th rating with zero latency for the founder.

### New AI function — `enrichVoiceProfileFromFeedback`

```typescript
enrichVoiceProfileFromFeedback(input: {
  goodPosts: string[]      // top 20 posts with quality_signal='good'
  badPosts: string[]       // posts with quality_signal='bad'
  dislikes: string[]       // recent generation_feedback variation texts
  currentLearnings: string | null  // existing feedback_learnings JSON, stringified
}): Promise<{ insights: string[]; avoid: string[]; examples_of_what_works: string[] }>
```

The prompt instructs the AI to:
1. Identify what structural and tonal patterns the good posts share
2. Identify what the bad posts and dislikes have in common (what to avoid)
3. Produce a concise learnings object (max 5 bullets per bucket)

The result is written to `voice_profiles.feedback_learnings` and `last_enriched_at` is updated.

### How learnings feed generation
`buildVoiceSystemPrompt` gains a second optional param `feedbackLearnings: string | null`. When non-null, it appends a "What works for this founder" section to the system prompt.

In `actions/posts.ts`, `loadVoiceProfile` is updated to also select `feedback_learnings` from `voice_profiles` and return it alongside the profile. Every action that calls `buildVoiceSystemPrompt` (via `generateDistinctPosts` / `generatePostVariations`) passes the learnings through.

---

## Post Formatting Fix

`buildVoiceSystemPrompt` currently has no LinkedIn formatting rules. The following are added to the rules block in all generation paths:

```
- First line is the hook — short, punchy, stands alone (this is what shows before "...see more")
- Blank line between every paragraph — no wall-of-text
- Max 2–3 lines per paragraph
- No markdown: no **, no ##, no bullet hyphens — LinkedIn renders them as literal characters
- No hashtags unless the founder's own writing samples use them
```

These rules go into `buildVoiceSystemPrompt` once. All generation paths (variations, distinct posts, refinement) inherit them automatically.

---

## Dashboard — Replace Fake LinkedIn Analytics

The following mock-data-driven components are replaced with real data:

### `GrowthGlance` → "Content health"
Replaced with 4 real metrics computed from the `posts` table:
- **Posts published** — count where `status = 'published'` this month
- **Capture rate** — `captures` with `status='ready'` / total captures this month (%)
- **In review** — count where `status = 'review'`
- **Approval rate** — count `quality_signal='good'` / count `quality_signal IS NOT NULL` (%)

### `ImpressionsChart` → "Publishing cadence"
Same chart component, same props interface. Data source changes from `mock-data.ts` to a real Supabase query: count posts published per day for the last 30 days, grouped by `date(published_at)`.

### `RecentPerformance` → "Recent posts"
Replaced with real published posts (last 5, ordered by `published_at DESC`). Each row shows:
- Post excerpt (first 80 chars)
- Published date
- Quality signal badge (`good` / `bad` / unrated)
- Thumbs up / thumbs down buttons (calls `ratePost`) — only shown if unrated
- Disappears from unrated state once rated (optimistic UI)

This component doubles as the feedback rating UI. No separate "What landed" card needed — it's always live in the dashboard.

### `VoiceRing`
Once ≥5 posts are rated, shows real approval rate (`quality_signal='good'` count / total rated). Below threshold: shows "Building your voice signal…" placeholder.

`DashboardLive` (server component wrapper in `app/dashboard/page.tsx`) fetches the approval rate from the DB and passes it as a prop — `VoiceRing` stops calling `getVoiceAccuracy()` from mock-data.

### `mock-data.ts`
`getGrowthMetrics`, `getImpressionsSeries`, `getRecentPosts`, and `getVoiceAccuracy` are replaced with real Supabase queries. `IS_SAMPLE_DATA` is removed. The swap-seam design from the file's original comment is honored — no component changes needed.

---

## New Actions

### `ratePost(id, signal: 'good' | 'bad')`
- Validates the post belongs to the user and has `status = 'published'`
- Writes `quality_signal`
- Counts total rated posts; if `count % 5 === 0`, fires `after(() => runVoiceEnrichment(userId))`
- Revalidates `/dashboard`

### `runVoiceEnrichment(userId)` (internal, background)
- Uses admin client (runs after HTTP response via `after()`)
- Fetches: top 20 good posts, bad posts, recent dislikes, current `feedback_learnings`
- Calls `enrichVoiceProfileFromFeedback`
- Writes result to `voice_profiles.feedback_learnings` and `last_enriched_at`

---

## Updated Actions

### `saveDraft`
- On **insert**: also write `original_content = content`
- On **update**: never touch `original_content`

### `publishPost` + cron worker (`app/api/cron/publish-scheduled/route.ts`)
- After successful publish, compute similarity between `original_content` and final `content`
- If ≥90% similar and `quality_signal IS NULL` → set `quality_signal = 'good'`

### `deletePost` (called from Review Queue reject)
- Before deletion, call `recordDislike` with the post's `content`, `angle`, and `source_idea`
- Currently `reject()` in `PostCard` only calls `deletePost` — this is the missing wire

### `generateVariations` (action in `actions/posts.ts`)
- Before calling `generatePostVariations`, fetch top 10 good posts for the user
- Pass as `examplePosts` to the AI function

### `generateDistinctPosts` (`runCaptureGeneration` in `actions/posts.ts`)
- Same as above — fetch good posts, pass as `examplePosts`

---

## Updated Components

### `components/drafted/create/variations.tsx`
- Track the current round's variation texts in local state
- On "Try again" / regenerate: pass current variations as `previous`, any typed feedback note as `feedback`
- Wire through to `generateVariations` action

### `components/drafted/review/review-queue.tsx` (`PostCard.reject`)
- Add `recordDislike` call before `deletePost`

### `components/drafted/dashboard/recent-performance.tsx`
- Replace with real data props: `posts: { id, content, published_at, quality_signal }[]`
- Add thumbs up/down buttons calling `ratePost`
- Optimistic state update on rate

### `lib/dashboard/mock-data.ts`
- Replace mock getters with real Supabase queries
- Remove `IS_SAMPLE_DATA`

### `lib/ai/client.ts`
- `buildVoiceSystemPrompt`: add formatting rules + `feedback_learnings` injection + `examplePosts` support
- `generateDistinctPosts`: add `examplePosts?` param
- `generatePostVariations`: add `examplePosts?` param
- New export: `enrichVoiceProfileFromFeedback`

---

## Migration

```sql
alter table posts
  add column quality_signal text check (quality_signal in ('good', 'bad')),
  add column original_content text;

alter table voice_profiles
  add column feedback_learnings jsonb,
  add column last_enriched_at timestamptz;
```

---

## What This Does Not Include

- Fetching real LinkedIn impressions/engagement (API doesn't support it — by design)
- A separate "What landed" weekly prompt card — the Recent Posts dashboard section handles this continuously
- Any changes to the onboarding or `generated_profile` structure

---

## Success Criteria

- A founder can rate a published post in one tap from the dashboard
- Posts approved without edits are automatically rated 'good' at publish
- Rejected review queue posts trigger `recordDislike` before deletion
- After 5 ratings, a background enrichment updates `feedback_learnings` in the voice profile
- `feedback_learnings` is visible in the AI's generation context for every subsequent call
- Good-rated posts are injected as examples from the first rating onward
- Generate Post variations pass `previous` and `feedback` on regenerate
- All four dashboard analytics sections show real data, zero mock numbers
- Generated posts follow LinkedIn formatting rules (hook, blank lines, no markdown)
