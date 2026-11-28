import type { FoundryDB } from '../../db/dexie';
import type { Attempt, Confidence, Daily, Rating } from '../../db/types';
import { marksFor, type Outcome } from '../../engine/scoring';
import { START_RATING, updateRating } from '../../engine/rating';
import { XP_PER_CORRECT, XP_RUN_COMPLETE } from '../../engine/xp';
import { istDate, previousIstDate } from '../../engine/time';

export async function addXp(db: FoundryDB, xp: number, now: number): Promise<Daily> {
  const date = istDate(now);
  const today = await db.daily.get(date);
  if (today) {
    const next = { ...today, xp: today.xp + xp };
    await db.daily.put(next);
    return next;
  }
  // Minimal streak until Phase 5 (freezes etc.): yesterday had XP → +1, else 1.
  const y = await db.daily.get(previousIstDate(date));
  const next: Daily = { date, xp, streak: y && y.xp > 0 ? y.streak + 1 : 1, freezesUsedThisMonth: y?.freezesUsedThisMonth ?? 0 };
  await db.daily.put(next);
  return next;
}

export async function getRating(db: FoundryDB): Promise<Rating> {
  return (await db.rating.get('me')) ?? { id: 'me', value: START_RATING, history: [] };
}

/** Saves one answered or skipped PYQ: attempt + Rating + XP, atomically. */
export async function recordAnswer(
  db: FoundryDB,
  a: { pyqId: string; chosen: number | null; confidence: Confidence | null; outcome: Outcome; ms: number; now: number; mode?: Attempt['mode'] },
): Promise<{ rating: number }> {
  return db.transaction('rw', db.attempts, db.rating, db.daily, async () => {
    await db.attempts.add({
      pyqId: a.pyqId,
      chosen: a.chosen,
      confidence: a.outcome === 'skipped' ? null : a.confidence,
      correct: a.outcome === 'skipped' ? null : a.outcome === 'correct',
      marks: marksFor(a.outcome),
      ms: a.ms,
      at: a.now,
      mode: a.mode ?? 'run',
    });
    const r = await getRating(db);
    const value = updateRating(r.value, a.outcome);
    await db.rating.put({ id: 'me', value, history: [...r.history, { at: a.now, value }] });
    if (a.outcome === 'correct') await addXp(db, XP_PER_CORRECT, a.now);
    return { rating: value };
  });
}

export async function recordRunComplete(db: FoundryDB, now: number): Promise<void> {
  await db.transaction('rw', db.daily, () => addXp(db, XP_RUN_COMPLETE, now));
}

export async function lastSeenMap(db: FoundryDB): Promise<Map<string, number>> {
  const m = new Map<string, number>();
  await db.attempts.each((a) => m.set(a.pyqId, Math.max(a.at, m.get(a.pyqId) ?? 0)));
  return m;
}
