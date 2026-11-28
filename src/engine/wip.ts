// Topic machines and the WIP limit (PRD "Finish before starting"). Pure.
import type { CardState, Machine } from '../db/types';
import type { NcertCard, Topic } from './content';
import { isTopicBuilt } from './cards';

/** Taught = every live card of the topic has been shown at least once (it has a saved state). */
export function isTopicTaught(topicCards: NcertCard[], states: Map<string, CardState>): boolean {
  const live = topicCards.filter((c) => !c.retired);
  return live.length > 0 && live.every((c) => states.has(c.id));
}

export const WIP_LIMIT = 3;

export type MachineChange = { machine: Machine; event: 'built' | 'available' | 'started' | 'created' };

/**
 * Brings machine rows in line with card progress, in content order:
 * building → built when ≥ 80% of cards are running; locked → available when every `requires` is built or fully taught
 * (28 Nov: you can keep learning the next topic the same day); then auto-starts available topics until WIP_LIMIT are
 * being taught (building but not yet fully taught). Statuses are never downgraded.
 */
export function reconcileMachines(
  topics: Topic[], cards: NcertCard[], states: Map<string, CardState>, machines: Map<string, Machine>, now: number,
): MachineChange[] {
  const live = topics.filter((t) => !t.retired);
  const cur = new Map(machines);
  const changes = new Map<string, MachineChange>();
  const set = (m: Machine, event: MachineChange['event']) => {
    cur.set(m.topicId, m);
    changes.set(m.topicId, { machine: m, event }); // last event wins; the row is what gets saved
  };
  const byTopic = new Map<string, NcertCard[]>();
  for (const c of cards) byTopic.set(c.topicId, [...(byTopic.get(c.topicId) ?? []), c]);

  for (const t of live) {
    if (!cur.has(t.id)) set({ topicId: t.id, status: 'locked' }, 'created');
  }
  // Built and availability can cascade down a chain, so repeat until stable (chains are short).
  for (let pass = 0; pass < live.length + 1; pass++) {
    let moved = false;
    for (const t of live) {
      const m = cur.get(t.id)!;
      if (m.status === 'building' && isTopicBuilt(byTopic.get(t.id) ?? [], states)) {
        set({ ...m, status: 'built', builtAt: now }, 'built');
        moved = true;
      } else if (m.status === 'locked' && t.requires.every((r) => cur.get(r)?.status === 'built' || isTopicTaught(byTopic.get(r) ?? [], states))) {
        set({ ...m, status: 'available' }, 'available');
        moved = true;
      }
    }
    if (!moved) break;
  }
  let building = live.filter((t) => cur.get(t.id)?.status === 'building' && !isTopicTaught(byTopic.get(t.id) ?? [], states)).length;
  for (const t of live) {
    if (building >= WIP_LIMIT) break;
    const m = cur.get(t.id)!;
    if (m.status === 'available' && (byTopic.get(t.id) ?? []).some((c) => !c.retired)) {
      set({ ...m, status: 'building', startedAt: now }, 'started');
      building++;
    }
  }
  return [...changes.values()];
}

/** The WIP rule itself: can this topic start now? */
export function canStart(topic: Topic, machines: Map<string, Machine>): boolean {
  const building = [...machines.values()].filter((m) => m.status === 'building').length;
  return building < WIP_LIMIT && topic.requires.every((r) => machines.get(r)?.status === 'built');
}
