# Drafted OS — Complete Product Brief
**For marketing, outreach, and distribution teams.**  
Last updated: 2026-06-14

---

## What Drafted OS Is

Drafted OS is an AI content engine built specifically for B2B founders. It writes LinkedIn posts in the founder's exact voice — not templates, not generic AI output, not polished corporate copy. Posts that sound so much like the founder that their own team couldn't tell the difference.

**The one-liner:**
> "Your LinkedIn posts. Your voice. Without spending hours writing."

**The problem it solves:**
95% of B2B founders know they should post on LinkedIn consistently. 95% don't — because a single thoughtful LinkedIn post takes 45 minutes to write, requires a clear head, and most founders are heads-down building. Drafted OS takes that 45 minutes down to under 2 minutes, while preserving what matters most: the founder's actual voice.

**The business result:**
Consistent LinkedIn presence for a B2B founder directly generates inbound leads. Buyers research founders before they buy. A founder who shows up weekly on LinkedIn with sharp, authentic content builds credibility faster than any ads campaign — and at zero ongoing cost. Drafted OS makes that consistency achievable for a founder who has 10 other priorities.

---

## Who It's Built For

**Primary ICP:** B2B SaaS founders, 0–$500k ARR, building in public, who know LinkedIn matters but can't stay consistent.

**Secondary ICP:** Bootstrapped indie hackers and solo founders who sell to businesses and want to build an audience without hiring a content team.

**The exact founder Drafted OS is for:**
- Has a product that sells to other businesses
- Knows they get leads when they post — but can't post consistently
- Has tried writing posts, gotten 2 done, then gone quiet for 3 months
- Has tried other AI tools and gotten output that sounds like a press release
- Spends $0 on content marketing right now because they don't have time to

**Who it's NOT for:**
- B2C consumer brands
- Enterprise companies with marketing teams
- Founders who don't use LinkedIn

---

## The Core Product Loop

```
Founder drops a raw idea (text or voice note)
  → Drafted OS generates 3 posts in their exact voice
  → Founder picks one, makes minor edits, publishes
  → Drafted OS learns from what they kept, what they changed, what performed
  → Next posts are more accurate
  → Over time: their entire LinkedIn presence runs on autopilot
```

Every cycle makes the AI more accurate. The product gets better the more you use it — which is the opposite of every other AI tool.

---

## Full Feature Breakdown

### 1. Voice Profile System — The Core Engine

The Voice Profile is what separates Drafted OS from every other AI writing tool on the market. It's not a prompt. It's not a template. It's a living model of how the founder actually thinks and writes.

**What gets built into a Voice Profile:**
- **Onboarding answers** — writing style preferences, topics they care about, who their audience is, what they're trying to achieve
- **AI-synthesized voice description** — used in every generation prompt as the behavioral baseline
- **Behavioral scores (0–10 each):**
  - `vulnerability_score` — how personal and open the founder is in posts
  - `contrarian_score` — how much they challenge conventional wisdom
  - `specificity_score` — whether they write in specifics (numbers, names, stories) or abstractions
- **Style dimensions:**
  - `opening_style` — hook pattern: story-first, stat-first, question, direct statement
  - `lesson_style` — how they deliver the takeaway
  - `storytelling_pref` — narrative structure
  - `capitalization_style` — ALL CAPS, Title Case, lowercase — the micro-details that make it feel real
- **Pattern libraries:**
  - `favorite_transitions` — how they move between ideas
  - `favorite_patterns` — structural patterns that show up repeatedly in their writing
- **Feedback learnings** — distilled lessons from every post they've approved and rejected

**Why this matters:** Most AI tools let you paste a "writing sample" and hit generate. The output sounds like AI mimicking a human. Drafted OS builds a structured behavioral model that updates in real time. The posts get harder and harder to distinguish from the founder's own writing — because they *are* the founder's writing, compressed and accelerated.

---

### 2. Async Idea Capture — The Headline Feature

The most powerful workflow in Drafted OS. A founder has a thought in the shower, at the gym, between meetings. They open the app, drop the thought in 10 seconds, and move on. Three to five LinkedIn posts are generated in the background while they're doing something else. The posts are waiting in a Review Queue when they have five minutes.

**Two capture paths:**

| Path | When Used | Flow |
|------|-----------|------|
| **Async CaptureBar** | Desktop: always-visible input at the bottom of the screen | Drop idea → confirm → 3–5 posts generate in background → appear in Review Queue |
| **Mobile Capture-First Home** | Mobile: home tab is a capture screen | Drop idea from phone → same background generation |

**The tech behind it:** Built with Next.js `after()` — the generation runs entirely outside the request cycle. The founder gets immediate confirmation. Posts appear when ready. No waiting, no staring at a spinner.

**Why this is different from everything else:** Every other AI writing tool requires you to sit down, open the tool, fill out a form, and wait for output in the same session. That session never happens because founders don't have that 30-minute block. Drafted OS works the way founders actually think — in fragments, on the go, between things.

---

### 3. Direct Compose — The Focused Path

When a founder has a clear idea and wants to write *now*:

1. Type or paste the raw idea
2. Drafted OS asks one clarifying follow-up question to sharpen the angle
3. Three variations generated, each with a distinct angle
4. Founder picks one, edits in a full rich-text editor
5. Preview exactly what it'll look like on LinkedIn
6. Publish directly to LinkedIn, or schedule

**The three-variation system:** Each variation takes a different creative direction — one might be story-driven, one contrarian, one concrete-data. The founder sees what their idea looks like from multiple angles and picks the one that fits their intent.

---

### 4. Founder Memory — Long-Term Intelligence

Separate from the Voice Profile. This is Drafted OS's long-term knowledge store about the founder as a *thinker*, not just a *writer*.

| Memory type | What it stores | How it's used |
|-------------|---------------|---------------|
| `beliefs` | Things the founder consistently argues for | Referenced in generation to maintain intellectual consistency |
| `anti_beliefs` | Things the founder consistently pushes back against | Prevents contradicting past positions |
| `recurring_themes` | Topics that appear across many posts | Surface when an idea touches a familiar theme |
| `story_vault` | Personal anecdotes the AI can reference | "You wrote about [X] in a post 2 months ago — this connects" |
| `founder_dictionary` | Custom terms, how they use specific words | Ensures phrases are used correctly |

This memory enriches automatically as more posts are generated and approved. A founder who's been on Drafted OS for 6 months has an AI that knows their full intellectual context — stories, positions, patterns. No other tool has this.

---

### 5. Intelligent Feedback Loop — The Compounding Engine

Two feedback channels continuously improve the AI's accuracy:

**Explicit feedback:**
- Founder rejects a variation and gives a reason ("too formal," "doesn't sound like me," "too vague")
- That reason is stored in `generation_feedback`
- It's distilled into `voice_profiles.feedback_learnings` on the next enrichment pass
- The AI doesn't repeat the mistake

**Implicit feedback (post analytics):**
- `first_draft_accepted` — did the first variation get chosen or was it the second/third?
- `recognition_score` — on a scale of 1–5, how much did the post sound like them?
- `specificity_survival` — did the specific details survive the editing process?
- `edit_diff` — what changed between the AI draft and the final published post?

Every session teaches the system. After 10 posts, the AI is noticeably more accurate. After 30, founders stop making major edits. This is the retention engine — the product becomes more valuable the longer you use it, and switching costs grow naturally.

---

### 6. Post Pipeline — Full Lifecycle Management

Every post has a clear lifecycle:

```
idea → draft → review → scheduled → published
```

The pipeline view shows where every post is. Founders can see their full content backlog, what's ready to go, what's scheduled, and what's live. It functions like a content CRM.

**Key data per post:**
- Original AI draft (preserved permanently for comparison)
- Final published version
- LinkedIn post URN (for analytics)
- Quality signal (good / bad — feeds the voice improvement loop)
- Edit diff (how much changed)

---

### 7. LinkedIn Integration — End-to-End

Drafted OS is the only tool in this category where the entire workflow — from idea to live post — happens in one product.

- **LinkedIn OAuth connect** — one-click authorization, no API key copying
- **Direct publishing** — post goes live from inside Drafted OS
- **LinkedIn post URN tracking** — the published post ID is stored so analytics can eventually be pulled
- **Connection tracking** — `linkedin_connections` table stores connected accounts

The integration uses official LinkedIn APIs. No unofficial scraping. No Terms-of-Service risk. This matters because Taplio's auto-DM and auto-connection features have gotten accounts suspended. Drafted OS is built clean.

---

### 8. Dashboard & Analytics

**What's visible on the dashboard:**
- Analytics section (top of dashboard): recent post performance, voice approval rate, posts generated this month
- Kanban pipeline (bottom): posts by stage (idea / draft / review / scheduled / published)
- Calendar view: what's scheduled, when
- Usage meters: ideas captured this month, posts generated this month

**Built for the 30-second founder check-in:** Open the app, see what's queued, see what's live, drop a thought if something's on your mind. Done. No 10-tab workflow.

---

### 9. Dark Mode + Design Quality

Drafted OS is designed to a luxury standard — the same visual bar as Linear, Vercel, and Raycast. Monochromatic zinc palette, Framer Motion animations, liquid-glass-style tab bar on mobile.

- Full dark mode for all auth and onboarding flows
- Fixed tab bar on mobile with Drafted OS app icon
- PWA-ready: installable as a native-feeling app on iOS and Android
- Push notifications (web push) for when captured ideas have posts ready

The design is intentional: a founder should feel like they're using a premium tool, not a side-project MVP. The aesthetic reinforces the product's promise — sophisticated, precise, founder-grade.

---

### 10. Beta System — Structured Launch Infrastructure

Built to handle the controlled rollout cleanly:

- **Invite-only access** via tokenized invite links
- **Public beta application page** (`/beta`) — founder can share publicly, filter applicants
- **Beta feedback widget** — floating panel on every dashboard page, collects: star rating (1–5), most valuable feature, most frustrating thing, one missing feature, and pay likelihood (1–10 slider)
- **Admin dashboard** (`/admin/beta`) — real-time view of every beta tester, their posts generated, feedback submitted, and activity feed
- **Email flows via Resend** — welcome email on join, end-of-beta email on Day 7, notification to founder for every event

---

## What Makes Drafted OS Different

### vs. Taplio

| | Drafted OS | Taplio |
|--|------------|--------|
| Primary use case | Voice-accurate post generation for founders | LinkedIn outreach automation + content |
| AI quality | Writes in your exact voice, improves over time | Generic AI output, templates |
| Price | $29 early bird → $49/month | $69/month minimum for AI features |
| LinkedIn ToS risk | Zero — no automation, no auto-DMs | High — auto-DM/auto-connect can get accounts suspended |
| Voice profile | Deep behavioral model, continuously refined | Basic tone selection |
| Async capture | Core feature — drop idea, get posts later | Not available |
| Feedback loop | Every post teaches the AI | No compounding improvement |
| Target user | B2B founder building personal brand | Sales teams doing LinkedIn outreach |

### vs. Hypefury

| | Drafted OS | Hypefury |
|--|------------|----------|
| Platforms | LinkedIn-focused | LinkedIn, X, Instagram, TikTok — spread thin |
| AI focus | Voice accuracy, compounding | Repurposing + scheduling |
| B2B founder fit | Built specifically for this use case | Generic creator tool |
| Price | $29–$49/month | $49/month |
| Voice model | Deep, behavioral, improving | Basic |
| Async capture | Yes | No |

### vs. AuthoredUp

AuthoredUp is a formatting and analytics tool — it does not write posts. It helps you format posts you've already written. Completely different product. A founder using AuthoredUp still has to write every word.

### vs. "Just use ChatGPT"

| | Drafted OS | ChatGPT / Claude directly |
|--|------------|--------------------------|
| Voice memory | Persistent, improves over 30+ posts | Resets every session |
| LinkedIn integration | Built-in — idea to published post in one place | Copy-paste workflow |
| Founder memory | Beliefs, stories, dictionary stored and referenced | No memory of who you are |
| Async capture | Drop idea from phone → posts ready later | Requires sitting down, opening chat |
| Feedback loop | Every rating teaches the AI | No learning |
| Post pipeline | Full lifecycle management | None |
| Time to post | ~2 minutes | 30–45 minutes |

The founder who "just uses ChatGPT" writes a prompt, gets output, edits it heavily for 20 minutes, then either posts something that sounds off-brand or abandons it. Drafted OS removes every step between "idea" and "published post that sounds like you."

---

## The Numbers That Matter

| Metric | Target |
|--------|--------|
| Time from signup to first generated post | ≤ 8 minutes |
| Voice approval rate (new profile) | > 60% without major edits |
| Voice approval rate (30-day profile) | > 70% |
| Trial → paid conversion target | > 25% |

The 8-minute target is a hard constraint built into every product decision. If onboarding takes longer than 8 minutes, founders drop off before they see the value. Every step that doesn't directly improve voice quality has been cut.

---

## The Moat

Three things make Drafted OS defensible as it grows:

1. **The voice model compounds.** The longer a founder uses Drafted OS, the more accurate it gets and the higher the switching cost. 6 months of feedback and post history can't be ported to another tool.

2. **The founder memory is proprietary data.** No other tool knows the founder's beliefs, anti-beliefs, story vault, and recurring themes. That's not something a competitor can replicate by cloning the UI.

3. **The brand.** Drafted OS is built by a founder, for founders, in public. The build-in-public story, the design quality, and the product philosophy ("your voice, not ours") compound as reputation. Taplio is a $50M+ company. Drafted OS will always feel like it was built for founders by someone who gets it — because it was.

---

## Pricing

| Tier | Price | What's Included |
|------|-------|-----------------|
| Early Bird | $29/month | Full access — locked in forever for first 25 users |
| Starter | $49/month | 1 voice profile, 60 posts/month, LinkedIn integration |
| Growth | $99/month (coming Week 3) | 3 voice profiles, team seats, advanced analytics |

Market context: Taplio charges $69/month minimum for AI features. Hypefury $49/month. Drafted OS at $29–$49 is the clearest value play in the market, with better voice quality than both.

---

## The Pitch in Different Formats

**One sentence:**
> Drafted OS writes your LinkedIn posts in your exact voice — so you show up consistently, build your audience, and generate inbound leads without spending hours writing.

**Three sentences:**
> Most B2B founders know they should post on LinkedIn consistently. They just don't have 45 minutes to write a good post. Drafted OS takes a raw idea and turns it into a voice-accurate LinkedIn post in under 2 minutes — and gets better every time you use it.

**One paragraph:**
> Drafted OS is an AI content engine built for B2B founders. It learns how you think and write — your behavioral scores, your favorite patterns, your recurring stories — and uses that model to generate LinkedIn posts that sound like you wrote them on your best day. Drop a thought in 10 seconds. Get 3 polished, voice-accurate posts waiting for you when you have 5 minutes. Every post you approve or reject teaches the AI. After 30 posts, it knows your voice better than most ghostwriters do. $29/month.

**The contrarian angle (for LinkedIn/X posts):**
> Most AI LinkedIn tools make you sound worse, not better. That's because they're templating your voice, not learning it. Drafted OS is the only tool that builds a behavioral model of how you write and gets more accurate the more you use it. Not a template. Not a prompt. An AI that actually sounds like you.

**The problem story (for founder-to-founder outreach):**
> "One LinkedIn post got me 3 job offers. Then I couldn't post again for 8 months. The blank page wasn't a motivation problem — it was a time problem. I built Drafted OS so founders can drop a thought in 10 seconds and get a voice-accurate post back without the 45-minute writing session."

---

## What's Live Right Now

- Full voice onboarding and profile generation
- Async idea capture (desktop CaptureBar + mobile home)
- Review Queue (posts generated in background, ready when you are)
- Direct compose with follow-up question + 3 variations
- Rich-text post editor with preview
- LinkedIn OAuth connect + direct publishing
- Post pipeline (idea → draft → review → scheduled → published)
- Dark mode across all flows
- PWA (installable, push notifications, offline)
- Beta system (invite links, feedback widget, admin dashboard)
- Dashboard with analytics + kanban pipeline
- Feedback loop (good/bad signal → voice improvement)

---

## What's Coming

- **Week 3:** Post scheduler (pick a date/time, it publishes automatically)
- **Week 3:** Voice memo input (talk, don't type — voice note → LinkedIn post)
- **Week 4:** Team workspace (multiple founders on one account)
- **Week 4:** LinkedIn analytics (pull impressions + engagement data from published posts)
- **Future:** Carousel generator (multi-slide visual posts from a single idea)
- **Future:** Image generation via fal.ai

---

## The Company

- **Founder:** Shrishail Patil
- **Website:** draftedos.com
- **Stage:** Beta → public launch
- **Revenue:** Pre-revenue, first paying customers this week
- **30-day goal:** 10 paying customers, $2,000–$5,000 MRR
- **Built in public:** following the journey on LinkedIn and X (@shrishail / draftedos)

Drafted OS is a solo-built product. Every line of code, every design decision, every copy decision is made by one founder who is also the product's primary user. That means zero bureaucracy between user feedback and product changes. A beta tester flags a bug on Monday — it's fixed by Tuesday.

---

*This document is the single source of truth for anyone marketing Drafted OS. When in doubt about what the product does, what it costs, or how to position it — come back here.*
