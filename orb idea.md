# Gradient Orb — Right Panel Idea

## The Idea

Right now the animated gradient orb only appears on the right panel when a post is actively being generated. The idea is to show the orb throughout the entire onboarding flow — from step 1 all the way through — so the right panel always feels alive and premium, not dead/empty.

**States:**
- Steps 1 and 2 (before generation is triggered): orb is visible, label reads "Your first post appears at step 3."
- Step 3+ while generating: orb is visible, label reads "Drafting in your voice…"
- After generation completes: orb transitions out, the generated post fades in

The orb should also be scaled up significantly from its current small size. It feels too small centered in the dark panel. Larger makes it feel like a centerpiece, not a detail.

---

## Gradient Palettes

Five palettes are already built. One is picked randomly on mount and persisted in localStorage so it doesn't change between steps.

**Palette 1 — Deep Space Blue**
Background: very dark navy (#06091c)
Blobs: indigo, sky blue, aqua cyan, soft lavender, white-light

**Palette 2 — Dark Forest**
Background: near-black forest (#030f0b)
Blobs: teal, soft purple, sage green, light teal, lime

**Palette 3 — Deep Ocean**
Background: deep ocean (#020d16)
Blobs: cyan, cornflower blue, aqua, sky, white-cyan

**Palette 4 — Violet Night**
Background: dark violet (#0a0516)
Blobs: fuchsia, soft purple, light orchid, indigo-blue, pale pink

**Palette 5 — Dark Amber**
Background: dark warm (#0e0b00)
Blobs: amber/gold, warm cream, cyan accent, deep amber, off-white warm
