// First load of real content (DATA_MODEL.md "Sample cleanup" + migration rule 4).
import type { FoundryDB } from './dexie';
import { clearSampleProgress } from '../engine/sample';

/**
 * If meta.lastContentVersion is absent or < 1, clear sample progress once. Then record the content version.
 * Never lowers lastContentVersion. Machine rows are reconciled separately (reconcileMachines) on every Run.
 */
export async function syncContent(db: FoundryDB, contentVersion: number): Promise<{ clearedSample: boolean }> {
  const last = (await db.meta.get('lastContentVersion'))?.value;
  const lastN = typeof last === 'number' ? last : 0;
  let clearedSample = false;
  if (lastN < 1) {
    await clearSampleProgress(db);
    clearedSample = true;
  }
  if (contentVersion > lastN) await db.meta.put({ key: 'lastContentVersion', value: contentVersion });
  return { clearedSample };
}
