// Card and topic states (PRD "Card and topic states"). Pure: every function takes `now`.
import type { CardState, CardStatus, Confidence } from '../db/types';
import type { NcertCard } from './content';
import { gradeFor, newFsrsCard, review } from './fsrs';
import { istDate } from './time';

export const MAX_CORRECT_DAYS = 10;
export const HARDENED_MIN_INTERVAL_DAYS = 7;
export const BUILT_SHARE = 0.8;

const RANK: Record<CardStatus, number> = { ore: 0, assembled: 1, running: 2, hardened: 3 };
export const statusRank = (s: CardStatus) => RANK[s];

/** ore (never right) → assembled (right once) → running (right on 2 IST days) → hardened (3+ days and interval ≥ 7 days). */
export function statusFor(correctDays: string[], scheduledDays: number): CardStatus {
  const d = correctDays.length;
  if (d >= 3 && scheduledDays >= HARDENED_MIN_INTERVAL_DAYS) return 'hardened';
  if (d >= 2) return 'running';
  if (d >= 1) return 'assembled';
  return 'ore';
}

/** Applies one answer to a card (new or existing) and returns the next stored state. */
export function answerCard(prev: CardState | undefined, card: NcertCard, a: { correct: boolean; confidence: Confidence | null; now: number }): CardState {
  const today = istDate(a.now);
  const fsrs = review(prev?.fsrs ?? newFsrsCard(a.now), gradeFor(a.correct, a.confidence), a.now);
  let correctDays = prev?.correctDays ?? [];
  if (a.correct && !correctDays.includes(today)) correctDays = [...correctDays, today].slice(-MAX_CORRECT_DAYS);
  const wasRight = (prev?.correctDays.length ?? 0) > 0;
  return {
    cardId: card.id,
    topicId: card.topicId,
    fsrs,
    due: fsrs.due.getTime(),
    lastReview: a.now,
    status: statusFor(correctDays, fsrs.scheduled_days),
    correctDays,
    lapses: (prev?.lapses ?? 0) + (!a.correct && wasRight ? 1 : 0),
    lastConfidence: a.confidence,
    introducedOn: prev?.introducedOn ?? today,
  };
}

/** A topic machine is built when ≥ 80% of its (non-retired) cards are running or better. */
export function isTopicBuilt(topicCards: NcertCard[], states: Map<string, CardState>): boolean {
  const live = topicCards.filter((c) => !c.retired);
  if (live.length === 0) return false;
  const good = live.filter((c) => statusRank(states.get(c.id)?.status ?? 'ore') >= RANK.running).length;
  return good / live.length >= BUILT_SHARE;
}

/** New cards first shown on this IST day (counts toward the daily cap). */
export function newCardsOn(states: Iterable<CardState>, date: string): number {
  let n = 0;
  for (const s of states) if (s.introducedOn === date) n++;
  return n;
}
