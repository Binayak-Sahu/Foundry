import { isScorable, type Pyq } from './content';

export const MATCH_SIZE = 5;

/**
 * Picks the questions for one Match. Until topics exist (Phase 3) there are no bottlenecks to weight
 * toward, so: never-seen questions first, then the ones seen longest ago; ties shuffled.
 */
export function pickMatch(pool: Pyq[], lastSeen: Map<string, number>, rng: () => number = Math.random, size = MATCH_SIZE): Pyq[] {
  const scorable = pool.filter(isScorable);
  const keyed = scorable.map((q) => ({ q, seen: lastSeen.get(q.id) ?? -1, tie: rng() }));
  keyed.sort((a, b) => a.seen - b.seen || a.tie - b.tie);
  const picked = keyed.slice(0, size).map((k) => k.q);
  // Shuffle the final order so the oldest question isn't always first.
  for (let i = picked.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [picked[i], picked[j]] = [picked[j]!, picked[i]!];
  }
  return picked;
}
