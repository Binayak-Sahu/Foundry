import type { Pyq } from '../../engine/content';

/** Phase 2: sample questions only. Phase 1 adds public/content/pyq/<year>.json. Precached by the SW. */
export async function loadQuestionPool(): Promise<Pyq[]> {
  const res = await fetch(`${import.meta.env.BASE_URL}content/sample/pyq-sample.json`);
  if (!res.ok) throw new Error(`Could not load questions (${res.status}).`);
  return (await res.json()) as Pyq[];
}
