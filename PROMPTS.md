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
