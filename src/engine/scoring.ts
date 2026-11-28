// UPSC GS-I negative marking: +2 correct, −2/3 wrong, 0 skipped.
export const MARK_CORRECT = 2;
export const MARK_WRONG = -0.6667; // stored value (DATA_MODEL Attempt.marks); net totals use exact 2/3 below
export type Marks = 2 | -0.6667 | 0;

export type Outcome = 'correct' | 'wrong' | 'skipped';

export function outcomeOf(chosen: number | null, answer: number): Outcome {
  if (chosen === null) return 'skipped';
  return chosen === answer ? 'correct' : 'wrong';
}

export function marksFor(outcome: Outcome): Marks {
  return outcome === 'correct' ? MARK_CORRECT : outcome === 'wrong' ? MARK_WRONG : 0;
}

/** Exact net score from counts (avoids −0.6667 rounding drift), rounded to 2 dp for display. */
export function netScore(outcomes: Outcome[]): number {
  const c = outcomes.filter((o) => o === 'correct').length;
  const w = outcomes.filter((o) => o === 'wrong').length;
  return Math.round((2 * c - (2 / 3) * w) * 100) / 100;
}

/** "+2", "−0.67", "0" — with a real minus sign. */
export function formatMarks(n: number): string {
  if (n === 0) return '0';
  const s = Math.abs(n).toFixed(2).replace(/\.?0+$/, '');
  return n > 0 ? `+${s}` : `−${s}`;
}
