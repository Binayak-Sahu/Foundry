import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it } from 'vitest';
import { FoundryDB } from '../db/dexie';
import { exportBackup, importBackup } from '../db/backup';
import { loadSoundOn, saveSoundOn, SOUND_KEY } from './soundPref';
import { isSoundOn, setSoundOn, sfx } from '../ui/sfx';

let n = 0;
const dbs: FoundryDB[] = [];
const openDb = () => {
  const d = new FoundryDB(`foundry-sound-${++n}`);
  dbs.push(d);
  return d;
};
afterEach(async () => {
  setSoundOn(true);
  for (const d of dbs.splice(0)) await d.delete();
});

describe('sound preference', () => {
  it('defaults to on when nothing is stored', async () => {
    expect(await loadSoundOn(openDb())).toBe(true);
  });

  it('saves off and on in the meta table', async () => {
    const db = openDb();
    await saveSoundOn(db, false);
    expect(await loadSoundOn(db)).toBe(false);
    expect((await db.meta.get(SOUND_KEY))?.value).toBe(false);
    await saveSoundOn(db, true);
    expect(await loadSoundOn(db)).toBe(true);
  });

  it('survives a backup round-trip', async () => {
    const a = openDb();
    await saveSoundOn(a, false);
    const b = openDb();
    await importBackup(JSON.parse(JSON.stringify(await exportBackup(a))), b);
    expect(await loadSoundOn(b)).toBe(false);
  });
});

describe('sfx', () => {
  it('global mute flag toggles', () => {
    setSoundOn(false);
    expect(isSoundOn()).toBe(false);
    setSoundOn(true);
    expect(isSoundOn()).toBe(true);
  });

  it('every sound is a safe no-op without Web Audio (tests, old browsers)', () => {
    for (const k of ['tap', 'tick', 'correct', 'wrong', 'unlock', 'fanfare'] as const) expect(() => sfx[k]()).not.toThrow();
  });
});
