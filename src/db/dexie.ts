import Dexie, { type EntityTable } from 'dexie';
import type {
  Attempt, CardState, Daily, LessonProgress, Machine, Meta, Module, Rating,
  ResearchUnlock, ScienceDay, Settings, TestRun, Wallet,
} from './types';
import { clearSampleRows, SCHEMA_V1, SCHEMA_V2, upgradeCardStateV1, upgradeSettingsV1 } from './migrations';

export const DB_NAME = 'foundry';
export const SCHEMA_VERSION = 2;

export class FoundryDB extends Dexie {
  settings!: EntityTable<Settings, 'id'>;
  machines!: EntityTable<Machine, 'topicId'>;
  cardStates!: EntityTable<CardState, 'cardId'>;
  attempts!: EntityTable<Attempt, 'id'>;
  lessonProgress!: EntityTable<LessonProgress, 'topicId'>;
  testRuns!: EntityTable<TestRun, 'id'>;
  science!: EntityTable<ScienceDay, 'date'>;
  wallet!: EntityTable<Wallet, 'id'>;
  research!: EntityTable<ResearchUnlock, 'nodeId'>;
  modules!: EntityTable<Module, 'id'>;
  rating!: EntityTable<Rating, 'id'>;
  daily!: EntityTable<Daily, 'date'>;
  meta!: EntityTable<Meta, 'key'>;

  constructor(name = DB_NAME) {
    super(name);
    this.version(1).stores(SCHEMA_V1);
    // v2 (Phase 3A, real content): CardState gains card-progress fields, Settings gains dailyNewCards,
    // and sample-question progress is cleared once (DATA_MODEL.md "Sample cleanup").
    this.version(2).stores(SCHEMA_V2).upgrade(async (tx) => {
      await tx.table('cardStates').toCollection().modify((r: Record<string, unknown>) => {
        Object.assign(r, upgradeCardStateV1(r));
      });
      await tx.table('settings').toCollection().modify((r: Record<string, unknown>) => {
        Object.assign(r, upgradeSettingsV1(r));
      });
      await clearSampleRows(tx.table('attempts'), tx.table('rating'));
      await tx.table('meta').put({ key: 'schemaVersion', value: 2 });
    });
    this.on('populate', (tx) => {
      void tx.table('meta').bulkAdd([
        { key: 'schemaVersion', value: SCHEMA_VERSION },
        { key: 'installedAt', value: Date.now() },
      ]);
    });
  }
}

export const db = new FoundryDB();
export const TABLE_NAMES = Object.keys(SCHEMA_V2) as (keyof typeof SCHEMA_V2)[];
