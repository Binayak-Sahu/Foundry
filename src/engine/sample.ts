// Sample questions (Phase 2 placeholders). Their progress is removed once real content loads.
import type { FoundryDB } from '../db/dexie';
import { clearSampleRows, SAMPLE_PREFIX } from '../db/migrations';

export { SAMPLE_PREFIX };
export function isSample(id: string): boolean {
  return id.startsWith(SAMPLE_PREFIX);
}

/**
 * Deletes every sample- attempt and resets Rating to 1000 if no real rated attempt remains.
 * Called once by the v2 migration and once more by syncContent() on the first load of real content
 * (meta.lastContentVersion absent or < 1). Idempotent.
 */
export async function clearSampleProgress(db: FoundryDB): Promise<{ deleted: number; ratingReset: boolean }> {
  return db.transaction('rw', db.attempts, db.rating, () => clearSampleRows(db.attempts as never, db.rating as never));
}
