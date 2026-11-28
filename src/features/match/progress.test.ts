import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it } from 'vitest';
import { FoundryDB } from '../../db/dexie';
import { getRating, lastSeenMap, recordAnswer, recordMatchComplete } from './progress';
import { clearSampleProgress } from '../../engine/sample';

let n = 0;
const dbs: FoundryDB[] = [];
const fresh = () => { const d = new FoundryDB(`progress-test-${++n}`); dbs.push(d); return d; };
afterEach(async () => { for (const d of dbs.splice(0)) await d.delete(); });
const T = Date.parse('2026-11-28T10:00:00+05:30');

describe('recordAnswer', () => {
  it('saves attempt, moves Rating and adds XP only for correct', async () => {
    const db = fresh();
    await recordAnswer(db, { pyqId: 'sample-q01', chosen: 2, confidence: 'sure', outcome: 'correct', ms: 30000, now: T });
    await recordAnswer(db, { pyqId: 'sample-q02', chosen: null, confidence: 'guess', outcome: 'skipped', ms: 5000, now: T + 1 });
    const atts = await db.attempts.toArray();
    expect(atts.map((a) => [a.pyqId, a.marks, a.correct, a.confidence])).toEqual([
      ['sample-q01', 2, true, 'sure'],
      ['sample-q02', 0, null, null], // skip: costs 0, no confidence stored
    ]);
    const r = await getRating(db);
    expect(r.value).toBeCloseTo(1012 + 24 * (0.25 - 1 / (1 + 10 ** ((1000 - 1012) / 400))), 2);
    expect(r.history).toHaveLength(2);
    expect((await db.daily.get('2026-11-28'))?.xp).toBe(2);
    await recordMatchComplete(db, T + 2);
    expect((await db.daily.get('2026-11-28'))?.xp).toBe(12);
  });

  it('streak continues from yesterday, resets after a gap', async () => {
    const db = fresh();
    await db.daily.put({ date: '2026-11-27', xp: 20, streak: 4, freezesUsedThisMonth: 1 });
    await recordMatchComplete(db, T);
    expect(await db.daily.get('2026-11-28')).toEqual({ date: '2026-11-28', xp: 10, streak: 5, freezesUsedThisMonth: 1 });
    await recordMatchComplete(db, T + 3 * 86_400_000);
    expect((await db.daily.get('2026-12-01'))?.streak).toBe(1);
  });

  it('lastSeenMap keeps the latest time per question', async () => {
    const db = fresh();
    await recordAnswer(db, { pyqId: 'sample-q01', chosen: 0, confidence: 'sure', outcome: 'wrong', ms: 1, now: 5 });
    await recordAnswer(db, { pyqId: 'sample-q01', chosen: 0, confidence: 'sure', outcome: 'wrong', ms: 1, now: 9 });
    expect((await lastSeenMap(db)).get('sample-q01')).toBe(9);
  });
});

describe('clearSampleProgress', () => {
  it('deletes only sample- attempts and resets Rating when only samples were rated', async () => {
    const db = fresh();
    await recordAnswer(db, { pyqId: 'sample-q01', chosen: 0, confidence: 'sure', outcome: 'correct', ms: 1, now: T });
    await recordAnswer(db, { pyqId: 'sample-q02', chosen: 1, confidence: 'fifty', outcome: 'wrong', ms: 1, now: T + 1 });
    await db.daily.put({ date: '2026-11-28', xp: 12, streak: 1, freezesUsedThisMonth: 0 });
    const res = await clearSampleProgress(db);
    expect(res).toEqual({ deleted: 2, ratingReset: true });
    expect(await db.attempts.count()).toBe(0);
    expect(await db.rating.get('me')).toEqual({ id: 'me', value: 1000, history: [] });
    expect((await db.daily.get('2026-11-28'))?.xp).toBe(12); // XP untouched
  });

  it('keeps real attempts and leaves a mixed Rating alone', async () => {
    const db = fresh();
    await recordAnswer(db, { pyqId: 'sample-q01', chosen: 0, confidence: 'sure', outcome: 'correct', ms: 1, now: T });
    await recordAnswer(db, { pyqId: 'pyq-2019-gs1-q037', chosen: 0, confidence: 'sure', outcome: 'correct', ms: 1, now: T + 1 });
    const before = await getRating(db);
    const res = await clearSampleProgress(db);
    expect(res).toEqual({ deleted: 1, ratingReset: false });
    expect((await db.attempts.toArray()).map((a) => a.pyqId)).toEqual(['pyq-2019-gs1-q037']);
    expect(await db.rating.get('me')).toEqual(before);
  });

  it('is a no-op on an empty database', async () => {
    const db = fresh();
    expect(await clearSampleProgress(db)).toEqual({ deleted: 0, ratingReset: false });
    expect(await db.rating.count()).toBe(0);
  });
});
