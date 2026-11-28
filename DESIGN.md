# DESIGN.md — FOUNDRY design system

**Feel:** Brilliant's calm, clear cards, Duolingo's chunky tactile buttons and celebrations, and Factorio's sense of a living machine shown through state, not decoration. The look is industrial and warm: dark slate, molten amber for action, teal for "running", rust for "jammed".

Every rule below is binding. If a screen needs something not listed, add it here first (in the same commit).

## 0. STRATA base (28 Nov 2026, supersedes §1 colours, §2 fonts and §4 shape where they differ)

Bink asked for FOUNDRY to follow STRATA's design. Source of truth: `reference/strata/globals.css` and `reference/strata/sfx.ts` (copied from STRATA, read-only). Port values into FOUNDRY's CSS variables; FOUNDRY stays plain CSS (no Tailwind).

**Themes:** light **Crisp Daylight** (canvas `#F7F7F5`, surface `#FFFFFF`) and dark **Underground Shift Mode** (canvas `#0B0F19`, surface `#121826`). Take the whole neutral ramp (`--n-50…950`) and tint ramps (`--em`, `--rd`, `--am`, `--bl`, `--vi`) for both themes exactly from `globals.css`. Map FOUNDRY tokens onto them:

| FOUNDRY token | STRATA value |
|---|---|
| `--surface-canvas` / `--surface-card` / `--surface-elevated` | `--bg` / `--surface` / `--surface-2` |
| `--border` / strong border | `--hairline` / `--hairline-strong` |
| `--text-primary` / `--text-secondary` | `--n-900` / `--n-500` |
| `--running` (healthy, correct) | emerald `--em-600`, verdict-ok strip |
| `--jammed` (needs maintenance) | amber `--am-600`, verdict-no strip |
| `--wrong` | red `--rd-600` |
| `--accent` (primary action: Start shift) | `.btn-3d.tone-ink` for main actions; `.tone-hazard` amber for Start shift |
| `--sci-red` / `--sci-green` / `--sci-blue` | `--rd-600` / `--em-600` / `--bl-600` |

**Type:** Plus Jakarta Sans Variable (UI and body), JetBrains Mono Variable with tabular numbers (scores, timers, SPD, countdown). Use `@fontsource-variable/plus-jakarta-sans` and `@fontsource-variable/jetbrains-mono`, so the fonts work offline. Body 17/1.55 (`.flow-body`), questions 19 px weight 650 (`.flow-q`), card titles 24 px (30 px ≥ 640 px wide) weight 700. This replaces Bricolage Grotesque and Atkinson Hyperlegible.

**Components to port:** `.card` (radius 1.25rem, layered `--shadow-card`, dark inset highlight), `.btn-3d` with tones ink/safe/crit/tech/hazard/violet/ghost (4 px lip, sinks 4 px on press, 52 px min height, 15 px weight 700, sentence case), `.tile-3d` answer tiles (3 px lip; selected = blue `#3B82F6` ring), `.verdict-ok` / `.verdict-no` strips inside a sticky bottom action bar, `surface-sticky` translucent bars, focus ring `3px rgba(59,130,246,.55)`.

**Sound:** port `sfx.ts` (tap, tick, correct, wrong, unlock, fanfare) with a global mute in Settings. Correct = marimba rising fifth; machine built = unlock; shift report = fanfare.

The motion springs (§5), wrappers (§6), mobile rules (§7) and Never List (§8) still apply. The AI chip keeps its own amber tint.

**Port decisions (slice 3R, 28 Nov 2026):**
- **Sticky bars are solid, no blur** (Bink's choice): STRATA's `surface-sticky` is 78% opacity + 18 px blur, which the Never List bans. FOUNDRY's header bar and bottom action bar use `--sticky-bg` = `--bg`, opaque, with a 1 px `--hairline` edge. STRATA's `.studio-bg` (radial gradients) and `.plate` grid are not ported.
- `--building` (not in the table above) = violet `--vi-600`, so it stays distinct from amber `--jammed`; state is still shown by the hammer icon + dashed border. `--locked` = `--n-300`. `--accent` = `--am-600`.
- Button and tile presses use STRATA's 70 ms CSS transition (face sinks into its box-shadow lip; the wrapper reserves the lip so nothing moves). This replaces the `tactilePress` spring for buttons and options. With reduced motion the press is a brightness dip, no movement.
- Button tones in use: Match = `hazard`, Submit / Play again / Export = `ink`, Continue after correct = `safe`, Skip / Home / Import / Repair = `ghost`. Confidence and theme pickers are `.tile-3d` segmented picks.
- FeedbackSheet = a `verdict-ok` (correct) or `verdict-no` (wrong) strip in a fixed bottom bar; skipped stays on `--surface`. The verdict icon uses `--em-600` / `--rd-600`.
- Sound: Settings → "Sounds" (default on) is stored as `meta` row `soundOn` (no schema change) and also mutes vibration. Taps sound on every button and link; correct/wrong play when the verdict opens. STRATA's "heart" sound is not ported.

## 1. Color tokens (semantic, both themes)

| Token | Light | Dark | Use |
|---|---|---|---|
| `--surface-canvas` | `#F6F4EF` | `#121417` | App background |
| `--surface-card` | `#FFFFFF` | `#1B1E23` | Cards, sheets |
| `--surface-elevated` | `#FFFFFF` | `#242830` | Popovers, active card |
| `--border` | `#E3DED3` | `#2E333B` | 1px structural borders |
| `--text-primary` | `#1A1C1F` | `#F1EFEA` | Body, headings |
| `--text-secondary` | `#5C6068` | `#A3A8B0` | Meta, captions |
| `--accent` (molten) | `#E8590C` | `#FF7A2E` | Primary action, Match button |
| `--accent-press` | `#B8460A` | `#C95A1C` | 3D button bottom edge |
| `--running` (teal) | `#0C8A7B` | `#2CC4B0` | Built / healthy machine, correct |
| `--running-press` | `#086B5F` | `#1E9284` | |
| `--jammed` (rust) | `#C2410C` | `#F0743A` | Needs maintenance |
| `--wrong` | `#D6336C` | `#F06595` | Incorrect answer |
| `--building` | `#B08900` | `#F2C94C` | Under construction |
| `--locked` | `#B9B4AA` | `#4A4F58` | Locked machine |
| `--sci-red` | `#D9480F` | `#FF8A5B` | Red science (NCERT 6–10) |
| `--sci-green` | `#2B8A3E` | `#69DB7C` | Green science (NCERT 11–12) |
| `--sci-blue` | `#1864AB` | `#74C0FC` | Blue science (PYQ-proven) |
| `--ai-chip-bg` | `#FFF4E0` | `#3A2E14` | "AI-written · verify" chip |
| `--on-color` | `#121417` | `#121417` | Text/icons on `--accent` and `--running` fills (added Phase 0) |

Contrast: all text ≥ 4.5:1 on its surface in both themes; check with Playwright + axe.
*Contrast notes (Phase 0, measured):* in light theme `--accent` (3.6:1), `--running` (4.3:1), `--building` (3.3:1), `--sci-red` and `--sci-green` (≈4.3:1) fail 4.5:1 as text on white, and white text on `--accent` is only 3.6:1. So state and science colours are used for **fills, icons, borders and bars only**, never as text colour; labels next to them use `--text-primary`/`--text-secondary`. Text on accent/running fills uses `--on-color` (≥ 4.3:1, and button labels are large text). `--locked` is a border/fill colour; the `Lock` icon itself uses `--text-secondary`. State is never shown by color alone: running = gear icon spinning, jammed = `AlertTriangle` + diagonal hatch, building = `Hammer` + dashed border, locked = `Lock`.

## 2. Type
- Display: **Bricolage Grotesque** 700 (headings, big numbers)
- Body: **Atkinson Hyperlegible** 400/700 (built for readability; long PYQ stems)
- Numbers: **JetBrains Mono** with `font-variant-numeric: tabular-nums` for score, timer, Rating, XP, countdown

| Token | Size / line height | Use |
|---|---|---|
| `--t-hero` | 40/44 | Projected score, countdown |
| `--t-h1` | 28/34 | Screen title |
| `--t-h2` | 22/28 | Card title |
| `--t-body` | 17/26 | PYQ stem, NCERT card |
| `--t-option` | 16/22 | Answer options |
| `--t-meta` | 13/18 | Source citations, year chips |
| `--t-button` | 19/24, 700 | Tactile button labels (≥ 18.66px bold = WCAG large text; added Phase 0) |

## 3. Spacing (4px grid)
`--s1 4` `--s2 8` `--s3 12` `--s4 16` `--s5 20` `--s6 24` `--s8 32` `--s12 48`.
Card padding `--s5` on phone and `--s6` on desktop. Gap between options `--s3`. Screen gutter `--s4` on phone; content max-width `640px` centered on desktop (Brilliant-style single column), Factory map full width.

## 4. Shape and depth
- Radius: cards `16px`, buttons `14px`, chips `999px`, machine nodes `12px`.
- Cards: `1px var(--border)` with **no shadow**. Elevated sheets get exactly one shadow: `0 8px 24px rgb(0 0 0 / .12)` light, `/ .4` dark.
- **Tactile 3D buttons (Duolingo):** `border-bottom: 4px solid var(--accent-press)`. On press, `translateY(2px)` and the bottom border goes to `2px`. Height `52px`, minimum width `44px`. The button sits in a fixed 52px wrapper; on press the face is 50px tall and moves down 2px, so the bottom edge stays put and nothing around it moves.
- Option buttons: `1px` border; on select, a `2px var(--accent)` border and `--surface-elevated` background. **Do not change size on select** (no layout shift).

## 5. Motion (`motion/react`)
```ts
export const tactilePress  = { type: 'spring', stiffness: 500, damping: 30, mass: 0.6 }; // buttons, options, chips
export const stageSlide    = { type: 'spring', stiffness: 300, damping: 32, mass: 1 };   // card → card, screen transitions
export const feedbackSheet = { type: 'spring', stiffness: 400, damping: 36, mass: 0.9 }; // correct/incorrect sheet
export const machineBuilt  = { type: 'spring', stiffness: 220, damping: 14, mass: 1 };   // the one big celebratory bounce
export const scoreTick     = { duration: 0.6, ease: [0.22, 1, 0.36, 1] };                 // number count-up
```
- Celebrations are earned and rare: Machine built, research unlocked, sectional test passed, Rocket launched (the biggest), streak milestone. A correct answer gets a short teal pulse plus haptic (`navigator.vibrate(15)`), no confetti.
- Running machines: their gear icon rotates slowly (8s per turn). Jammed ones stop.
- `prefers-reduced-motion` or the Settings toggle → every spring becomes `{ duration: 0.15 }` opacity fades; gears stay still.

## 6. Standard wrappers
- `<Screen title back>`: canvas background, safe-area padding, max-width rule.
- `<StageCard>`: the one card used for NCERT cards and PYQs. Header row: source chip (`--t-meta`) on the left, AI chip if any on the right. Body. Footer slot for the action.
- `<FeedbackSheet>`: a fixed bottom sheet that **overlays** the screen; content underneath never moves. Shows the verdict, marks (`+2`, `−0.67`, `0` in mono), PYQ year chip, explanation, Continue.
- `<Meter value max tone>`: XP, machine output, timer.
- ~~`<SampleChip>`~~: removed in Phase 3A (real content replaced the sample questions).
- `<ActionBar>`: fixed bottom bar on `--surface-canvas` with a 1px top border, holding a screen's primary actions in the thumb zone (Home: Match; Match: Skip + Submit; Results: Home + Play again). A reserved one-line hint sits above the buttons so text changes never move them. The FeedbackSheet overlays it. (Added Phase 2.)
- **The Run (Phase 3A).** Card items use `<StageCard>` with source "New card / Review / Review ahead / Try again · topic" and the AI chip (the check question is AI-written). The FeedbackSheet has no marks for cards; it shows a chip "NCERT Class 11, Ch 1, p. N" and the card text (Ore and retries: whole card; Maintenance: first sentence + a "Show card" pill). PYQ statements render in groups by marker (`1.` / `I.` / `A.`): marker in a mono column, lettered + numbered groups labelled "List I" / "List II"; a `quote` sits in an italic block on `--n-100` between the stem's lead-in and its question; match-code options (`A-3, B-1, …`) use the mono face. Buttons: Start shift = `hazard`; Results: Next run = `hazard`, End shift = `ghost`.
- `<MachineNode status>`: 72×72 on phone, 88×88 on desktop. Icon + 2-line title + output bar. The tile holds the icon and output bar; the 2-line title is an HTML label under it, clamped to 2 lines. Icons: locked `Lock`, available `Plus`, building `Hammer` + dashed border, built `Cog` (spinning), jammed `AlertTriangle` + hatch. The hatch is an SVG mask, not a CSS gradient.

## 7. Mobile rules
- Primary actions sit in the bottom 1/3 (thumb zone). The Match button is fixed at the bottom on Home.
- Touch targets ≥ 44×44 px. Options are full-width.
- The PYQ stem scrolls inside `<StageCard>` only if over 60% of the viewport height; options stay visible.
- Factory map on phone: a vertical list of subjects with horizontal scroll of machines inside each, not a giant pan/zoom canvas. Desktop: a grid with `requires` **belts** drawn as 2px lines (SVG, text never inside SVG). Belts animate (dashes move) while the input is running and stop when it's jammed. Starved downstream machines drop to 50% opacity, plus a `Unplug` icon. The 50% applies to the machine tile (icon, bar, border); its text label and the `Unplug` badge stay at full contrast.

## 8. Never List
- No purple/indigo gradients; no gradients on surfaces at all
- No emoji as icons (Lucide only)
- No glassmorphism or blur backgrounds
- No feedback banners that push content (overlay sheets only)
- No text inside SVG that can overflow (use HTML labels)
- No generic hero cards or stock illustrations
- No reading screen over 90 words
- No unsourced fact without the AI chip
- No progress shown only by color
- No modal that blocks the WIP rule being explained (the "Finish one first" sheet must list the 3 machines with buttons)
