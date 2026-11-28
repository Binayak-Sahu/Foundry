import type { Confidence } from '../db/types';

export type CalibrationRow = { confidence: Confidence; answered: number; correct: number; accuracy: number | null };

/** For each confidence tag: how often you were right. Skips (null confidence) are ignored. */
export function calibration(items: { confidence: Confidence | null; correct: boolean | null }[]): CalibrationRow[] {
  return (['sure', 'fifty', 'guess'] as const).map((c) => {
    const rows = items.filter((i) => i.confidence === c && i.correct !== null);
    const correct = rows.filter((r) => r.correct).length;
    return { confidence: c, answered: rows.length, correct, accuracy: rows.length ? correct / rows.length : null };
  });
}

export const CONFIDENCE_LABEL: Record<Confidence, string> = { sure: 'Sure', fifty: '50-50', guess: 'Guess' };
