// Stored shapes — DATA_MODEL.md "User state". Changing any of these needs a new db.version(n).
import type { Card as FsrsCard } from 'ts-fsrs';

export type Settings = {
  id: 'me';
  targetScore: number;
  dailyGoalXp: 20 | 40 | 80;
  theme: 'system' | 'light' | 'dark';
  reducedMotion: boolean;
  /** Daily new-card cap, 20–100 (v2; default 50). */
  dailyNewCards: number;
};

export type MachineStatus = 'locked' | 'available' | 'building' | 'built';
export type Machine = { topicId: string; status: MachineStatus; startedAt?: number; builtAt?: number };

export type Confidence = 'sure' | 'fifty' | 'guess';

/** v2 (PRD "Card and topic states"). A missing row means 'ore' and never seen. */
export type CardStatus = 'ore' | 'assembled' | 'running' | 'hardened';
export type CardState = {
  cardId: string;
  topicId: string;
  fsrs: FsrsCard;
  due: number;
  lastReview?: number;
  status: CardStatus;
  correctDays: string[]; // distinct IST dates with a correct answer, newest last, max 10
  lapses: number;
  lastConfidence: Confidence | null;
  introducedOn: string; // IST date the card was first shown (counts toward the daily new-card cap)
};
export type Attempt = {
  id?: number;
  pyqId: string;
  chosen: number | null; // null = skipped
  confidence: Confidence | null;
  correct: boolean | null;
  marks: 2 | -0.6667 | 0;
  ms: number;
  at: number;
  mode: 'match' | 'run' | 'sectional' | 'rocket' | 'drill'; // 'run' added in v2 (PYQ inside a Run)
};

export type LessonProgress = { topicId: string; cardIndex: number; correct: number; seen: number; updatedAt: number };
export type TestRun = {
  id?: number;
  kind: 'sectional' | 'rocket';
  subject?: string;
  startedAt: number;
  endsAt: number;
  pausedOnce: boolean;
  net: number;
  won: boolean;
  at: number;
};
export type Packs = { red: number; green: number; blue: number };
export type ScienceDay = { date: string; produced: Packs; byTopic: Record<string, Packs> };
export type Wallet = { id: 'me' } & Packs;
export type ResearchUnlock = { nodeId: string; unlockedAt: number; cost: Packs };
export type Module = { id: string; kind: 'speed' | 'accuracy'; subject: string | null; earnedAt: number };
export type Rating = { id: 'me'; value: number; history: { at: number; value: number }[] };
export type Daily = { date: string; xp: number; streak: number; freezesUsedThisMonth: number };
export type Meta = { key: string; value: unknown };
