// Run persistence: card answers, machine reconciliation and the inputs for composeRun. All writes are atomic.
import type { FoundryDB } from '../../db/dexie';
import type { CardState, CardStatus, Confidence, Machine } from '../../db/types';
import type { Content, NcertCard } from '../../engine/content';
import { answerCard, newCardsOn } from '../../engine/cards';
import { reconcileMachines } from '../../engine/wip';
import { clampCap, composeRun, type RunPlan } from '../../engine/run';
import { istDate } from '../../engine/time';
import { XP_PER_CORRECT } from '../../engine/xp';
import { DEFAULT_DAILY_NEW_CARDS } from '../../db/migrations';
import { addXp, lastSeenMap } from '../match/progress';

async function stateMap(db: FoundryDB): Promise<Map<string, CardState>> {
  return new Map((await db.cardStates.toArray()).map((s) => [s.cardId, s]));
}
async function machineMap(db: FoundryDB): Promise<Map<string, Machine>> {
  return new Map((await db.machines.toArray()).map((m) => [m.topicId, m]));
}

async function reconcile(db: FoundryDB, content: Content, states: Map<string, CardState>, now: number) {
  const changes = reconcileMachines(content.topics, content.cards, states, await machineMap(db), now);
  if (changes.length) await db.machines.bulkPut(changes.map((c) => c.machine));
  return changes;
}

export async function getCap(db: FoundryDB): Promise<number> {
  const s = await db.settings.get('me');
  return clampCap(s?.dailyNewCards ?? DEFAULT_DAILY_NEW_CARDS);
}

export type ShiftStatus = {
  newToday: number;
  cap: number;
  dueNow: number;
  active: { topicId: string; title: string; assembled: number; total: number }[];
  builtCount: number;
};

/** Home's numbers. Also reconciles machines so the first open starts the first topic. */
export async function shiftStatus(db: FoundryDB, content: Content, now: number): Promise<ShiftStatus> {
  return db.transaction('rw', db.cardStates, db.machines, db.settings, async () => {
    const states = await stateMap(db);
    await reconcile(db, content, states, now);
    const machines = await machineMap(db);
    const live = new Set(content.cards.filter((c) => !c.retired).map((c) => c.id));
    const active = content.topics
      .filter((t) => machines.get(t.id)?.status === 'building')
      .map((t) => {
        const tc = content.cards.filter((c) => c.topicId === t.id && !c.retired);
        return { topicId: t.id, title: t.title, total: tc.length, assembled: tc.filter((c) => (states.get(c.id)?.status ?? 'ore') !== 'ore').length };
      });
    return {
      newToday: newCardsOn(states.values(), istDate(now)),
      cap: await getCap(db),
      dueNow: [...states.values()].filter((s) => live.has(s.cardId) && s.due <= now).length,
      active,
      builtCount: [...machines.values()].filter((m) => m.status === 'built').length,
    };
  });
}

/** Reconciles machines (auto-starting topics under the WIP limit), then composes the next Run. */
export async function startRun(db: FoundryDB, content: Content, now: number, rng: () => number = Math.random): Promise<RunPlan & { newToday: number; cap: number }> {
  const { states, machines, cap } = await db.transaction('rw', db.cardStates, db.machines, db.settings, async () => {
    const states = await stateMap(db);
    await reconcile(db, content, states, now);
    return { states, machines: await machineMap(db), cap: await getCap(db) };
  });
  const lastSeenPyq = await lastSeenMap(db);
  const newToday = newCardsOn(states.values(), istDate(now));
  const plan = composeRun({
    topics: content.topics, cards: content.cards, pyqs: content.pyqs, states,
    activeTopicIds: content.topics.filter((t) => machines.get(t.id)?.status === 'building').map((t) => t.id),
    builtTopicIds: new Set([...machines.values()].filter((m) => m.status === 'built').map((m) => m.topicId)),
    lastSeenPyq, newToday, cap, now, rng,
  });
  return { ...plan, newToday, cap };
}

export type CardAnswerResult = { before: CardStatus; after: CardStatus; builtTopics: string[] };

/** Saves one card answer: FSRS + status, machine reconciliation, XP. */
export async function recordCardAnswer(
  db: FoundryDB, content: Content, a: { card: NcertCard; correct: boolean; confidence: Confidence | null; now: number },
): Promise<CardAnswerResult> {
  return db.transaction('rw', [db.cardStates, db.machines, db.daily], async () => {
    const prev = await db.cardStates.get(a.card.id);
    const next = answerCard(prev, a.card, a);
    await db.cardStates.put(next);
    const states = await stateMap(db);
    const changes = await reconcile(db, content, states, a.now);
    if (a.correct) await addXp(db, XP_PER_CORRECT, a.now);
    return { before: prev?.status ?? 'ore', after: next.status, builtTopics: changes.filter((c) => c.event === 'built').map((c) => c.machine.topicId) };
  });
}
