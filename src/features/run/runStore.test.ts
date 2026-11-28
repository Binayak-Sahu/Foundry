import 'fake-indexeddb/auto';
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { FoundryDB } from '../../db/dexie';
import type { Content, Manifest, NcertCard, Pyq, Topic } from '../../engine/content';
import type { CardItem } from '../../engine/run';
import { recordCardAnswer, shiftStatus, startRun } from './runStore';

const read = <T>(p: string) => JSON.parse(readFileSync(`public/content/${p}`, 'utf8')) as T;
const content: Content = {
  topics: read<Topic[]>('topics.json'), cards: read<NcertCard[]>('cards/polity.json'),
  pyqs: read<Pyq[]>('pyq/2026.json'), manifest: read<Manifest>('manifest.json'),
};
let n = 0;
const dbs: FoundryDB[] = [];
const fresh = () => { const d = new FoundryDB(`run-store-${++n}`); dbs.push(d); return d; };
afterEach(async () => { for (const d of dbs.splice(0)) await d.delete(); });
const DAY = 86_400_000;
const D1 = Date.parse('2026-11-29T08:00:00+05:30');

/** Plays a Run's card items: right unless `wrong` says otherwise. Returns built topics. */
async function play(db: FoundryDB, now: number, wrong: (c: CardItem) => boolean = () => false) {
  const plan = await startRun(db, content, now, () => 0.42);
  const built: string[] = [];
  let t = now;
  for (const it of plan.items) {
    if (it.kind === 'pyq') continue;
    const r = await recordCardAnswer(db, content, { card: it.card, correct: !wrong(it), confidence: 'sure', now: (t += 30_000) });
    built.push(...r.builtTopics);
  }
  return { plan, built };
}

describe('a shift across IST days', () => {
  it('day 1 teaches topic 1 and opens topic 2 the same day; later days build topic 1', async () => {
    const db = fresh();
    const s0 = await shiftStatus(db, content, D1);
    expect(s0.active.map((a) => a.topicId)).toEqual(['polity.constitution-functions']);
    expect(s0).toMatchObject({ newToday: 0, cap: 50, dueNow: 0, builtCount: 0 });

    const r1 = await play(db, D1);
    // Teach-first: the first Run is all 10 cards of topic 1, in order, and no cold PYQs.
    expect(r1.plan.items.filter((i) => i.kind === 'ore')).toHaveLength(10);
    expect(r1.plan.items.some((i) => i.kind === 'pyq')).toBe(false);
    const states = await db.cardStates.toArray();
    expect(states).toHaveLength(10);
    expect(states.every((s) => s.status === 'assembled')).toBe(true);
    // Topic 1 fully taught → topic 2 opens the same day.
    const r2 = await play(db, D1 + 3600_000);
    expect(r2.plan.items.some((i) => i.kind === 'ore' && i.card.topicId === 'polity.constitution-authority')).toBe(true);
    expect(r1.built.concat(r2.built)).toEqual([]);

    // Later IST days: keep playing Runs while cards are due. A card turns running only after a right answer on a 2nd day,
    // and topic 1 is built once ≥ 80% (8 of 10) are running.
    const built: string[] = [];
    let day = D1;
    for (let d = 1; d <= 10 && !built.length; d++) {
      day = D1 + d * DAY;
      await shiftStatus(db, content, day);
      for (let k = 0; k < 6; k++) {
        const r = await play(db, day + k * 3600_000);
        built.push(...r.built);
        if (!r.plan.items.some((x) => x.kind === 'maintenance' || x.kind === 'ore')) break;
      }
    }
    expect(built[0]).toBe('polity.constitution-functions');
    expect((await db.machines.get('polity.constitution-functions'))?.status).toBe('built');
    expect((await db.machines.get('polity.constitution-authority'))?.status).not.toBe('locked');
    const after = await db.cardStates.toArray();
    expect(after.filter((s) => s.topicId === 'polity.constitution-functions' && s.status !== 'assembled').length).toBeGreaterThanOrEqual(8);
    for (const s of after) if (s.status === 'running') expect(new Set(s.correctDays).size).toBeGreaterThanOrEqual(2);
  });

  it('a card answered wrong the first time stays ore and is due as Maintenance in the next Run', async () => {
    const db = fresh();
    const first = (await startRun(db, content, D1, () => 0.42)).items.find((i): i is CardItem => i.kind === 'ore')!;
    const r = await recordCardAnswer(db, content, { card: first.card, correct: false, confidence: 'guess', now: D1 });
    expect(r).toEqual({ before: 'ore', after: 'ore', builtTopics: [] });
    const next = await startRun(db, content, D1 + 15 * 60_000, () => 0.42);
    expect(next.items.find((i) => i.kind === 'maintenance' && i.card.id === first.card.id)).toBeTruthy();
  });

  it('the daily cap switches Runs to Overtime and resets at IST midnight', async () => {
    const db = fresh();
    await db.settings.put({ id: 'me', targetScore: 110, dailyGoalXp: 40, theme: 'system', reducedMotion: false, dailyNewCards: 20 });
    // Unlock enough Ore: pretend topics 1–3 are building so 22 cards are available.
    for (const t of content.topics.slice(0, 3)) await db.machines.put({ topicId: t.id, status: 'building', startedAt: 1 });
    let now = Date.parse('2026-11-29T06:00:00+05:30');
    let newCards = 0;
    for (let i = 0; i < 12; i++) {
      const { plan } = await play(db, (now += 20 * 60_000));
      if (plan.overtime) break;
      newCards += plan.items.filter((x) => x.kind === 'ore').length;
    }
    expect(newCards).toBe(20); // exactly the cap, never more
    const over = await startRun(db, content, now + 60_000);
    expect(over.overtime).toBe(true);
    expect(over.items.some((i) => i.kind === 'ore')).toBe(false);
    // Next IST day: the cap is fresh.
    const tomorrow = Date.parse('2026-11-30T00:05:00+05:30');
    const fresh2 = await startRun(db, content, tomorrow);
    expect(fresh2.overtime).toBe(false);
    expect(fresh2.newToday).toBe(0);
  });
});
