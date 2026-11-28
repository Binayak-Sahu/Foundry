# PLAN.md — FOUNDRY build phases

**Time box:** Phases 0–3 should be done by **15 Dec 2026**. After that, Bink should spend more time studying in FOUNDRY than building it. Phases 4–7 ship alongside study, at most one slice every 2–3 days.

Each phase = one Claude Code session → gates → screenshots at 390x844 and 1440x900 in light and dark → commit → `/clear`.

---

## Re-plan, 28 Nov 2026 (supersedes the order below; finished phases stay as history)
Done: Phase 0 (shell), Phase 2 (Match on sample data). Real content is now in the repo (2026 PYQs + Polity chapter 1 cards), so Phase 1 (PDF parsing in Claude Code) is **cancelled**; content arrives from the chat.

| Order | Slice | What Bink sees after it |
|---|---|---|
| **3R** | Restyle to STRATA (DESIGN.md §0): fonts, themes, `.card`, `.btn-3d`, `.tile-3d`, verdict strips, sounds; update `/design-system`. No new features. | The app looks and sounds like STRATA. |
| **3A** (done 28 Nov) | Real content + the Run loop (PRD "v2 core loop"): load pyq/cards/topics, sample cleanup, Ore/Maintenance/QC items, reveal after guess, in-run relearning, card states, FSRS (`ts-fsrs`), WIP 3, daily new cap 50. Home: **Start shift**. | You learn Polity chapter 1 by answering questions, and real 2026 PYQs appear. |
| **3B** | Factory v1: subjects → machines with states (ore/building/built/jammed), belts between `requires`, science packs per day + SPD + growth %, Bottleneck panel. | Your first machines appear and the factory starts to grow. |
| **3C** | Shift polish: auto-chaining Runs, 25-minute shift report, Overtime mode, shift-over guard, streak with freezes. | Long sessions flow like a game. |
| 4 | Research tree, sectional tests, modules. | — |
| 5 | Rocket (full 100-question mock: 2026 paper first), stats, calibration chart. | — |

Content (in the chat, in parallel): Polity chapters 2–10 next, then more PYQ years, then other subjects. One NCERT book at a time.

## Phase 0 — Shell + design sandbox
- New repo `Foundry`. Vite + React + TS, vite-plugin-pwa (prompt), Dexie v1 schema (all tables from DATA_MODEL.md, empty), base path build, update banner, Repair app, Export/Import.
- `/design-system` route: color tokens (both themes), type scale, 3D button press, option select, FeedbackSheet, MachineNode in all 4 states, Meter, every spring with a replay button.
- **Check in browser:** `/design-system` at both viewports and in both themes; install as PWA on phone; Repair app keeps a test row in IndexedDB.

## Phase 1 — PYQ pipeline (needs Bink's uploads)
**Before this phase Bink puts in `sources/pyq/`:** UPSC CSE Prelims GS Paper I PDFs, 2013–2025 (upsc.gov.in → Examination → Previous Question Papers), plus the official answer keys for each year.
- 1a: `scripts/parse-pyq.ts`. PDF → `public/content/pyq/<year>.json`. The validation report must show 100 questions per year; list any year that falls short.
- 1b: answer keys → `answer`, `answerSource`. Report how many per year are `missing`.
- 1c: AI topic tagging into `topics.json` IDs (`tagOrigin: "ai"`), plus `pyqWeight`. Bink spot-checks 20 random tags; the report prints them.
- **Check:** `npm run validate:content` prints counts per year, missing keys, untagged count.

## Phase 2 — Match (first usable day)
> **28 Nov change:** Bink has no computer for a few days, so Phase 2 runs **before** Phase 1 using a small **sample** question set (`public/content/sample/`). Samples are placeholders that test the engine and UI, not study material. When real PYQs arrive (Phase 1), sample progress is cleared by a one-time migration.
- `engine/scoring.ts` (+2 / −2/3 / 0), `engine/rating.ts` (Elo-style, K=24, question difficulty from historical accuracy or default 1000), tests.
- Match screen: 5 scored PYQs, options + Skip, confidence tag, FeedbackSheet, results with Rating change and calibration.
- Home: countdown to 23 May 2027, Match button, Rating, today's XP.
- **Check:** play 3 Matches on phone; the Rating persists after reload; a skip gives 0.

## Phase 3 — Factory map + throughput + science (the Factorio core)
- 3a: `engine/throughput.ts` (cascade cap), `engine/projection.ts`, `engine/wip.ts`, `engine/science.ts` (daily packs, idempotent by date), with tests.
- 3b: Factory screen: subjects → machines with belts drawn between `requires`; status from `machines`; Projected Score, **SPD** and **weekly growth %** at the top; Bottleneck panel (top 3, starved-downstream counts first).
- 3c: Home headline = SPD + growth sparkline; Production screen v1 (packs per day by colour).
- Until NCERT exists, `a_t` uses PYQ accuracy only. Label this "PYQ-only estimate".
- **Check:** after some Matches, the score and bottlenecks change and make sense; faking a jam on a Tier 1 topic dims its downstream machines.

## Phase 4 — NCERT pipeline + Lesson player
**Bink uploads to `sources/ncert/`:** Polity first (Class 9–10 Democratic Politics, Class 11 Indian Constitution at Work, Class 12 Politics in India since Independence).
- 4a: `parse-ncert.ts`. Chapters → cards (≤ 90 words, page number), mapped to topics. Polity only.
- 4b: check questions (`origin: "ai"`); Lesson player; WIP limit of 3; build at 80%.
- 4c: FSRS card states start when a machine is built.
- **Check:** build one machine fully on phone; a 4th "Start building" is blocked with the sheet.
- Then repeat 4a–4b per subject in later sessions (one subject per session).

## Phase 5 — Maintenance loop + daily goal
- Also: J9 Shift-over guard and J10 weekly growth target with the 4th-week maintenance week (PRD.md).
- Review queue (due cards ≤ 20 per session), jammed state at retrievability < 70%, XP, streak, 2 freezes per month, Home "N machines need maintenance".
- **Check:** fake the clock forward 10 days in a test; machines jam; reviewing fixes them.

## Phase 6 — Research tree + sectional tests + modules
- 6a: `research.json`, Research screen, wallet spending (can't go negative), unlocks persist.
- 6b: Sectional test (15 PYQs / 18 min, timestamp timer, 24 h cooldown) gating Subject Tier 2.
- 6c: Speed and Accuracy modules from Match data; installing one boosts a subject's output.

## Phase 6.5 — Rocket launch
- Full 100-question mock, 120 min, one pause, saved if closed mid-way. Launch celebration, launch count, infinite research (raise the target, cut time per question).

## Phase 7 — Production and stats
- Production screen v2 (like Factorio's P key): packs over time by colour, top producing and starved machines. Calibration chart, accuracy by subject, Rating history, PYQ coverage heatmap by year.

## Later (only if Phases 0–5 are being used daily)
- v1.1 **Supply drops:** monthly current-affairs packs from compilations Bink uploads
- v1.2 CSAT drills · friend leaderboard (Supabase) · weekly share card
