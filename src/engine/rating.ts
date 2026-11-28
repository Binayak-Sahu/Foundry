// Elo-style Rating (PLAN.md Phase 2): K = 24, question difficulty defaults to 1000.
import type { Outcome } from './scoring';

export const K = 24;
export const START_RATING = 1000;
export const DEFAULT_DIFFICULTY = 1000;

export function expected(rating: number, difficulty: number): number {
  return 1 / (1 + 10 ** ((difficulty - rating) / 400));
}

/**
 * Result S is the question's marks mapped linearly onto 0..1: +2 → 1, −2/3 → 0, skip (0) → 0.25.
 * So a skip counts the same as a blind guess on a 4-option question (expected net 0),
 * which keeps Rating honest under negative marking: skipping is neither rewarded nor punished
 * compared with guessing.
 */
export function resultScore(o: Outcome): number {
  return o === 'correct' ? 1 : o === 'wrong' ? 0 : 0.25;
}

export function updateRating(rating: number, o: Outcome, difficulty = DEFAULT_DIFFICULTY): number {
  const next = rating + K * (resultScore(o) - expected(rating, difficulty));
  return Math.round(next * 100) / 100;
}
