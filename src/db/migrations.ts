// Dexie store definitions per schema version. NEVER edit a past version: add SCHEMA_Vn + .upgrade().
import type { Table } from 'dexie';
import { istDate } from '../engine/time';

export const SCHEMA_V1 = {
  settings: 'id',
  machines: 'topicId, status',
  cardStates: 'cardId, due, topicId',
  attempts: '++id, pyqId, at, mode',
  lessonProgress: 'topicId',
  testRuns: '++id, kind, subject, at',
  science: 'date',
  wallet: 'id',
  research: 'nodeId',
  modules: 'id, subject',
  rating: 'id',
  daily: 'date',
  meta: 'key',
} as const;

/** v2 (Phase 3A): same tables and indexes; CardState and Settings gain fields; sample progress is cleared. */
export const SCHEMA_V2 = { ...SCHEMA_V1 } as const;

export const DEFAULT_DAILY_NEW_CARDS = 50;
export const SAMPLE_PREFIX = 'sample-';
export const RATED_MODES = new Set(['match', 'run', 'sectional', 'rocket']);
const START_RATING = 1000;

type Row = Record<string, unknown>;

/** v1 CardState → v2: adds status/correctDays/lapses/lastConfidence/introducedOn. No correctness history existed in v1. */
export function upgradeCardStateV1(r: Row): Row {
  const fsrs = r.fsrs as { lapses?: number } | undefined;
  return {
    ...r,
    status: r.status ?? 'ore',
    correctDays: Array.isArray(r.correctDays) ? r.correctDays : [],
    lapses: typeof r.lapses === 'number' ? r.lapses : (fsrs?.lapses ?? 0),
    lastConfidence: r.lastConfidence ?? null,
    introducedOn: typeof r.introducedOn === 'string' ? r.introducedOn : istDate(typeof r.lastReview === 'number' ? r.lastReview : 0),
  };
}

export function upgradeSettingsV1(r: Row): Row {
  return { ...r, dailyNewCards: typeof r.dailyNewCards === 'number' ? r.dailyNewCards : DEFAULT_DAILY_NEW_CARDS };
}

/** Pure version of clearSampleProgress for backup files: drop sample- attempts; reset Rating if no real rated attempt remains. */
export function clearSampleFromTables(tables: Record<string, unknown[]>): void {
  const attempts = (tables.attempts ?? []) as Row[];
  const kept = attempts.filter((a) => !String(a.pyqId).startsWith(SAMPLE_PREFIX));
  tables.attempts = kept;
  const realRated = kept.some((a) => RATED_MODES.has(String(a.mode)));
  if (!realRated && (tables.rating ?? []).length > 0) tables.rating = [{ id: 'me', value: START_RATING, history: [] }];
}

/**
 * Deletes every sample- attempt. Rating history entries don't record their source, but Rating only
 * moves on rated attempts, so if no non-sample rated attempt remains, all of Rating's history came
 * from samples and it is reset to 1000 with empty history. Otherwise Rating is left alone.
 */
export async function clearSampleRows(
  attempts: Table<{ pyqId: string; mode: string }>,
  rating: Table<{ id: string }>,
): Promise<{ deleted: number; ratingReset: boolean }> {
  const deleted = await attempts.where('pyqId').startsWith(SAMPLE_PREFIX).delete();
  const realRated = await attempts.filter((a) => RATED_MODES.has(a.mode)).count();
  let ratingReset = false;
  if (realRated === 0 && (await rating.get('me'))) {
    await rating.put({ id: 'me', value: START_RATING, history: [] } as never);
    ratingReset = true;
  }
  return { deleted, ratingReset };
}
