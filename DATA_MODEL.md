# DATA_MODEL.md — FOUNDRY

Two kinds of data:
- **Content** (static, generated, read-only): JSON in `public/content/`, versioned by `contentVersion`.
- **User state** (precious): Dexie database `foundry`, schema version starts at **1**.

User state only ever refers to content by **permanent IDs**. Content can be regenerated; user state must never break.

---

## Content (static)

### ResearchNode — static research tree
```json
{ "id": "research.polity-tier2", "title": "Polity Tier 2", "cost": { "red": 300, "green": 100, "blue": 0 },
  "requires": ["research.statement-trainer"], "needsTest": "polity", "unlocks": { "tier": { "subject": "polity", "tier": 2 } } }
```
File: `public/content/research.json` (hand-authored, not generated; IDs permanent).

### Topic — a machine on the Factory map
A syllabus unit, such as "Fundamental Rights".
```json
{ "id": "polity.fundamental-rights", "subject": "polity", "tier": 1,
  "title": "Fundamental Rights", "requires": ["polity.making-of-constitution"],
  "sources": [{ "book": "Indian Constitution at Work", "class": 11, "chapter": 2, "pages": "26-48" }],
  "pyqWeight": 3.1, "retired": false }
```
File: `public/content/topics.json`. `pyqWeight` is computed by `scripts/` from tagged PYQs.

### Card — one NCERT lesson screen
```json
{ "id": "ncert-11-polity-ch02-c014", "topicId": "polity.fundamental-rights",
  "text": "≤ 90 words, close to NCERT wording",
  "source": { "book": "Indian Constitution at Work", "class": 11, "chapter": 2, "page": 31 },
  "check": { "prompt": "...", "options": ["...","...","..."], "answer": 1, "origin": "ai" },
  "origin": "ncert", "retired": false }
```
Files: `public/content/cards/<subject>.json`. A check question is AI-written from the card text, so `check.origin = "ai"`.

### PYQ — a real UPSC question
```json
{ "id": "pyq-2019-gs1-q037", "year": 2019, "paper": "GS1", "qNo": 37,
  "stem": "...", "statements": ["1. ...", "2. ..."], "options": ["...","...","...","..."],
  "answer": 2, "answerSource": "upsc-official",
  "topicIds": ["polity.fundamental-rights"], "tagOrigin": "ai",
  "explanation": { "text": "...", "origin": "ai", "cardIds": ["ncert-11-polity-ch02-c014"] },
  "retired": false }
```
Files: `public/content/pyq/<year>.json`. `answerSource: "missing"` → never scored.

### Manifest
`public/content/manifest.json` → `{ "contentVersion": 3, "counts": { "pyq": 1300, "cards": 2400, "topics": 140 }, "generatedAt": "..." }`. `validate:content` compares the counts with the previous manifest.

---

## User state (Dexie `foundry`, version 1)

| Table | Primary key | Indexes | What it is (plain English) |
|---|---|---|---|
| `settings` | `id` (always `"me"`) | — | Target score, daily goal, theme, reduced motion |
| `machines` | `topicId` | `status` | Your state for each topic: locked / available / building / built |
| `cardStates` | `cardId` | `due`, `topicId` | FSRS memory state per card |
| `attempts` | `++id` | `pyqId`, `at`, `mode` | Every PYQ you answered |
| `lessonProgress` | `topicId` | — | Where you stopped in a lesson |
| `testRuns` | `++id` | `kind`, `subject`, `at` | Every sectional test and Rocket (full mock) attempt |
| `science` | `date` (`YYYY-MM-DD`, IST) | — | Packs produced that day by colour; written once per day (idempotent) |
| `wallet` | `id` (`"me"`) | — | Current pack balance: red, green, blue |
| `research` | `nodeId` | — | Unlocked research nodes and when |
| `modules` | `id` | `subject` | Speed/Accuracy modules earned and where they're installed |
| `rating` | `id` (`"me"`) | — | Current Rating + history |
| `daily` | `date` (`YYYY-MM-DD`, IST) | — | XP earned per day, streak, freezes used |
| `meta` | `key` | — | `schemaVersion`, `lastContentVersion`, `installedAt` |

### Shapes
```ts
type Settings = { id: 'me'; targetScore: number; dailyGoalXp: 20|40|80; theme: 'system'|'light'|'dark'; reducedMotion: boolean };

type MachineStatus = 'locked'|'available'|'building'|'built';
type Machine = { topicId: string; status: MachineStatus; startedAt?: number; builtAt?: number };
// WIP rule (engine/wip.ts): count(status==='building') <= 3

type CardState = { cardId: string; topicId: string; fsrs: import('ts-fsrs').Card; due: number; lastReview?: number };

type Confidence = 'sure'|'fifty'|'guess';
type Attempt = { id?: number; pyqId: string; chosen: number|null /* null = skipped */; confidence: Confidence|null;
                 correct: boolean|null; marks: 2|-0.6667|0; ms: number; at: number; mode: 'match'|'sectional'|'rocket'|'drill' };

type LessonProgress = { topicId: string; cardIndex: number; correct: number; seen: number; updatedAt: number };
type TestRun = { id?: number; kind: 'sectional'|'rocket'; subject?: string; startedAt: number; endsAt: number; pausedOnce: boolean; net: number; won: boolean; at: number };
type Packs = { red: number; green: number; blue: number };
type ScienceDay = { date: string; produced: Packs; byTopic: Record<string, Packs> };  // never rewritten once set
type Wallet = { id: 'me' } & Packs;                                                  // spent only via engine/research.ts
type ResearchUnlock = { nodeId: string; unlockedAt: number; cost: Packs };
type Module = { id: string; kind: 'speed'|'accuracy'; subject: string|null; earnedAt: number };
type Rating = { id: 'me'; value: number /* starts 1000 */; history: { at: number; value: number }[] };
type Daily  = { date: string; xp: number; streak: number; freezesUsedThisMonth: number };
```

### Migration rules
1. Any shape change → `db.version(n+1).stores({...}).upgrade(tx => ...)` that converts old rows. Never drop a table that holds user data.
2. Each migration gets a test: seed v(n) data → open v(n+1) → assert nothing was lost.
3. A content ID that disappears from new content but has user state → keep the state, hide it in the UI, and log it in the run report.
4. `meta.lastContentVersion` < `manifest.contentVersion` → run `reconcileContent()`: new topics become `locked` or `available` by `requires`; existing statuses are never downgraded.

### Backup format
`foundry-backup-YYYY-MM-DD.json` → `{ "app": "foundry", "schemaVersion": 1, "exportedAt": "...", "tables": { "settings": [...], ... } }`. Import refuses a newer `schemaVersion` and migrates an older one.
