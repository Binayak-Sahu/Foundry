// Spaced repetition via ts-fsrs. Wrong = Again, right = Good, right but tagged Guess = Hard (PRD v2).
import { createEmptyCard, fsrs, generatorParameters, Rating, type Card as FsrsCard, type Grade } from 'ts-fsrs';
import type { Confidence } from '../db/types';

// No fuzz: schedules must be reproducible in tests and identical across devices.
const scheduler = fsrs(generatorParameters({ enable_fuzz: false }));

export function gradeFor(correct: boolean, confidence: Confidence | null): Grade {
  if (!correct) return Rating.Again;
  return confidence === 'guess' ? Rating.Hard : Rating.Good;
}

export function newFsrsCard(now: number): FsrsCard {
  return createEmptyCard(new Date(now));
}

/** Stored cards may come back from a JSON backup with ISO strings instead of Dates. */
export function reviveFsrs(c: FsrsCard): FsrsCard {
  const toDate = (v: unknown): Date | undefined =>
    v instanceof Date ? v : typeof v === 'string' || typeof v === 'number' ? new Date(v) : undefined;
  return { ...c, due: toDate(c.due) ?? new Date(0), last_review: toDate(c.last_review) };
}

export function review(card: FsrsCard, grade: Grade, now: number): FsrsCard {
  return scheduler.next(reviveFsrs(card), new Date(now), grade).card;
}

/** Probability of recall now (0..1). Used by 3B for machine health. */
export function retrievability(card: FsrsCard, now: number): number {
  return scheduler.get_retrievability(reviveFsrs(card), new Date(now), false);
}
