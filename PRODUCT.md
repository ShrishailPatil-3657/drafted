# Drafted — Product Context

## Meta

```
register: product
```

## Product

**Name:** Drafted
**One-liner:** The AI content engine that writes your LinkedIn posts in your exact voice — so you show up consistently, build your audience, and generate inbound leads without spending hours writing.
**Category:** AI content engine for B2B founders
**Domain:** drafted.so
**Tagline:** Your LinkedIn posts. Your voice. Drafted.

## Users

B2B founders, SaaS builders, and "vibe coders" — people who are building something real and know LinkedIn presence matters but can't afford hours writing. They're sharp, opinionated, and immediately recognize poor craft. They use Linear, Vercel, Notion, shadcn, and Craft — and expect the same level of quality from every tool in their stack.

**Primary user:** Founder/CEO of an early-stage B2B startup. Posts 0-2x/month. Knows LinkedIn matters. Doesn't have hours to write. Gets triggered by anything that looks generic or corporate.

**What they want:** Show up on LinkedIn 4-5x/week in their own voice — without staring at a blank page or sounding like an AI chatbot.

**Physical scene for theme decisions:** A founder opening their content tool at 8:30am on a MacBook, coffee on the desk, trying to get a post queued before the first call. The room is dim. They want something that feels sharp and fast — not blinding white, not heavy black. Deep zinc with maximum clarity.

## Product Purpose

Drafted eliminates friction between a founder's ideas and their LinkedIn presence:
1. A persistent AI voice profile — trained on how they write, what they believe, what they'd never say
2. Post generation from raw ideas that sounds unmistakably like them (not AI, not a template)
3. Scheduling, analytics, and a feedback loop that compounds weekly

## Brand Voice

**Four words:** Direct. Confident. Human. Sharp.

**Rules:**
- Say the thing. No hedging.
- Founder talking to founder.
- Every word earns its place.
- No filler. No corporate speak.

**Say this:**
- "Your post is drafted. Go publish it."
- "This costs $199/month. No surprises."
- "Your voice. Not ours. Not a template."
- "LinkedIn is where buyers decide. You should be there."

**Banned words — never appear anywhere:**
game-changer, powerful, seamless, leverage, synergy, exciting to share, thrilled to announce, revolutionary, best-in-class, cutting-edge, robust, holistic, empower, supercharge, next-level, unlock, journey, ecosystem, paradigm, disruptive

## Design System

### Color Strategy: Restrained

OKLCH tinted neutrals throughout. One primary action surface (zinc-50 on zinc-950). Zero colored accents.

| Role | OKLCH | Approx |
|------|-------|--------|
| App background | `oklch(0.07 0.005 240)` | zinc-950 tinted |
| Sidebar background | `oklch(0.07 0.005 240)` | matches main |
| Card surface | `oklch(0.115 0.004 240)` | zinc-900 tinted |
| Card border | `oklch(0.18 0.003 240 / 0.6)` | zinc-800 subtle |
| Primary text | `oklch(0.97 0 0)` | near-white |
| Secondary text | `oklch(0.60 0 0)` | zinc-400 |
| Muted / labels | `oklch(0.45 0 0)` | zinc-600 |
| Primary button bg | `oklch(0.97 0 0)` | zinc-50 |
| Primary button text | `oklch(0.08 0.005 240)` | near-black |

Never use `#000` or `#fff`. Always tint toward the brand hue.

### Theme: Dark

The physical scene forces dark. High-contrast zinc surfaces, maximum legibility, zero ambient glow decorations.

### Typography

| Role | Font | Weight |
|------|------|--------|
| Display / heading | Bricolage Grotesque (`font-display`) | 500-600 |
| Body | Geist Sans (`font-sans`) | 400-500 |
| Mono / code | Geist Mono (`font-mono`) | 400 |
| Labels / nav | Geist Sans | 500 |

- Strong hierarchy contrast: heading 1.5x+ ratio over body
- Body line length capped at 65-70ch
- Navigation labels: `text-sm font-medium`
- Section labels: `text-[10px] uppercase tracking-widest` in zinc-600

### Layout — Dashboard Shell (shadcn dashboard-01 pattern)

```
┌── Sidebar 232px ──┬────────── Header 56px ──────────────────────┐
│ [D] Drafted   [<] │  / Dashboard              [Draft a post]     │
├───────────────────┼─────────────────────────────────────────────┤
│  [+ Draft a post] │                                              │
│                   │  Main content (scrollable, p-6)              │
│  Dashboard        │                                              │
│  Editor           │  Hero row (2/3 + 1/3)                       │
│  Calendar         │  Stat cards (4-col grid)                    │
│  Analytics        │  Content pipeline (3-col kanban)            │
│                   │                                              │
│  Settings         │                                              │
│  [Avatar] Name    │                                              │
└───────────────────┴─────────────────────────────────────────────┘
```

Collapsed sidebar: 64px wide, icons only with tooltip on hover.

### Motion

- Sidebar collapse: `type: 'spring', stiffness: 280, damping: 28` for width
- Card entrances: `initial={{ opacity: 0, y: 12 }}` — ease-out-quart, 0.4-0.5s
- List stagger: 0.05-0.08s delay increments between items
- Hover states: `scale: 1.01` for primary buttons, `x: 1` nudge for nav items
- No bounce. No elastic. No layout property animation.
- Sidebar nav label show/hide: `AnimatePresence mode="wait"` with x-slide

### Lottie Animations

**Installed:** `lottie-react ^2.4.1` and `lottie-web`

**Available files:**
- `public/animations/ai-writing.json` — Three-dot typing indicator, AI writing feel
- `public/animations/ai-done.json` — Completion/success animation

**Usage rules:**
- Empty state illustrations: 80-100px, load via `fetch('/animations/*.json')` in useEffect
- AI generation loading: 40-56px inline next to streaming text
- Completion confirmation: 60-80px, play once then stop
- Always provide a static fallback (SVG or div) until animation loads
- `loop: true` for idle/empty states, `loop: false` for completion events

**Where to use Lottie:**
- Pipeline column empty states (drafts: ai-writing.json)
- Post editor — while AI is generating
- Voice profile setup completion
- Onboarding step completions

### Components

**Sidebar nav item — active state:**
```
bg-zinc-800 text-zinc-50 rounded-lg
```

**Sidebar nav item — default/hover:**
```
text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/50 rounded-lg
```

**Card surface:**
```
bg-zinc-900/60 border border-zinc-800 rounded-2xl backdrop-blur-sm
```

**Primary button (on dark):**
```
bg-zinc-50 hover:bg-white text-zinc-950 rounded-xl font-medium
```

**Secondary/ghost button:**
```
bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-zinc-800 rounded-lg
```

**Labels / section headers:**
```
text-[10px] uppercase tracking-widest text-zinc-600
```

**User avatar fallback:**
```
w-7 h-7 rounded-full bg-zinc-800 border border-zinc-700 — initials in text-zinc-300 text-[11px] font-medium
```

## Quality Standards

- Time to first post: under 8 minutes from signup
- Voice approval rate: over 60% new profile, over 70% at 30 days
- Every screen has one obvious primary action
- No cluttered dashboards, no overwhelming option menus
- Generated posts pass: "would they actually say this?"
- Zero TypeScript errors. Production build must pass.

## Anti-references

Never look or feel like any of these:
- **Taplio / Buffer** — corporate blue, feature-list heavy, scheduling-tool aesthetic
- **Jasper / Copy.ai** — purple gradients, "AI magic" language, confetti on signup
- **HubSpot / Salesforce** — enterprise bloat, tabbed everything, no whitespace
- **Generic SaaS dashboards** — hero metrics with big numbers and gradient accents
- **Glassmorphism** — blurred cards floating on gradients
- **Dark-blue observability tools** — the "first-order reflex" for any dark dashboard

## Strategic Principles

1. Voice over volume — one authentic post beats ten generic ones
2. Users over everything — ship what they actually need
3. Quality is non-negotiable — luxury bar, not good-enough bar
4. Speed without sloppiness — fast and precise, never broken
5. Personality over polish — the brand has opinions; boring is the real risk
6. Always first, never second — the industry standard, not one of the options

## Comparable Products (for inspiration, not copying)

- **Linear** — UI density, navigation patterns, keyboard-first feel
- **Craft.do** — sidebar elegance, document editing beauty, motion polish
- **Arcade** — clean dark shell, product tour simplicity, typography confidence
- **shadcn** — component quality bar, no-nonsense aesthetic, developer trust
- **Notion** — sidebar hierarchy, collapsible navigation, content-first layout
