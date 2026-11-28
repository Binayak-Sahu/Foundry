import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it } from 'vitest';
import { createEmptyCard } from 'ts-fsrs';
import { FoundryDB, TABLE_NAMES } from './dexie';
import { BackupError, backupFileName, exportBackup, importBackup } from './backup';

let n = 0;
const openDb = () => new FoundryDB(`foundry-test-${++n}`);
const dbs: FoundryDB[] = [];
afterEach(async () => {
  for (const d of dbs.splice(0)) await d.delete();
});

async function seed(db: FoundryDB) {
  const fsrs = createEmptyCard(new Date('2026-11-28T00:00:00Z'));
  await db.settings.put({ id: 'me', targetScore: 110, dailyGoalXp: 40, theme: 'dark', reducedMotion: false, dailyNewCards: 60 });
  await db.machines.bulkPut([
    { topicId: 'polity.fundamental-rights', status: 'building', startedAt: 1 },
    { topicId: 'polity.making-of-constitution', status: 'built', startedAt: 1, builtAt: 2 },
  ]);
  await db.cardStates.put({
    cardId: 'ncert-11-polity-ch02-c014', topicId: 'polity.fundamental-rights', fsrs, due: 3, lastReview: 2,
    status: 'running', correctDays: ['2026-11-27', '2026-11-28'], lapses: 1, lastConfidence: 'fifty', introducedOn: '2026-11-27',
  });
  await db.attempts.bulkAdd([
    { pyqId: 'pyq-2019-gs1-q037', chosen: 2, confidence: 'sure', correct: true, marks: 2, ms: 41000, at: 10, mode: 'match' },
    { pyqId: 'pyq-2019-gs1-q038', chosen: null, confidence: null, correct: null, marks: 0, ms: 9000, at: 11, mode: 'match' },
  ]);
  await db.lessonProgress.put({ topicId: 'polity.fundamental-rights', cardIndex: 4, correct: 3, seen: 4, updatedAt: 12 });
  await db.testRuns.add({ kind: 'sectional', subject: 'polity', startedAt: 1, endsAt: 2, pausedOnce: false, net: 14.67, won: true, at: 2 });
  await db.science.put({ date: '2026-11-28', produced: { red: 12, green: 3, blue: 0 }, byTopic: { 'polity.fundamental-rights': { red: 12, green: 3, blue: 0 } } });
  await db.wallet.put({ id: 'me', red: 120, green: 30, blue: 0 });
  await db.research.put({ nodeId: 'research.statement-trainer', unlockedAt: 5, cost: { red: 200, green: 0, blue: 0 } });
  await db.modules.put({ id: 'mod-1', kind: 'speed', subject: 'polity', earnedAt: 6 });
  await db.rating.put({ id: 'me', value: 1024, history: [{ at: 10, value: 1000 }, { at: 11, value: 1024 }] });
  await db.daily.put({ date: '2026-11-28', xp: 40, streak: 3, freezesUsedThisMonth: 1 });
}

describe('backup round-trip', () => {
  it('export → wipe → import gives identical state in every table', async () => {
    const a = openDb();
    dbs.push(a);
    await seed(a);
    const before = await exportBackup(a);
    for (const t of TABLE_NAMES) expect(before.tables[t]!.length, t).toBeGreaterThan(0);

    // Wipe: delete the whole database, as "clear site data" would.
    const name = a.name;
    await a.delete();
    const b = new FoundryDB(name);
    dbs.push(b);
    await b.open();
    // Fresh DB only has populate-time meta rows.
    expect(await b.machines.count()).toBe(0);

    // Must survive JSON serialisation (the file on disk).
    await importBackup(JSON.parse(JSON.stringify(before)), b);
    const after = await exportBackup(b);
    expect(after.tables).toEqual(JSON.parse(JSON.stringify(before.tables)));

    // Auto-increment tables keep working after import.
    const id = await b.attempts.add({ pyqId: 'x', chosen: 0, confidence: 'guess', correct: false, marks: -0.6667, ms: 1, at: 99, mode: 'drill' });
    expect(id).toBe(3);
  });

  it('import replaces existing rows rather than merging', async () => {
    const a = openDb();
    dbs.push(a);
    await seed(a);
    const snap = await exportBackup(a);
    await a.machines.put({ topicId: 'geo.extra', status: 'available' });
    await importBackup(snap, a);
    expect(await a.machines.get('geo.extra')).toBeUndefined();
    expect(await a.machines.count()).toBe(2);
  });

  it('refuses newer schema versions and non-backups, leaving data untouched', async () => {
    const a = openDb();
    dbs.push(a);
    await seed(a);
    const snap = await exportBackup(a);
    await expect(importBackup({ ...snap, schemaVersion: 99 }, a)).rejects.toBeInstanceOf(BackupError);
    await expect(importBackup({ hello: 1 }, a)).rejects.toBeInstanceOf(BackupError);
    await expect(importBackup({ ...snap, tables: { machines: 'nope' } }, a)).rejects.toBeInstanceOf(BackupError);
    expect(await a.machines.count()).toBe(2);
  });

  it('a failed import rolls back completely', async () => {
    const a = openDb();
    dbs.push(a);
    await seed(a);
    const snap = await exportBackup(a);
    // Duplicate primary key inside one table makes bulkAdd throw mid-transaction.
    const bad = structuredClone(snap);
    bad.tables.wallet = [{ id: 'me', red: 1, green: 1, blue: 1 }, { id: 'me', red: 2, green: 2, blue: 2 }];
    await expect(importBackup(bad, a)).rejects.toThrow();
    expect((await exportBackup(a)).tables).toEqual(snap.tables);
  });

  it('migrates a v1 backup file: card states and settings gain v2 fields, sample attempts dropped', async () => {
    const a = openDb();
    dbs.push(a);
    const fsrs = createEmptyCard(new Date('2026-11-28T00:00:00Z'));
    const v1 = {
      app: 'foundry', schemaVersion: 1, exportedAt: '2026-11-28T00:00:00.000Z',
      tables: {
        settings: [{ id: 'me', targetScore: 110, dailyGoalXp: 40, theme: 'dark', reducedMotion: false }],
        cardStates: [{ cardId: 'ncert-x', topicId: 't', fsrs, due: 3, lastReview: Date.parse('2026-11-27T10:00:00+05:30') }],
        attempts: [
          { id: 1, pyqId: 'sample-q01', chosen: 0, confidence: 'sure', correct: true, marks: 2, ms: 1, at: 1, mode: 'match' },
        ],
        rating: [{ id: 'me', value: 1012, history: [{ at: 1, value: 1012 }] }],
        meta: [{ key: 'schemaVersion', value: 1 }, { key: 'installedAt', value: 5 }],
      },
    };
    await importBackup(JSON.parse(JSON.stringify(v1)), a);
    expect(await a.settings.get('me')).toMatchObject({ dailyNewCards: 50, theme: 'dark' });
    expect(await a.cardStates.get('ncert-x')).toMatchObject({ status: 'ore', correctDays: [], lapses: 0, lastConfidence: null, introducedOn: '2026-11-27' });
    expect(await a.attempts.count()).toBe(0);
    expect(await a.rating.get('me')).toEqual({ id: 'me', value: 1000, history: [] });
    expect((await a.meta.get('schemaVersion'))?.value).toBe(2);
    expect((await a.meta.get('installedAt'))?.value).toBe(5);
  });

  it('names the file by IST date', () => {
    // 20:00 UTC on 28 Nov = 01:30 IST on 29 Nov
    expect(backupFileName(new Date('2026-11-28T20:00:00Z'))).toBe('foundry-backup-2026-11-29.json');
  });
});
