// The Run (PRD "v2 core loop", teach-first since 28 Nov): up to 10 items. Pure; randomness is injected.
import type { CardState } from '../db/types';
import { isScorable, type NcertCard, type Pyq, type Topic } from './content';
import { istDate } from './time';

export const RUN_SIZE = 10;
export const MAX_MAINTENANCE = 5;
export const PYQS_PER_RUN = 2;
export const MAX_REVIEW_AHEAD = 3;
export const RETRY_GAP = 3; // a wrong card comes back this many items later (or at the end)
export const NEW_CAP_DEFAULT = 50;
export const NEW_CAP_MIN = 20;
export const NEW_CAP_MAX = 100;

export type CardItemKind = 'ore' | 'maintenance' | 'ahead';
export type CardItem = { kind: CardItemKind; card: NcertCard; order: number[]; retry: boolean };
export type PyqItem = { kind: 'pyq'; q: Pyq };
export type RunItem = CardItem | PyqItem;

export type RunInput = {
  topics: Topic[];
  cards: NcertCard[];
  pyqs: Pyq[];
  states: Map<string, CardState>;
  activeTopicIds: string[]; // machines with status 'building', in content order
  builtTopicIds: Set<string>;
  lastSeenPyq: Map<string, number>;
  newToday: number;
  cap: number;
  now: number;
  rng?: () => number;
};

export type RunPlan = {
  items: RunItem[];
  /** Overtime = the daily new-card cap is reached: PYQs + review-ahead only. */
  overtime: boolean;
  /** Why this Run has no new cards, if it has none. */
  oreBlocked: 'cap' | 'none' | null;
};

export function clampCap(n: number): number {
  return Math.max(NEW_CAP_MIN, Math.min(NEW_CAP_MAX, Math.round(n)));
}

function shuffle<T>(xs: T[], rng: () => number): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

const identity = (n: number) => Array.from({ length: n }, (_, i) => i);

/** A new option order that differs from `prev` whenever possible. */
export function reshuffle(prev: number[], rng: () => number): number[] {
  for (let tries = 0; tries < 8; tries++) {
    const next = shuffle(prev, rng);
    if (next.some((v, i) => v !== prev[i])) return next;
  }
  return [...prev.slice(1), prev[0]!]; // rotate: always different for n ≥ 2
}

/** Ore: never-shown cards, taught in chapter order: the first active topic's cards first, then the next topic's. */
export function availableOre(cards: NcertCard[], states: Map<string, CardState>, activeTopicIds: string[]): NcertCard[] {
  return activeTopicIds.flatMap((t) => cards.filter((c) => c.topicId === t && !c.retired && !states.has(c.id)));
}

/**
 * Scored PYQs, but only on topics already built: a past-paper question is a "boss" for something you have
 * learned, never a cold quiz (28 Nov fix). Unseen first, then least recently seen.
 */
export function pickPyqs(pyqs: Pyq[], lastSeen: Map<string, number>, builtTopicIds: Set<string>, n: number, rng: () => number): Pyq[] {
  const keyed = pyqs
    .filter((q) => isScorable(q) && q.topicIds.some((t) => builtTopicIds.has(t)))
    .map((q) => ({ q, seen: lastSeen.get(q.id) ?? -1, tie: rng() }));
  keyed.sort((a, b) => (a.seen < 0 ? 0 : 1) - (b.seen < 0 ? 0 : 1) || a.seen - b.seen || a.tie - b.tie);
  return keyed.slice(0, n).map((k) => k.q);
}

/** Spreads `inserts` evenly through `base` (PYQs between cards). */
function interleave<T>(base: T[], inserts: T[]): T[] {
  if (inserts.length === 0) return base;
  if (base.length === 0) return inserts;
  const out: T[] = [];
  const step = base.length / (inserts.length + 1);
  let k = 0;
  base.forEach((b, i) => {
    out.push(b);
    while (k < inserts.length && i + 1 >= Math.round(step * (k + 1))) out.push(inserts[k++]!);
  });
  while (k < inserts.length) out.push(inserts[k++]!);
  return out;
}

export function composeRun(input: RunInput): RunPlan {
  const rng = input.rng ?? Math.random;
  const { cards, states, now } = input;
  const today = istDate(now);
  const live = new Map(cards.filter((c) => !c.retired).map((c) => [c.id, c]));
  const topicOrder = new Map(input.topics.map((t, i) => [t.id, i]));
  const introduced = [...states.values()].filter((s) => live.has(s.cardId));

  // 1. Maintenance: due cards, most-upstream topic first, then most overdue. Max 5.
  const due = introduced
    .filter((s) => s.due <= now)
    .sort((a, b) => (topicOrder.get(a.topicId) ?? 99) - (topicOrder.get(b.topicId) ?? 99) || a.due - b.due)
    .slice(0, MAX_MAINTENANCE);

  // PYQs only exist for built topics; reserve slots only for those that are actually available.
  const pyqPick = pickPyqs(input.pyqs, input.lastSeenPyq, input.builtTopicIds, PYQS_PER_RUN, rng);
  const pyqSlots = pyqPick.length;

  // 2. Ore, within the daily cap.
  const capLeft = Math.max(0, input.cap - input.newToday);
  const ore = availableOre(cards, states, input.activeTopicIds);
  const oreSlots = Math.max(0, RUN_SIZE - due.length - pyqSlots);
  const oreTaken = ore.slice(0, Math.min(capLeft, oreSlots));
  const overtime = capLeft === 0;
  const oreBlocked = oreTaken.length > 0 ? null : overtime ? 'cap' : ore.length === 0 ? 'none' : null;

  // 3. Review-ahead fills a short Run (not-yet-due cards not already reviewed today, soonest due first).
  const used = new Set([...due.map((s) => s.cardId), ...oreTaken.map((c) => c.id)]);
  const room = RUN_SIZE - due.length - oreTaken.length - pyqSlots;
  const ahead = room > 0
    ? introduced
      .filter((s) => !used.has(s.cardId) && s.due > now && (s.lastReview === undefined || istDate(s.lastReview) !== today))
      .sort((a, b) => a.due - b.due)
      .slice(0, Math.min(room, MAX_REVIEW_AHEAD))
    : [];

  const cardItems: CardItem[] = [
    ...due.map((s): CardItem => { const c = live.get(s.cardId)!; return { kind: 'maintenance', card: c, order: shuffle(identity(c.check.options.length), rng), retry: false }; }),
    ...oreTaken.map((c): CardItem => ({ kind: 'ore', card: c, order: identity(c.check.options.length), retry: false })),
    ...ahead.map((s): CardItem => { const c = live.get(s.cardId)!; return { kind: 'ahead', card: c, order: shuffle(identity(c.check.options.length), rng), retry: false }; }),
  ];

  // 4. PYQs: up to 2, only on built topics. Never used to pad a short Run (a short Run is fine).
  const pyqItems: PyqItem[] = pyqPick.map((q) => ({ kind: 'pyq', q }));

  return { items: interleave<RunItem>(cardItems, pyqItems), overtime, oreBlocked };
}

/** In-run relearning: a card answered wrong comes back once, later in the same Run, with options reshuffled. */
export function withRetry(items: RunItem[], index: number, correct: boolean, rng: () => number = Math.random): RunItem[] {
  const it = items[index];
  if (!it || it.kind === 'pyq' || it.retry || correct) return items;
  const retry: CardItem = { ...it, order: reshuffle(it.order, rng), retry: true };
  const at = Math.min(index + 1 + RETRY_GAP, items.length);
  return [...items.slice(0, at), retry, ...items.slice(at)];
}
