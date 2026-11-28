import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { FoundryDB, SCHEMA_VERSION } from './dexie';

// DATA_MODEL.md "User state" table — the source of truth for v1.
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

describe('schema v1', () => {
  it('has exactly the tables, keys and indexes from DATA_MODEL.md', async () => {
    const db = new FoundryDB('foundry-schema-test');
    await db.open();
    expect(db.verno).toBe(1);
    expect(SCHEMA_VERSION).toBe(1);
    const actual = Object.fromEntries(
      db.tables.map((t) => [t.name, { pk: t.schema.primKey.name, indexes: t.schema.indexes.map((i) => i.name).sort() }]),
    );
    expect(actual).toEqual(Object.fromEntries(Object.entries(expected).map(([k, v]) => [k, { ...v, indexes: [...v.indexes].sort() }])));
    expect(db.attempts.schema.primKey.auto).toBe(true);
    expect(db.testRuns.schema.primKey.auto).toBe(true);
    expect((await db.meta.get('schemaVersion'))?.value).toBe(1);
    await db.delete();
  });
});
