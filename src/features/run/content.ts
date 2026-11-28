// Loads the generated content JSON (precached by the service worker). Read-only.
import type { Content, Manifest, NcertCard, Pyq, Topic } from '../../engine/content';
import { db } from '../../db/dexie';
import { syncContent } from '../../db/contentSync';

// The manifest has no file list yet, so the files are named here. Add a year/subject when the chat commits one.
export const PYQ_YEARS = [2026];
export const CARD_SUBJECTS = ['polity'];

async function getJson<T>(path: string): Promise<T> {
  const res = await fetch(`${import.meta.env.BASE_URL}content/${path}`);
  if (!res.ok) throw new Error(`Could not load ${path} (${res.status}).`);
  return (await res.json()) as T;
}

let cached: Promise<Content> | null = null;

/** Fetches all content once per page load, and runs the one-time sample cleanup. */
export function loadContent(): Promise<Content> {
  cached ??= (async () => {
    const [manifest, topics, pyqYears, cardFiles] = await Promise.all([
      getJson<Manifest>('manifest.json'),
      getJson<Topic[]>('topics.json'),
      Promise.all(PYQ_YEARS.map((y) => getJson<Pyq[]>(`pyq/${y}.json`))),
      Promise.all(CARD_SUBJECTS.map((s) => getJson<NcertCard[]>(`cards/${s}.json`))),
    ]);
    await syncContent(db, manifest.contentVersion);
    return { manifest, topics, pyqs: pyqYears.flat(), cards: cardFiles.flat() };
  })().catch((e: unknown) => {
    cached = null;
    throw e;
  });
  return cached;
}
