import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { CardState } from '../db/types';
import type { NcertCard, Pyq, Topic } from './content';
import { isScorable, keyLine, citeCard } from './content';
import { answerCard, isTopicBuilt, newCardsOn, statusFor } from './cards';
import { availableOre, composeRun, pickPyqs, reshuffle, withRetry, RUN_SIZE, type CardItem, type RunInput } from './run';
import { reconcileMachines, WIP_LIMIT, canStart } from './wip';
import { groupStatements, isMatchCode, parseStatement, splitStemAroundQuote } from './statements';
import { istDate } from './time';

// Real content from the repo (read-only).
const read = <T>(p: string) => JSON.parse(readFileSync(`public/content/${p}`, 'utf8')) as T;
const TOPICS = read<Topic[]>('topics.json');
const CARDS = read<NcertCard[]>('cards/polity.json');
const PYQS = read<Pyq[]>('pyq/2026.json');

// Deterministic RNG.
function seeded(seed = 1) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}
const DAY = 86_400_000;
const T0 = Date.parse('2026-11-29T09:00:00+05:30'); // a Sunday morning, IST

function input(over: Partial<RunInput> = {}): RunInput {
  return {
    topics: TOPICS, cards: CARDS, pyqs: PYQS, states: new Map(), activeTopicIds: [TOPICS[0]!.id],
    builtTopicIds: new Set(), lastSeenPyq: new Map(), newToday: 0, cap: 50, now: T0, rng: seeded(), ...over,
  };
}
const ids = (items: { kind: string }[]) => items.map((i) => i.kind);

describe('content helpers', () => {
  it('only official, non-dropped, keyed PYQs are scorable', () => {
    expect(PYQS.filter(isScorable)).toHaveLength(99);
    expect(isScorable(PYQS.find((q) => q.qNo === 89)!)).toBe(false);
  });
  it('cites a card as "NCERT Class 11, Ch 1, p. N" and finds the key line', () => {
    expect(citeCard(CARDS[0]!)).toBe('NCERT Class 11, Ch 1, p. 3');
    expect(keyLine('First line. Second line.')).toBe('First line.');
    expect(keyLine('No full stop')).toBe('No full stop');
  });
});

describe('statements', () => {
  it('parses 1. / I. / A. markers', () => {
    expect(parseStatement('1. The Nadi-Sukta')).toEqual({ kind: 'number', marker: '1.', text: 'The Nadi-Sukta' });
    expect(parseStatement('II. Pali texts')).toEqual({ kind: 'roman', marker: 'II.', text: 'Pali texts' });
    expect(parseStatement('A. Silver Notice')).toEqual({ kind: 'letter', marker: 'A.', text: 'Silver Notice' });
    expect(parseStatement('Plain text')).toEqual({ kind: 'none', marker: '', text: 'Plain text' });
  });
  it('a match-the-list question gets List I and List II', () => {
    const q41 = PYQS.find((q) => q.qNo === 41)!;
    const g = groupStatements(q41.statements);
    expect(g.map((x) => [x.kind, x.label, x.items.length])).toEqual([['letter', 'List I', 4], ['number', 'List II', 4]]);
    expect(q41.options.every(isMatchCode)).toBe(true);
    expect(isMatchCode('1 and 2 only')).toBe(false);
  });
  it('Roman statements followed by numbered choices form two groups without list labels', () => {
    const g = groupStatements(PYQS.find((q) => q.qNo === 13)!.statements);
    expect(g.map((x) => [x.kind, x.label, x.items.length])).toEqual([['roman', undefined, 2], ['number', undefined, 2]]);
  });
  it('puts the quote between the stem lead-in and its question', () => {
    expect(splitStemAroundQuote('Consider the following assertion : Which of the following is the basis ?', true))
      .toEqual({ lead: 'Consider the following assertion :', after: 'Which of the following is the basis ?' });
    expect(splitStemAroundQuote('Consider : x', false)).toEqual({ lead: 'Consider : x', after: '' });
  });
});

describe('card states across IST days', () => {
  const card = CARDS[0]!;
  it('ore → assembled → running → hardened', () => {
    let s = answerCard(undefined, card, { correct: true, confidence: 'sure', now: T0 });
    expect(s.status).toBe('assembled');
    expect(s.introducedOn).toBe('2026-11-29');
    // Right again the same IST day: still assembled (needs 2 different days).
    s = answerCard(s, card, { correct: true, confidence: 'sure', now: T0 + 3600_000 });
    expect(s.status).toBe('assembled');
    expect(s.correctDays).toEqual(['2026-11-29']);
    s = answerCard(s, card, { correct: true, confidence: 'sure', now: T0 + DAY });
    expect(s.status).toBe('running');
    let t = T0 + DAY;
    for (let i = 0; i < 6 && s.status !== 'hardened'; i++) {
      t = Math.max(s.due, t + DAY);
      s = answerCard(s, card, { correct: true, confidence: 'sure', now: t });
    }
    expect(s.status).toBe('hardened');
    expect(s.fsrs.scheduled_days).toBeGreaterThanOrEqual(7);
    expect(s.introducedOn).toBe('2026-11-29');
  });
  it('the IST day boundary is midnight IST, not UTC', () => {
    const lateIst = Date.parse('2026-11-29T23:50:00+05:30');
    let s = answerCard(undefined, card, { correct: true, confidence: 'sure', now: lateIst });
    s = answerCard(s, card, { correct: true, confidence: 'sure', now: lateIst + 20 * 60_000 }); // 00:10 IST next day
    expect(s.correctDays).toEqual(['2026-11-29', '2026-11-30']);
    expect(s.status).toBe('running');
  });
  it('wrong = Again (due within minutes); a lapse is counted only after the card was once right', () => {
    let s = answerCard(undefined, card, { correct: false, confidence: 'sure', now: T0 });
    expect(s.status).toBe('ore');
    expect(s.lapses).toBe(0);
    expect(s.due - T0).toBeLessThanOrEqual(10 * 60_000);
    s = answerCard(s, card, { correct: true, confidence: 'fifty', now: T0 + 60_000 });
    s = answerCard(s, card, { correct: false, confidence: 'sure', now: T0 + DAY });
    expect(s.lapses).toBe(1);
    expect(s.status).toBe('assembled');
  });
  it('right-but-Guess schedules sooner than right-and-Sure (Hard vs Good)', () => {
    const base = answerCard(undefined, card, { correct: true, confidence: 'sure', now: T0 });
    const later = T0 + DAY;
    const good = answerCard(base, card, { correct: true, confidence: 'sure', now: later });
    const hard = answerCard(base, card, { correct: true, confidence: 'guess', now: later });
    expect(hard.due).toBeLessThan(good.due);
  });
  it('statusFor needs interval ≥ 7 days for hardened', () => {
    expect(statusFor(['a', 'b', 'c'], 6)).toBe('running');
    expect(statusFor(['a', 'b', 'c'], 7)).toBe('hardened');
    expect(statusFor([], 30)).toBe('ore');
  });
  it('a topic is built at ≥ 80% running', () => {
    const topicCards = CARDS.filter((c) => c.topicId === TOPICS[0]!.id); // 10 cards
    const m = new Map<string, CardState>();
    topicCards.slice(0, 7).forEach((c) => m.set(c.id, { ...answerCard(undefined, c, { correct: true, confidence: 'sure', now: T0 }), status: 'running' }));
    expect(isTopicBuilt(topicCards, m)).toBe(false);
    m.set(topicCards[7]!.id, { ...answerCard(undefined, topicCards[7]!, { correct: true, confidence: 'sure', now: T0 }), status: 'hardened' });
    expect(isTopicBuilt(topicCards, m)).toBe(true);
  });
});

describe('Run composition (teach-first, 28 Nov)', () => {
  it('fresh start: only Ore from the first topic, in chapter order; no PYQs before a topic is built', () => {
    const plan = composeRun(input());
    expect(plan.items).toHaveLength(RUN_SIZE);
    expect(plan.items.every((i) => i.kind === 'ore')).toBe(true);
    expect(plan.overtime).toBe(false);
    expect(plan.items.filter((i): i is CardItem => i.kind === 'ore').map((i) => i.card.id)).toEqual(CARDS.slice(0, 10).map((c) => c.id));
  });

  it('PYQs appear only for built topics, at most 2, never padding a short Run', () => {
    const built = new Set(['polity.constituent-assembly']);
    const plan = composeRun(input({ builtTopicIds: built }));
    const pyqs = plan.items.filter((i) => i.kind === 'pyq');
    expect(pyqs.length).toBeLessThanOrEqual(2);
    for (const it of pyqs) if (it.kind === 'pyq') expect(it.q.topicIds.some((t) => built.has(t))).toBe(true);
    // Nothing built and nothing to learn: an empty Run, not a wall of cold PYQs.
    expect(composeRun(input({ activeTopicIds: [] })).items).toHaveLength(0);
  });

  it('due Maintenance comes first (max 5), then Ore', () => {
    const states = new Map<string, CardState>();
    for (const c of CARDS.slice(0, 7)) states.set(c.id, { ...answerCard(undefined, c, { correct: true, confidence: 'sure', now: T0 - DAY }), due: T0 - 1000 });
    const plan = composeRun(input({ states }));
    const kinds = ids(plan.items);
    expect(kinds.filter((k) => k === 'maintenance')).toHaveLength(5);
    expect(kinds.filter((k) => k === 'ore')).toHaveLength(3); // topic 1 has 10 cards, 7 seen
    expect(kinds.indexOf('ore')).toBeGreaterThan(kinds.lastIndexOf('maintenance'));
  });

  it('Ore is taught topic by topic, not interleaved', () => {
    const ore = availableOre(CARDS, new Map(), TOPICS.slice(0, 2).map((t) => t.id));
    const first = CARDS.filter((c) => c.topicId === TOPICS[0]!.id).length;
    expect(ore.slice(0, first).every((c) => c.topicId === TOPICS[0]!.id)).toBe(true);
    expect(ore[first]!.topicId).toBe(TOPICS[1]!.id);
  });

  it('cap: Ore is trimmed to what is left of the daily cap, then Overtime', () => {
    const near = composeRun(input({ newToday: 47 }));
    expect(near.items.filter((i) => i.kind === 'ore')).toHaveLength(3);
    expect(near.overtime).toBe(false);
    const over = composeRun(input({ newToday: 50 }));
    expect(over.overtime).toBe(true);
    expect(over.oreBlocked).toBe('cap');
    expect(over.items.filter((i) => i.kind === 'ore')).toHaveLength(0);
  });

  it('Overtime with seen cards: due first, then review-ahead (max 3, not reviewed today)', () => {
    const states = new Map<string, CardState>();
    CARDS.slice(0, 10).forEach((c, i) => {
      const s = answerCard(undefined, c, { correct: true, confidence: 'sure', now: T0 - 2 * DAY });
      states.set(c.id, { ...s, due: i < 2 ? T0 - 1 : T0 + (i + 1) * DAY, lastReview: T0 - 2 * DAY });
    });
    const plan = composeRun(input({ states, newToday: 50 }));
    const kinds = ids(plan.items);
    expect(kinds.filter((k) => k === 'maintenance')).toHaveLength(2);
    expect(kinds.filter((k) => k === 'ahead')).toHaveLength(3);
    expect(kinds.filter((k) => k === 'pyq')).toHaveLength(0); // nothing built yet
    for (const s of states.values()) s.lastReview = T0 - 60_000;
    expect(ids(composeRun(input({ states, newToday: 50 })).items).filter((k) => k === 'ahead')).toHaveLength(0);
  });

  it('a cap change in Settings takes effect: cap 20 with 20 new today is Overtime', () => {
    expect(composeRun(input({ cap: 20, newToday: 20 })).overtime).toBe(true);
    expect(composeRun(input({ cap: 100, newToday: 50 })).overtime).toBe(false);
  });

  it('no active topic with ore: says why', () => {
    expect(composeRun(input({ activeTopicIds: [] })).oreBlocked).toBe('none');
  });

  it('pickPyqs: only built topics, unseen first, never missing-key', () => {
    const built = new Set(['polity.constituent-assembly']);
    const picked = pickPyqs(PYQS, new Map(), built, 2, seeded());
    expect(picked.map((q) => q.qNo)).toEqual([80]);
    expect(pickPyqs(PYQS, new Map(), new Set(), 5, seeded())).toEqual([]);
    const all = new Set(PYQS.flatMap((q) => q.topicIds));
    expect(pickPyqs(PYQS, new Map(), all, 200, seeded()).some((q) => q.qNo === 89)).toBe(false);
  });

  it('newCardsOn counts by IST introduction date', () => {
    const a = answerCard(undefined, CARDS[0]!, { correct: true, confidence: 'sure', now: T0 });
    const b = answerCard(undefined, CARDS[1]!, { correct: true, confidence: 'sure', now: T0 - DAY });
    expect(newCardsOn([a, b], istDate(T0))).toBe(1);
  });
});

describe('in-run relearning', () => {
  it('a wrong card comes back once, later, with options reshuffled; a right one does not', () => {
    const plan = composeRun(input());
    const first = plan.items.findIndex((i) => i.kind === 'ore');
    const orig = plan.items[first] as CardItem;
    const after = withRetry(plan.items, first, false, seeded(3));
    expect(after).toHaveLength(plan.items.length + 1);
    const retryAt = after.findIndex((i, k) => k > first && i.kind !== 'pyq' && i.card.id === orig.card.id);
    expect(retryAt).toBe(first + 4);
    const retry = after[retryAt] as CardItem;
    expect(retry.retry).toBe(true);
    expect(retry.order).not.toEqual(orig.order);
    expect([...retry.order].sort()).toEqual([0, 1, 2, 3]);
    // The retry answered wrong again does not come back a third time.
    expect(withRetry(after, retryAt, false)).toHaveLength(after.length);
    // Right answers and PYQs never add items.
    expect(withRetry(plan.items, first, true)).toBe(plan.items);
    const withPyq = composeRun(input({ builtTopicIds: new Set(['polity.constituent-assembly']) }));
    const pyqAt = withPyq.items.findIndex((i) => i.kind === 'pyq');
    expect(withRetry(withPyq.items, pyqAt, false)).toBe(withPyq.items);
  });
  it('near the end the retry goes last', () => {
    const plan = composeRun(input());
    const lastCard = plan.items.length - 1 - [...plan.items].reverse().findIndex((i) => i.kind !== 'pyq');
    const after = withRetry(plan.items, lastCard, false, seeded());
    expect((after[after.length - 1] as CardItem).retry).toBe(true);
  });
  it('reshuffle always changes the order', () => {
    const r = () => 0.999999; // a degenerate rng that shuffles to identity
    expect(reshuffle([0, 1, 2, 3], r)).not.toEqual([0, 1, 2, 3]);
  });
});

describe('WIP and machines', () => {
  const byId = (rows: { machine: { topicId: string; status: string } }[]) => Object.fromEntries(rows.map((r) => [r.machine.topicId, r.machine.status]));
  it('first open: topic 1 starts building, the chain behind it stays locked', () => {
    const ch = reconcileMachines(TOPICS, CARDS, new Map(), new Map(), T0);
    expect(byId(ch)).toEqual({
      'polity.constitution-functions': 'building',
      'polity.constitution-authority': 'locked',
      'polity.constituent-assembly': 'locked',
      'polity.objectives-and-borrowings': 'locked',
    });
  });
  it('building → built at 80% running, unlocking and starting the next topic; never downgrades', () => {
    const machines = new Map(reconcileMachines(TOPICS, CARDS, new Map(), new Map(), T0).map((c) => [c.machine.topicId, c.machine]));
    const states = new Map<string, CardState>();
    for (const c of CARDS.filter((x) => x.topicId === TOPICS[0]!.id).slice(0, 8)) {
      let s = answerCard(undefined, c, { correct: true, confidence: 'sure', now: T0 });
      s = answerCard(s, c, { correct: true, confidence: 'sure', now: T0 + DAY });
      states.set(c.id, s);
    }
    const ch = reconcileMachines(TOPICS, CARDS, states, machines, T0 + DAY);
    expect(ch.find((c) => c.machine.topicId === TOPICS[0]!.id)?.event).toBe('built');
    expect(byId(ch)[TOPICS[1]!.id]).toBe('building');
    for (const c of ch) machines.set(c.machine.topicId, c.machine);
    // Cards decay later: a built machine stays built.
    expect(reconcileMachines(TOPICS, CARDS, new Map(), machines, T0 + 30 * DAY).filter((c) => c.machine.topicId === TOPICS[0]!.id)).toEqual([]);
  });
  it('the next topic unlocks as soon as the previous one is fully taught (same day)', () => {
    const machines = new Map(reconcileMachines(TOPICS, CARDS, new Map(), new Map(), T0).map((c) => [c.machine.topicId, c.machine]));
    const states = new Map<string, CardState>();
    for (const c of CARDS.filter((x) => x.topicId === TOPICS[0]!.id)) states.set(c.id, answerCard(undefined, c, { correct: true, confidence: 'sure', now: T0 }));
    const ch = reconcileMachines(TOPICS, CARDS, states, machines, T0);
    expect(byId(ch)[TOPICS[1]!.id]).toBe('building');
    expect(ch.find((c) => c.machine.topicId === TOPICS[0]!.id)).toBeUndefined(); // still building, not built yet
  });
  it('never more than 3 building, and only when requires are built', () => {
    const flat = Array.from({ length: 5 }, (_, i): Topic => ({ ...TOPICS[0]!, id: `t${i}`, requires: [] }));
    const cards = flat.map((t, i): NcertCard => ({ ...CARDS[0]!, id: `c${i}`, topicId: t.id }));
    const ch = reconcileMachines(flat, cards, new Map(), new Map(), T0);
    expect(ch.filter((c) => c.machine.status === 'building')).toHaveLength(WIP_LIMIT);
    const machines = new Map(ch.map((c) => [c.machine.topicId, c.machine]));
    expect(canStart(flat[4]!, machines)).toBe(false);
    expect(canStart(TOPICS[1]!, new Map())).toBe(false);
  });
});
