# PRD.md — FOUNDRY v1

## The problem
Bink has 176 days (28 Nov 2026 → 23 May 2027) and a full-time job. He gets hooked by games and loses interest in plain study plans. His self-assessment: he starts fast, doesn't finish, has little patience for long reading, rushes, and is overconfident under pressure ("Am I right, or just loud?"). FOUNDRY puts Prelims prep inside the mechanics that actually hook him.

## v3 fix: teach first (28 Nov 2026, evening). Supersedes the "question-first" Ore rule below
Bink tried v2 and couldn't answer 90% of the questions: with zero background, a pretest is a coin toss, and padding Runs with cold PYQs from every subject made it an exam, not learning. Now:
- **New card = Learn screen first** (the card text, "Got it"), then **one** question that checks only that card. No confidence tag on new cards.
- **Cards are taught in chapter order**, one topic at a time (no interleaving on first exposure).
- **The next topic opens as soon as the current one is fully read** (same day). "Built" (right on 2 different days) still drives the factory.
- **PYQs appear only for topics already built**, at most 2 per Run, as a boss for what you learned. Runs are never padded with PYQs; a short Run is fine.
- Reviews (Maintenance) stay question-first: by then, you have learned the card.

## v2 core loop: question-first (28 Nov 2026, supersedes J2 Match and J3 lessons)

Bink is a complete beginner who will not read books. Every bit of knowledge enters through a question. Evidence behind this design:
- **Practice testing + spaced practice** are the two highest-utility learning techniques (Dunlosky et al., 2013, *Psychological Science in the Public Interest*); rereading and highlighting are low-utility.
- **Pretesting effect:** guessing before learning, even wrongly, improves later recall, *if the answer follows immediately* (Kornell, Hays & Bjork 2009; Richland, Kornell & Kao 2009; Grimaldi & Karpicke 2012 found the benefit vanishes after a delay).
- **Successive relearning:** get it right in a session, then right again in later spaced sessions (Rawson & Dunlosky).
- **Gamification** has a real but small effect; game fiction and social interaction help (Sailer & Homner 2020).

### The Run (the only learning mode)
A **Run** is 10 items, about 5–7 minutes. Items are interleaved:
- **Ore** (new): a card's check question from an active topic. Guess + confidence → the card's text appears immediately as the reveal, with its NCERT page → Continue.
- **Maintenance** (due): a card whose FSRS review is due. Same flow; the reveal is shorter (just the key line, with "Show card" to expand).
- **Quality control**: a real PYQ. Guess + confidence → correct answer, +2/−0.67/0 marks, year and source. If the PYQ has linked cards, show them as the reveal.

Mix per Run: due Maintenance first (up to 5), then Ore from up to 3 active topics (WIP 3), then 1–2 PYQs (scored ones only, preferring topics already built). If nothing is due, Ore fills the gap.

**In-run relearning:** a card answered wrong comes back once more later in the same Run, with options reshuffled. Right on that retry = "assembled".

### Card and topic states (replaces "build at 80%")
- Card: `ore` (never seen) → `assembled` (correct once) → `running` (correct on 2 different IST days) → `hardened` (correct on 3+ different days, FSRS interval ≥ 7 days).
- Topic machine: **built** when ≥ 80% of its cards are `running` or better. **Jammed** when its mean FSRS retrievability is < 70%. This keeps the 80% rule and the factory, but "built" now means remembered across days, not just seen once.

### Shift structure (how long the app should hold you)
- Home's main button is **Start shift**. Runs chain automatically: after each Run's results, a 3-second countdown into the next, with a big **End shift** button.
- **Daily new-card cap**, default **50** (Settings: 20–100). This limit protects memory, not engagement: past it, new cards are forgotten faster than they are learned. After the cap, the app switches to **Overtime**: PYQ-only Runs and review-ahead.
- **Shift report** every 25 minutes, and when you end: cards assembled, machines built, SPD, mistakes to revisit.
- Shift-over guard (J9) still applies at 90 minutes.

### Honest time budget (estimate, tune from real data after week 1)
- New card ≈ 40 s (question, reveal, follow-up). 50 new a day ≈ 35 min.
- Reviews grow as the factory grows: roughly 2–3× the new-card count per day after a few weeks (≈ 30–60 min).
- PYQ practice ≈ 30–45 min.
- **Weekday target: about 2–2.5 hours. Weekend: 4–5 hours.** Beyond about 5 hours a day, extra time mostly goes to Overtime practice, with diminishing returns. Sleep is when new memories are replayed and consolidated, so late-night marathons work against the goal.

### Content coverage needed (rough)
NCERT core for Prelims GS is roughly 30–40 books. At ~25 cards per chapter, that is several thousand cards. At 50 a day, about 150 days, which just fits before 23 May 2027 if started in early December. PYQs: 2013–2026 ≈ 1,400 questions (2026 is in).

## Factorio is the spine: "the factory must grow"

Bink is most hooked by Factorio. Everything else is a supporting part. What actually makes Factorio addictive:

1. **Compounding.** What you build produces resources that let you build bigger. Growth feeds growth.
2. **Supply chains.** Raw ore becomes plates, plates become gears, gears become science. A downstream machine can only run as fast as its inputs.
3. **Throughput is the score.** Science per minute (SPM) is the one number players chase. Production graphs show it rising.
4. **The factory runs while you're away.** Automation keeps producing when you stop.
5. **Bottlenecks are always visible**, so there is always one obvious next fix.
6. **Research spends output on real power**: new machines, new tiers, modules, and finally the rocket.
7. **Pressure (biters)** attacks a neglected factory.
8. **It never ends.** After the rocket there is infinite research and a bigger base.

### How each one maps to UPSC
| Factorio | FOUNDRY | Why it's honest for learning |
|---|---|---|
| Ore → plates → gears | **NCERT cards (ore) → topic machines → subject chains.** Tier 2 machines take Tier 1 machines as inputs (`requires`). | Prerequisites are real: weak basics really do slow harder topics. |
| Throughput capped by inputs | A machine's output is capped by its **weakest input's health**. A jammed basic topic visibly starves everything downstream (the **cascade**). | It makes neglecting basics feel as bad as it actually is. |
| Science packs | Every running machine **produces science packs each day** = PYQ weight × recall health. Three colours: **Red** (NCERT 6–10 topics), **Green** (NCERT 11–12 topics), **Blue** (topics proven on PYQs at ≥ 70% accuracy). | Packs only come from what you actually remember. |
| SPM | **SPD, science per day**, the headline number on Home, plus **weekly growth %** ("Factory +6% this week"). | Growth rewards consistency, not cramming. |
| Factory runs while AFK | Packs accrue daily from retention, even on days you only review. | A maintenance day still counts as growth. |
| Biters | **Forgetting.** Recall decays (FSRS), machines jam below 70% and cascade downstream. | Spaced repetition, made visible. |
| Research tree | Spend packs to unlock **real features**: Statement-question trainer, Elimination drills, Subject Tier 2, Timed sectional tests, Current-affairs supply drops, Speed and Accuracy modules. | You earn tools by doing the work. |
| Modules | **Speed module** (average time per question under 72 s) and **Accuracy module** (calibration within ±10%), earned in Matches. They boost a subject's output. | They reward exam skills, not just knowledge. |
| Rocket launch | **Full 100-question GS-I mock at or above your target score.** That's the endgame, and it's repeatable. | Mirrors the real goal: Prelims day. |
| Infinite research | After the rocket: "Mega-base" goals (raise the target, cut time per question) and, after Prelims, Mains expansion. | The factory must grow. |

### Supporting mechanics
| Game | Deep hook | FOUNDRY use |
|---|---|---|
| **Brawl Stars** | 2–3 minute matches, losing costs little, a number moves every game. | **PYQ Match** (5 PYQs, ~6 min, real negative marking) is the quality-control line. It moves Rating, earns modules and proves topics into Blue science. |
| **Terraria** | Gated progress, but you choose the order. | Research tree branches: you choose which subject to push. |
| **Duolingo** | Daily goal, streak, tiny sessions. | Daily XP goal + streak (2 freezes/month). |
| **Brilliant** | Act before you read more. | NCERT cards ≤ 90 words, each followed by a check. |

## Rules taken from Bink's personality profile
- **Finish before starting (A: starts, doesn't finish):** WIP limit of **3 machines under construction**. A 4th can't be started until one is finished. Finishing pays a big reward.
- **Speed control (B: acts before thinking):** every PYQ answer needs a **confidence tag**: Sure / 50-50 / Guess. FOUNDRY tracks **calibration** ("When you say Sure, you're right 71% of the time"). This is the "Am I right, or just loud?" meter, and it's the real Prelims skill under negative marking.
- **Good enough beats perfect (C: perfectionism):** a machine counts as **built at 80%** card accuracy, not 100%.
- **Low patience (D):** no screen with more than 90 words of reading. Default sessions are 5–8 minutes. Long sessions are just chained Matches.

## Scope: v1 = GS Paper I, static sources only
Subjects: Polity, Modern History, Ancient & Medieval History + Art & Culture, Geography (Physical, Indian, World), Economy, Environment & Ecology, Science & Tech.

## User journeys and acceptance criteria

### J1. First open
1. Splash → "Exam in N days" (computed from 23 May 2027).
2. Bink sets his target score (default 110 / 200, editable) and his daily goal (Light 20 / Regular 40 / Serious 80 XP).
3. He lands on the Factory with all Tier 1 machines "available" and an empty Projected Score.

**Done when:** the countdown is correct in the IST timezone; settings survive a reload; nothing asks for an account.

### J2. Play a Match (core loop)
1. Tap **Match** (big primary button, always visible on Home).
2. Five PYQs (scored ones only, with an official key), weighted toward Bottleneck topics, with one random "wildcard".
3. For each: pick an option **or Skip**, then a confidence tag. Submit. A feedback sheet slides up: correct/incorrect, net marks (+2 / −0.66 / 0), the year it was asked, and an explanation (sourced NCERT card link, or an "AI-written · verify" chip).
4. Results: net score, Rating change (▲/▼), calibration for this match, XP.

**Done when:** negative marking is exactly +2 / −2/3 / 0; Rating and XP persist; a skipped question costs 0; questions without an official key never appear in a Match; the whole Match fits on a 390px screen with no scrolling inside a question card for ≥ 90% of PYQs.

### J3. Build a machine (NCERT lesson)
1. On the Factory, tap an available machine → it shows the source (e.g. "NCERT Class 11, Indian Constitution at Work, Ch 2, pp. 26–48"), its PYQ weight ("asked ~3.1×/year"), and **Start building**.
2. If 3 are already under construction → a sheet says "Finish one first" and lists those 3. No override.
3. Lesson player: card (≤ 90 words, page cited) → check question → next. Progress bar shows parts installed.
4. At ≥ 80% check accuracy → **Machine built** animation; its cards enter the review queue; Projected Score goes up.

**Done when:** the WIP limit can't be bypassed (deep link, back button, reload); leaving mid-lesson resumes at the same card; every card shows its page.

### J4. Maintenance (reviews) and the cascade
1. Built machines lose health as FSRS retrievability drops. They show a "jammed" state below 70%.
2. **Cascade:** a machine's output is capped by its weakest input (`requires`). A jammed Tier 1 machine dims every machine downstream, and the belts between them show it.
3. Home shows "**N machines need maintenance, M starved downstream**" → a review session of due cards (≤ 20 per session), most-upstream first.
4. Reviewing restores health, and downstream output, SPD and the score go back up immediately.

**Done when:** due counts match `ts-fsrs`; the cascade cap is unit-tested in `engine/throughput.ts`; a jammed machine is visibly different in both themes, not only by colour (icon + pattern too).

### J4b. Science and growth (the Factorio core)
1. At day rollover (IST), each running machine adds science packs: `packs_t = round(10 × w_t × output_t)`, in its tier colour (Red / Green / Blue).
2. A topic becomes **Blue-capable** after ≥ 10 scored PYQ attempts on it at ≥ 70% accuracy.
3. Home headline: **SPD** (science per day, 7-day average) and **weekly growth %**, plus a sparkline.
4. **Production screen** (like Factorio's P key): packs per day by colour, the top 5 producing machines, the top 5 starved machines.

**Done when:** a day with only reviews still produces packs; packs are never granted twice for the same day (idempotent by date); growth % handles a zero baseline ("New factory").

### J5. Bottleneck panel
Always shows the 3 topics where `PYQ weight × (1 − current accuracy)` is highest, each with one action button: Build, Maintain or Match on that topic.

**Done when:** the ranking is computed by `engine/projection.ts`, which has unit tests; tapping an action starts the correct mode.

### J6. Research tree
1. A Research screen shows nodes that cost packs, e.g. "Polity Tier 2: 300 Red + 100 Green", "Statement-question trainer: 200 Red", "Elimination drills: 150 Green + 50 Blue", "Timed sectional test: 100 Blue".
2. Every node unlocks a **real feature or tier**, never cosmetics. You choose the order (Terraria-style branching).
3. Subject Tier 2 needs both the packs **and** a passed **Sectional test**: 15 PYQs from that subject in 18 minutes, at net ≥ 50% of max, one attempt per 24 h.

**Done when:** pack balances can't go negative; unlocks persist; the sectional timer survives backgrounding (timestamp-based); the cooldown can't be skipped by reloading.

### J6b. Rocket launch (endgame)
1. Unlocked by research once every subject's Tier 1 is built.
2. A full mock: 100 scored PYQs, 120 minutes, real negative marking, mixed across subjects in roughly the real paper's proportions (from the tagged PYQ data).
3. Score ≥ target → **Rocket launched**: the biggest celebration in the app. The launch count is kept. Then **infinite research** opens: raise the target by 5, or cut average time per question.

**Done when:** a mock can be paused at most once (exam realism); the result is saved even if the app is closed mid-way.

### J7. Stats
Calibration chart (Sure / 50-50 / Guess → actual accuracy), accuracy by subject, Rating history, PYQ coverage by year.

### J8. Backup and repair
Settings → Export (JSON file), Import, Repair app.

**Done when:** export → clear site data → import restores everything (tested).

## Throughput and Projected Score (honest estimate)
- `health_t` = mean FSRS retrievability of the topic's cards (0 if not built)
- `output_t` = `min(health_t, min over inputs i of output_i)`: the supply-chain cap (cascade)
- `a_t` = 0.5 × recent PYQ accuracy on the topic + 0.5 × `output_t`
- `projected = Σ_topics  w_t × (2·a_t − (2/3)·(1 − a_t)) × attemptRate`
- `w_t` = average PYQs per year from that topic, 2013–2025 (from tagged PYQs)
- Shown as a range (±10%), labelled "Estimate". Not a prediction of cutoffs.

## Locked decisions (28 Nov 2026, reviewed by Bink: "keep everything")
Open questions resolved to their defaults:
- Match = **5** questions. WIP limit = **3**. Card limit = **90 words**. Built at **80%**.
- Phone factory map = **list of subjects with sideways-scrolling machines** (DESIGN.md §7). Desktop gets the belt grid.
- Home headline = **SPD + weekly growth %**, with Projected Score beside it.
- Sectional tests keep plain Factorio "research" naming (no boss drama). Win bar **net ≥ 50%**.
- Rocket mock count is not limited: launch whenever you score at or above target.
- Social/share image, CSAT and current affairs stay in "Later".
- Visual identity kept as in DESIGN.md (Bink's call, 28 Nov).

### J9. Shift-over guard
After **90 minutes** of continuous active use (no gap > 10 min), a "Shift over" sheet shows what that shift produced (packs, machines repaired, Matches). Buttons: **End shift** / **One more shift**. It shows once per shift and never blocks.
**Done when:** the timer is timestamp-based and survives backgrounding; dismissing it starts a new 90-minute shift.

### J10. Growth target with a rest week
Each week's growth target = **+10%** over the last week's SPD (capped at a daily maximum set in Settings). **Every 4th week is a maintenance week:** no growth target and no growth % shown, only reviews. The streak still counts.
**Done when:** week boundaries use IST Mondays; a maintenance week can't produce a "missed target" message.

## Not in v1
- Current affairs (needs monthly compilations; planned as v1.1 "Supply drops")
- CSAT Paper II
- Mains / answer writing
- Accounts, cloud sync, friends leaderboard (v1.2 via Supabase if wanted)
- Any content not from `sources/`
- Android APK (PWA install is enough)
