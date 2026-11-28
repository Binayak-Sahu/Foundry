// Sample questions (Phase 2 before Phase 1). Their progress must be removable once real PYQs arrive.
import type { FoundryDB } from '../db/dexie';
import { START_RATING } from './rating';

export const SAMPLE_PREFIX = 'sample-';
export function isSample(id: string): boolean {
  return id.startsWith(SAMPLE_PREFIX);
}

const RATED_MODES = new Set(['match', 'sectional', 'rocket']);

/**
 * Deletes every sample- attempt. Rating history entries don't record their source, but Rating only
 * moves on rated attempts, so if no non-sample rated attempt remains, all of Rating's history came
 * from samples and it is reset to 1000 with empty history. Otherwise Rating is left alone.
 * Nothing else is touched. NOT called anywhere yet (Phase 1 migration will).
 */
export async function clearSampleProgress(db: FoundryDB): Promise<{ deleted: number; ratingReset: boolean }> {
  return db.transaction('rw', db.attempts, db.rating, async () => {
    const deleted = await db.attempts.where('pyqId').startsWith(SAMPLE_PREFIX).delete();
    const realRated = await db.attempts.filter((a) => RATED_MODES.has(a.mode)).count();
    let ratingReset = false;
    if (realRated === 0 && (await db.rating.get('me'))) {
      await db.rating.put({ id: 'me', value: START_RATING, history: [] });
      ratingReset = true;
    }
    return { deleted, ratingReset };
  });
}
