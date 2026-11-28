import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { describe, expect, it } from 'vitest';
import { createEmptyCard } from 'ts-fsrs';
import { FoundryDB, SCHEMA_VERSION } from './dexie';
import { SCHEMA_V1 } from './migrations';
import { syncContent } from './contentSync';

// DATA_MODEL.md "User state" table — the source of truth (unchanged in v2: only stored shapes grew).
const expected: Record<string, { pk: string; indexes: string[] }> = {
  settings: { pk: 'id', indexes: [] },
  machines: { pk: 'topicId', indexes: ['status'] },
  cardStates: { pk: 'cardId', indexes: ['due', 'topicId'] },
  attempts: { pk: 'id', indexes: ['pyqId', 'at', 'mode'] },
  lessonProgress: { pk: 'topicId', indexes: [] },
  testRuns: { pk: 'id', indexes: ['kind', 'subject', 'at'] },
  science: { pk: 'date', indexes: [] },
  wallet: { pk: 'id', indexes: [] },
  research: { pk: 'nodeId', indexes: [] },
  modules: { pk: 'id', indexes: ['subject'] },
  rating: { pk: 'id', indexes: [] },
  daily: { pk: 'date', indexes: [] },
  meta: { pk: 'key', indexes: [] },
};

describe('schema', () => {
  it('has exactly the tables, keys and indexes from DATA_MODEL.md', async () => {
    const db = new FoundryDB('foundry-schema-test');
    await db.open();
    expect(db.verno).toBe(2);
    expect(SCHEMA_VERSION).toBe(2);
    const actual = Object.fromEntries(
      db.tables.map((t) => [t.name, { pk: t.schema.primKey.name, indexes: t.schema.indexes.map((i) => i.name).sort() }]),
    );
    expect(actual).toEqual(Object.fromEntries(Object.entries(expected).map(([k, v]) => [k, { ...v, indexes: [...v.indexes].sort() }])));
    expect(db.attempts.schema.primKey.auto).toBe(true);
    expect(db.testRuns.schema.primKey.auto).toBe(true);
    expect((await db.meta.get('schemaVersion'))?.value).toBe(2);
    await db.delete();
  });
});

/** Opens the database exactly as the shipped v1 app did and seeds it. */
async function seedV1(name: string) {
  const v1 = new Dexie(name);
  v1.version(1).stores(SCHEMA_V1);
  await v1.open();
  const fsrs = createEmptyCard(new Date('2026-11-20T00:00:00Z'));
  await v1.table('meta').bulkPut([{ key: 'schemaVersion', value: 1 }, { key: 'installedAt', value: 7 }]);
  await v1.table('settings').put({ id: 'me', targetScore: 120, dailyGoalXp: 80, theme: 'light', reducedMotion: true });
  await v1.table('cardStates').put({ cardId: 'ncert-11-ica-ch01-c001', topicId: 'polity.constitution-functions', fsrs, due: 5, lastReview: Date.parse('2026-11-20T09:00:00+05:30') });
  await v1.table('attempts').bulkAdd([
    { pyqId: 'sample-q01', chosen: 1, confidence: 'sure', correct: true, marks: 2, ms: 1000, at: 1, mode: 'match' },
    { pyqId: 'sample-q02', chosen: 0, confidence: 'guess', correct: false, marks: -0.6667, ms: 1000, at: 2, mode: 'match' },
  ]);
  await v1.table('rating').put({ id: 'me', value: 1003.5, history: [{ at: 1, value: 1012 }, { at: 2, value: 1003.5 }] });
  await v1.table('daily').put({ date: '2026-11-28', xp: 22, streak: 2, freezesUsedThisMonth: 0 });
  await v1.table('machines').put({ topicId: 'polity.constitution-functions', status: 'building', startedAt: 3 });
  v1.close();
}

describe('v1 → v2 migration', () => {
  it('adds card-progress and cap fields, clears sample progress, keeps everything else', async () => {
    const name = 'foundry-migrate-1';
    await seedV1(name);
    const db = new FoundryDB(name);
    await db.open();
    expect(db.verno).toBe(2);
    expect(await db.settings.get('me')).toEqual({ id: 'me', targetScore: 120, dailyGoalXp: 80, theme: 'light', reducedMotion: true, dailyNewCards: 50 });
    const cs = await db.cardStates.get('ncert-11-ica-ch01-c001');
    expect(cs).toMatchObject({ topicId: 'polity.constitution-functions', due: 5, status: 'ore', correctDays: [], lapses: 0, lastConfidence: null, introducedOn: '2026-11-20' });
    expect(cs?.fsrs.due).toBeInstanceOf(Date);
    expect(await db.attempts.count()).toBe(0); // only sample attempts existed
    expect(await db.rating.get('me')).toEqual({ id: 'me', value: 1000, history: [] });
    expect(await db.daily.get('2026-11-28')).toEqual({ date: '2026-11-28', xp: 22, streak: 2, freezesUsedThisMonth: 0 }); // XP kept
    expect(await db.machines.get('polity.constitution-functions')).toEqual({ topicId: 'polity.constitution-functions', status: 'building', startedAt: 3 });
    expect((await db.meta.get('schemaVersion'))?.value).toBe(2);
    expect((await db.meta.get('installedAt'))?.value).toBe(7);
    await db.delete();
  });

  it('keeps real attempts and a Rating earned on them', async () => {
    const name = 'foundry-migrate-2';
    await seedV1(name);
    const v1 = new Dexie(name);
    v1.version(1).stores(SCHEMA_V1);
    await v1.open();
    await v1.table('attempts').add({ pyqId: 'pyq-2026-gs1-q080', chosen: 1, confidence: 'sure', correct: true, marks: 2, ms: 1, at: 3, mode: 'match' });
    v1.close();
    const db = new FoundryDB(name);
    await db.open();
    expect((await db.attempts.toArray()).map((a) => a.pyqId)).toEqual(['pyq-2026-gs1-q080']);
    expect((await db.rating.get('me'))?.value).toBe(1003.5);
    await db.delete();
  });
});

describe('syncContent (first real content load)', () => {
  it('clears sample progress once, records the content version, never lowers it', async () => {
    const db = new FoundryDB('foundry-sync-1');
    await db.open();
    await db.attempts.add({ pyqId: 'sample-q09', chosen: 0, confidence: 'sure', correct: true, marks: 2, ms: 1, at: 1, mode: 'match' });
    await db.rating.put({ id: 'me', value: 1012, history: [{ at: 1, value: 1012 }] });
    expect(await syncContent(db, 1)).toEqual({ clearedSample: true });
    expect(await db.attempts.count()).toBe(0);
    expect((await db.meta.get('lastContentVersion'))?.value).toBe(1);
    // Second load: nothing cleared, even if a (hypothetical) sample row appeared.
    await db.attempts.add({ pyqId: 'sample-q09', chosen: 0, confidence: 'sure', correct: true, marks: 2, ms: 1, at: 2, mode: 'match' });
    expect(await syncContent(db, 1)).toEqual({ clearedSample: false });
    expect(await db.attempts.count()).toBe(1);
    await syncContent(db, 3);
    await syncContent(db, 2);
    expect((await db.meta.get('lastContentVersion'))?.value).toBe(3);
    await db.delete();
  });
});
