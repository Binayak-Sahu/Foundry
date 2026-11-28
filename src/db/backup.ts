import { DB_NAME, FoundryDB, SCHEMA_VERSION, TABLE_NAMES, db as defaultDb } from './dexie';
import { clearSampleFromTables, upgradeCardStateV1, upgradeSettingsV1 } from './migrations';

export type Backup = {
  app: 'foundry';
  schemaVersion: number;
  exportedAt: string;
  tables: Record<string, unknown[]>;
};

export async function exportBackup(db: FoundryDB = defaultDb): Promise<Backup> {
  const tables: Record<string, unknown[]> = {};
  await db.transaction('r', TABLE_NAMES.map((t) => db.table(t)), async () => {
    for (const name of TABLE_NAMES) tables[name] = await db.table(name).toArray();
  });
  return { app: 'foundry', schemaVersion: SCHEMA_VERSION, exportedAt: new Date().toISOString(), tables };
}

export function backupFileName(d = new Date()): string {
  const ist = new Date(d.getTime() + 5.5 * 3600_000).toISOString().slice(0, 10);
  return `foundry-backup-${ist}.json`;
}

export class BackupError extends Error {}

export function parseBackup(raw: unknown): Backup {
  if (!raw || typeof raw !== 'object') throw new BackupError('This file is not a FOUNDRY backup.');
  const b = raw as Partial<Backup>;
  if (b.app !== 'foundry' || typeof b.schemaVersion !== 'number' || !b.tables || typeof b.tables !== 'object') {
    throw new BackupError('This file is not a FOUNDRY backup.');
  }
  if (b.schemaVersion > SCHEMA_VERSION) {
    throw new BackupError('This backup is from a newer version of FOUNDRY. Update the app first.');
  }
  for (const [name, rows] of Object.entries(b.tables)) {
    if (!Array.isArray(rows)) throw new BackupError(`Table "${name}" is damaged in this backup.`);
  }
  return migrateBackup(b as Backup);
}

/** Brings an older backup up to SCHEMA_VERSION with the same row transforms as the Dexie upgrades. */
export function migrateBackup(b: Backup): Backup {
  if (b.schemaVersion >= SCHEMA_VERSION) return b;
  const tables: Record<string, unknown[]> = { ...b.tables };
  if (b.schemaVersion < 2) {
    tables.cardStates = (tables.cardStates ?? []).map((r) => upgradeCardStateV1(r as Record<string, unknown>));
    tables.settings = (tables.settings ?? []).map((r) => upgradeSettingsV1(r as Record<string, unknown>));
    clearSampleFromTables(tables);
  }
  tables.meta = [
    ...(tables.meta ?? []).filter((r) => (r as { key?: string }).key !== 'schemaVersion'),
    { key: 'schemaVersion', value: SCHEMA_VERSION },
  ];
  return { ...b, schemaVersion: SCHEMA_VERSION, tables };
}

/** Replaces all user state with the backup's contents, atomically. */
export async function importBackup(raw: unknown, db: FoundryDB = defaultDb): Promise<void> {
  const backup = parseBackup(raw);
  await db.transaction('rw', TABLE_NAMES.map((t) => db.table(t)), async () => {
    for (const name of TABLE_NAMES) {
      const table = db.table(name);
      await table.clear();
      const rows = backup.tables[name];
      if (rows?.length) await table.bulkAdd(rows);
    }
  });
}

export function downloadBackup(backup: Backup): void {
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = backupFileName();
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export { DB_NAME };
