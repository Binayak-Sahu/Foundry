import Dexie, { type EntityTable } from 'dexie';
import type {
  Attempt, CardState, Daily, LessonProgress, Machine, Meta, Module, Rating,
  ResearchUnlock, ScienceDay, Settings, TestRun, Wallet,
} from './types';
import { SCHEMA_V1 } from './migrations';

export const DB_NAME = 'foundry';
export const SCHEMA_VERSION = 1;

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
    this.on('populate', (tx) => {
      void tx.table('meta').bulkAdd([
        { key: 'schemaVersion', value: SCHEMA_VERSION },
        { key: 'installedAt', value: Date.now() },
      ]);
    });
  }
}

export const db = new FoundryDB();
export const TABLE_NAMES = Object.keys(SCHEMA_V1) as (keyof typeof SCHEMA_V1)[];
