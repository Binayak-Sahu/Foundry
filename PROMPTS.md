# PROMPTS.md — paste these into Claude Code, one per session

## Prompt 1 — Phase 0 (paste first, in a new empty repo `Foundry` with the 5 .md files in the root)

```
Read CLAUDE.md, DESIGN.md, PRD.md, DATA_MODEL.md and PLAN.md fully before doing anything.

Scope: PLAN.md Phase 0 only (shell + design sandbox).
- Scaffold Vite + React + TS exactly as CLAUDE.md "Stack" says, with base '/Foundry/'.
- vite-plugin-pwa with registerType 'prompt' and an in-app "Update available, reload" banner.
- Dexie database 'foundry' version 1 with every table and index from DATA_MODEL.md (empty).
- Settings screen with Export backup, Import backup, Repair app (clears caches + service worker, keeps IndexedDB).
- /design-system route showing every token, type style, button, option, FeedbackSheet, MachineNode (all 4 states), Meter and every spring from DESIGN.md, in light and dark, with a theme toggle and replay buttons.
- Add tests: backup round-trip (export → clear → import → identical).
- Add a GitHub Actions workflow (.github/workflows/deploy.yml) that runs the gates and deploys the base-path build to GitHub Pages on every push to main.

Do NOT: build Match, Factory, lessons or any content. Do not copy anything from STRATA except what CLAUDE.md allows.

Gates: typecheck, lint, test, build, build:pages + preview:pages with zero console errors, Playwright screenshots of /design-system at 390x844 and 1440x900 in light and dark. Look at the screenshots and fix anything that breaks DESIGN.md (layout shift, emoji, contrast, overflow).

Stop and ask me if: a dependency won't install, a DESIGN.md rule conflicts with another, or anything needs a website.

Finish with: commit "phase-0: shell + design sandbox", then the end-of-run report from CLAUDE.md (verdict, what changed, verified, not verified, what I must do).
```

## Prompt 2 — Before Phase 1 (do this yourself, not in Claude Code)
1. On your own PC browser, download UPSC CSE Prelims **GS Paper I** 2013–2025 and the official answer keys from upsc.gov.in.
2. Put them in `sources/pyq/` named `2019-gs1.pdf`, `2019-gs1-key.pdf`, and so on.
3. Check `.gitignore` contains `sources/`.

## Prompt 3 — Phase 1a
```
Read CLAUDE.md and PLAN.md. Scope: Phase 1a only. Write scripts/parse-pyq.ts that turns sources/pyq/*-gs1.pdf into public/content/pyq/<year>.json using the PYQ shape in DATA_MODEL.md (answer null, answerSource "missing" for now, topicIds []). Statement-style questions must keep their numbered statements separately. Write scripts/validate-content.ts and the manifest. Report the count per year; any year that isn't 100 must be listed with the question numbers that failed. Do not tag topics or add keys yet. Do not invent any text: if OCR is unclear, mark the question "needsReview": true. Gates as in CLAUDE.md. Commit "phase-1a: pyq parser", then report.
```

## Prompt 2S — Phase 2 on sample questions (use while PYQ PDFs aren't in yet)
```
Read CLAUDE.md, DESIGN.md, PRD.md, DATA_MODEL.md and PLAN.md. Scope: PLAN.md Phase 2 (Match) only, using SAMPLE questions because Phase 1 (real PYQs) hasn't run yet.

Sample data rules (strict):
- Create public/content/sample/pyq-sample.json with 25 questions in the exact PYQ shape from DATA_MODEL.md. IDs: sample-q01 … sample-q25. Each has origin: "sample", answerSource: "sample", year: null.
- Sample questions must contain NO real facts. Use obvious placeholders that still look like UPSC formats, e.g. "Consider the following statements about Sample Topic A: 1. Sample statement one. 2. Sample statement two. Which of the statements given above is/are correct?" with options "1 only / 2 only / Both 1 and 2 / Neither 1 nor 2". Include all UPSC formats: plain MCQ, 2-statement, 3-statement ("How many of the above are correct?"), match-the-pairs, and assertion–reason. Make 5 of them long (stems over 80 words) to test layout.
- Show a "SAMPLE DATA" chip on every sample question and on the Home screen.
- Attempts and Rating from sample questions are saved normally, but every record keeps the sample- ID, so a later migration can remove them. Add engine/sample.ts with isSample(id) and a tested clearSampleProgress() that deletes only sample- attempts and resets Rating to 1000 if all its history came from samples. Do not call it yet.

Build:
- engine/scoring.ts (+2 / -2/3 / 0 for skip), engine/rating.ts (Elo-style, K=24, question difficulty default 1000), with unit tests.
- Match screen: 5 questions, options + Skip, confidence tag (Sure / 50-50 / Guess) required before Submit, FeedbackSheet (overlay, no layout shift), results with net score, Rating change, calibration for the match, XP.
- Home: countdown to 23 May 2027 (IST), big Match button in the thumb zone, Rating, today's XP.

Do NOT: build the Factory map, lessons, PYQ parsing or anything from later phases. Do not change the Dexie schema unless needed. If you must, add version 2 with a migration and a test.

Gates: typecheck, lint, test, build, build:pages + preview:pages with zero console errors, Playwright screenshots of Home, a Match question (short and long stem), the FeedbackSheet and Results at 390x844 and 1440x900 in light and dark. Look at them and fix layout problems.

Stop and ask me if: anything conflicts with DESIGN.md or DATA_MODEL.md.

Finish with: commit "phase-2: match on sample data", then the end-of-run report from CLAUDE.md.
```

## Getting real PYQs in without a computer
Download the GS Paper I PDFs and answer keys on your phone from upsc.gov.in, then attach them in the Claude chat. That chat session parses them and commits only the extracted JSON. The PDFs never go into the repo. (A Claude Code web session can't see a gitignored `sources/` folder, so this is the route for PDFs anyway.)

## Prompt 3R — Restyle to STRATA (next session)
```
Read CLAUDE.md, DESIGN.md (especially §0), and reference/strata/README.md. Scope: PLAN.md slice 3R only.
- Port STRATA's design from reference/strata/globals.css into FOUNDRY's CSS variables and plain CSS (no Tailwind): both themes, neutral and tint ramps, .card, .btn-3d with all tones, .tile-3d, verdict strips, sticky bars, focus ring, type sizes. Install @fontsource-variable/plus-jakarta-sans and @fontsource-variable/jetbrains-mono and switch fonts.
- Port reference/strata/sfx.ts into src/ui/sfx.ts with a global mute toggle in Settings (default on). Wire: tap on buttons, correct/wrong on answer feedback.
- Restyle existing screens (Home, Match, Results, Settings, /design-system) to use these components. /design-system must show every tone, tile states, verdict strips and a sound test row.
Do NOT: change any engine logic, Dexie schema, saved data, or content files. Do not add features.
Gates: as CLAUDE.md, with screenshots of every existing screen at 390x844 and 1440x900 in both themes; contrast must stay AA.
Stop and ask if: a STRATA value conflicts with the DESIGN.md Never List.
Finish: commit "phase-3r: strata design", then the end-of-run report.
```

## Prompt 3A — Real content + the Run loop
```
Read CLAUDE.md, PRD.md ("v2 core loop" section first), DATA_MODEL.md ("Real content" and "Card progress"), DESIGN.md. Scope: PLAN.md slice 3A only.
- Load public/content/pyq/2026.json, cards/polity.json, topics.json, manifest.json. Render statements numbered 1./I./A., the optional italic `quote`, and match-the-list options cleanly.
- First load with real content: run clearSampleProgress() once (new Dexie version + migration + test), drop sample questions from every pool, remove the SAMPLE DATA chip.
- Build the Run exactly as PRD "The Run": 10 items mixing Maintenance (due FSRS cards, max 5), Ore (check question first, then the card text as the reveal with "NCERT Class 11, Ch 1, p. N" and the "AI-written · verify" chip on the question), and 1–2 scored PYQs with +2/−0.67/0 marks. Confidence tag on every item. A card answered wrong returns once later in the same Run with reshuffled options.
- Card states ore → assembled → running → hardened per PRD; FSRS via ts-fsrs (Again for wrong, Good for right, Hard for right-but-Guess). Topic WIP limit 3 (only topics whose `requires` are built can start). Daily new-card cap 50 (Settings 20–100); after the cap, Runs are Overtime (PYQ + review-ahead).
- Home: big "Start shift" button, today's new cards (x/50), due count, countdown, Rating. Results after each Run: right/wrong list, cards assembled, Rating change, "Next run" and "End shift".
- Keep Match code only if the Run reuses it; delete dead UI.
Do NOT: edit public/content, build the factory map, research or rocket.
Tests: Run composition, in-run relearning, state transitions across fake IST days, cap/Overtime switch, migration.
Gates: as CLAUDE.md. Play 3 full Runs in Playwright at 390x844 and check a 4-statement PYQ, a match-the-list PYQ, a card reveal, and Results in both themes.
Finish: commit "phase-3a: run loop on real content", then the end-of-run report.
```
