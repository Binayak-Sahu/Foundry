import type { FoundryDB } from '../db/dexie';

/**
 * Sound on/off lives in the existing `meta` key/value table (key 'soundOn'), so no Dexie table, index
 * or stored shape changes. A missing row means sound is on (the default). It is part of every backup.
 */
export const SOUND_KEY = 'soundOn';

export async function loadSoundOn(db: FoundryDB): Promise<boolean> {
  const row = await db.meta.get(SOUND_KEY);
  return row?.value !== false;
}

export async function saveSoundOn(db: FoundryDB, on: boolean): Promise<void> {
  await db.meta.put({ key: SOUND_KEY, value: on });
}
