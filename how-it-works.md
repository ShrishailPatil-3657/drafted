# How Drafted OS Works

## What It Does

Drafted OS turns a founder's raw ideas into polished LinkedIn posts in their exact voice. The engine learns how a founder thinks and writes, then generates posts they'd actually publish — without templates, without sounding like AI.

---

## The Core Loop

```
Raw idea (text or voice)
  → Voice-matched post generation
  → Founder review + feedback
  → Voice profile refinement
  → Better posts next time
```

Each cycle makes the engine more accurate. Posts improve as it accumulates feedback about what sounds right and what doesn't.

---

## Architecture

### 1. Voice Profile (`voice_profiles`)

The foundation. Built during onboarding and continuously enriched by feedback.

Stores:
- **Onboarding answers** — writing style preferences, topics, audience, goals
- **Generated profile** — AI-synthesized voice description used in every generation prompt
- **Behavioral scores** — `vulnerability_score`, `contrarian_score`, `specificity_score` (0–10 each)
- **Style dimensions** — `opening_style`, `lesson_style`, `storytelling_pref`, `capitalization_style`
- **Pattern libraries** — `favorite_transitions`, `favorite_patterns` (JSONB arrays of learned phrases)
- **Feedback learnings** — distilled lessons from approved/rejected posts

### 2. Idea Capture (`captures`)

Two entry points for raw ideas:

| Path | Source | Flow |
|------|--------|------|
| **Async capture** | CaptureBar (desktop) or mobile home tab | Drops idea → generates 3–5 posts in background via `after()` → available in Review Queue |
| **Direct compose** | Create Post page | Idea → follow-up question → 3 variations → editor → publish |

Captures store: `raw_text`, `source` (voice/text), `status` (processing/ready/failed).

### 3. AI Generation (`lib/ai/client.ts`)

**Single abstraction layer.** Every generation call goes through `lib/ai/client.ts` — the only file that changes when upgrading providers.

Current provider: **Groq** (Llama 4 Scout — 512K context, 300–500 tok/s)  
Upgrade path: swap to **Claude API** (Anthropic) by editing `lib/ai/client.ts` only.

Generation uses:
- Full voice profile (all scores, style dimensions, pattern libraries)
- Founder memory (`founder_memory` — beliefs, recurring themes, story vault)
- Feedback learnings from prior approved/rejected posts
- The raw idea + follow-up answer

Output: 3 content variations per idea, each with a distinct angle.

### 4. Posts (`posts`)

Central table. Every generated post lives here.

Key fields:
- `content` — the final post text
- `variations` (JSONB) — all 3 generated variations before the founder picks one
- `status` — `draft → review → scheduled → published`
- `capture_id` — links back to the originating capture (null for direct-compose posts)
- `quality_signal` — `good` / `bad` — founder's verdict, fed back into voice improvement
- `original_content` — preserved before any edits, used to calculate edit distance for analytics

### 5. Feedback Loop (`generation_feedback`, `post_analytics`)

Two feedback channels:

**Explicit feedback** (`generation_feedback`): Founder rejects a variation and gives a reason. Stored and distilled into `voice_profiles.feedback_learnings` during the next voice enrichment pass.

**Implicit feedback** (`post_analytics`): After a post is published, we track:
- `first_draft_accepted` — did the first variation get chosen?
- `recognition_score` — how much did it sound like them?
- `specificity_survival` — did specific details survive editing?
- `edit_diff` — what changed between draft and final?

Both channels feed the next generation cycle.

### 6. Founder Memory (`founder_memory`)

Long-term knowledge store, separate from the voice profile.

- `beliefs` / `anti_beliefs` — things the founder consistently argues for or against
- `recurring_themes` — topics that appear across many posts
- `story_vault` — personal anecdotes and experiences the AI can reference
- `founder_dictionary` — custom terms, phrases, and how the founder uses them

Enriched automatically as more posts are generated and approved.

---

## Data Flow

```
User submits idea (Server Action)
  → actions/posts.ts or actions/voice.ts
  → lib/ai/client.ts
    → Groq API (streaming)
    → Vercel AI SDK (useChat / useCompletion on client)
  → posts table (Supabase)

User publishes post (Server Action)
  → actions/posts.ts
  → app/api/linkedin/ (LinkedIn API)
  → posts.published_at + posts.linkedin_post_urn

User rates post (Server Action)
  → actions/posts.ts
  → post_analytics + generation_feedback
  → voice_profiles.feedback_learnings (next enrichment run)
```

---

## Key Design Decisions

**Server Actions over API routes** — All mutations use Next.js Server Actions. API routes exist only for: Stripe webhooks, LinkedIn OAuth callback, LinkedIn publishing.

**One AI client file** — `lib/ai/client.ts` is the only place that imports from any AI SDK or provider. Upgrading from Groq to Claude is a single-file change.

**Async capture via `after()`** — Idea capture is non-blocking. The user drops an idea and gets immediate confirmation; post generation runs in the background via Next.js `after()`. Posts appear in the Review Queue when ready.

**plan column over status** — Beta users are identified by `subscriptions.plan = 'beta_testing'` with `status = 'free'`. This avoids altering the `status` CHECK constraint and keeps billing logic clean.

---

## Usage Limits (Beta)

| Metric | Limit |
|--------|-------|
| Ideas per month | 20 |
| Posts generated per month | 60 |

Limits are enforced in `lib/usage.ts`. Beta users (`plan = 'beta_testing'`) are treated as free-tier for limit purposes; paid features unlock when `status = 'active'` or `status = 'trialing'`.

---

## Subscription & Plan Model (`subscriptions`)

| Field | Purpose |
|-------|---------|
| `status` | Billing state: `free \| trialing \| active \| canceled \| past_due \| incomplete` |
| `plan` | Product tier: `starter \| beta_testing \| (future paid tiers)` |

A trigger on `profiles` INSERT automatically creates a subscription row with `status = 'free'` and `plan = 'beta_testing'` for every new signup during the beta period.
