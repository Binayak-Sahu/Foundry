// Validates generated content and prints counts. Exits 1 on any error.
// Phase 2 (sample) version; Phase 1a extends it for real PYQs and the manifest.
import { existsSync, readFileSync, readdirSync } from 'node:fs';

const errors: string[] = [];
const err = (m: string) => errors.push(m);
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

const SAMPLE = 'public/content/sample/pyq-sample.json';
if (existsSync(SAMPLE)) {
  const qs = JSON.parse(readFileSync(SAMPLE, 'utf8')) as Record<string, unknown>[];
  const ids = new Set<string>();
  for (const q of qs) {
    const id = String(q.id);
    if (!/^sample-q\d{2}$/.test(id)) err(`${id}: id must be sample-qNN`);
    if (ids.has(id)) err(`${id}: duplicate id`);
    ids.add(id);
    if (q.year !== null) err(`${id}: sample year must be null`);
    if (q.answerSource !== 'sample' || q.origin !== 'sample') err(`${id}: answerSource and origin must be "sample"`);
    if (q.paper !== 'GS1') err(`${id}: paper must be GS1`);
    const opts = q.options as unknown[];
    if (!Array.isArray(opts) || opts.length !== 4) err(`${id}: needs 4 options`);
    if (typeof q.answer !== 'number' || q.answer < 0 || q.answer > 3) err(`${id}: answer must be 0–3`);
    if (!Array.isArray(q.statements)) err(`${id}: statements must be an array`);
    if (typeof q.stem !== 'string' || !q.stem) err(`${id}: empty stem`);
    const text = [q.stem, ...(q.statements as string[]), ...(opts as string[])].join(' ');
    if (!/sample/i.test(text)) err(`${id}: sample text must say "sample"`);
  }
  const long = qs.filter((q) => words(String(q.stem)) > 80).length;
  console.log(`sample: ${qs.length} questions (${long} with stems over 80 words)`);
  if (qs.length !== 25) err(`sample: expected 25 questions, found ${qs.length}`);
  if (long < 5) err(`sample: expected at least 5 long stems, found ${long}`);
} else {
  console.log('sample: none');
}
// ---- Real content (added 28 Nov 2026: generated in the Claude chat from Bink's uploads) ----
const PYQ_DIR = 'public/content/pyq';
const allPyq: Record<string, unknown>[] = [];
if (existsSync(PYQ_DIR)) {
  for (const f of readdirSync(PYQ_DIR).filter((x) => x.endsWith('.json'))) {
    const qs = JSON.parse(readFileSync(`${PYQ_DIR}/${f}`, 'utf8')) as Record<string, unknown>[];
    const ids = new Set<string>();
    for (const q of qs) {
      const id = String(q.id);
      if (!/^pyq-\d{4}-gs1-q\d{3}$/.test(id)) err(`${id}: bad pyq id`);
      if (ids.has(id)) err(`${id}: duplicate id`);
      ids.add(id);
      const opts = q.options as unknown[];
      if (!Array.isArray(opts) || opts.length !== 4) err(`${id}: needs 4 options`);
      if (q.answer !== null && (typeof q.answer !== 'number' || q.answer < 0 || q.answer > 3)) err(`${id}: answer must be 0–3 or null`);
      if (q.answer === null && q.answerSource !== 'missing') err(`${id}: null answer must have answerSource "missing"`);
      if (q.answer !== null && q.answerSource !== 'upsc-official') err(`${id}: answered PYQ must be upsc-official`);
      if (!Array.isArray(q.statements)) err(`${id}: statements must be an array`);
      if (typeof q.stem !== 'string' || !q.stem) err(`${id}: empty stem`);
    }
    const scored = qs.filter((q) => q.answer !== null).length;
    console.log(`pyq ${f}: ${qs.length} questions, ${scored} scored`);
    if (qs.length !== 100) err(`pyq ${f}: expected 100 questions, found ${qs.length}`);
    allPyq.push(...qs);
  }
} else {
  console.log('pyq: none');
}
const TOPICS = 'public/content/topics.json';
const topicIds = new Set<string>();
if (existsSync(TOPICS)) {
  const ts = JSON.parse(readFileSync(TOPICS, 'utf8')) as { id: string; requires: string[] }[];
  for (const t of ts) topicIds.add(t.id);
  for (const t of ts) for (const r of t.requires) if (!topicIds.has(r)) err(`${t.id}: requires unknown topic ${r}`);
  console.log(`topics: ${ts.length}`);
}
type Card = { id: string; topicId: string; text: string; source?: { page?: unknown }; check?: { origin?: string; options?: unknown[]; answer?: unknown } };
const CARD_DIR = 'public/content/cards';
if (existsSync(CARD_DIR)) {
  for (const f of readdirSync(CARD_DIR).filter((x) => x.endsWith('.json'))) {
    const cs = JSON.parse(readFileSync(`${CARD_DIR}/${f}`, 'utf8')) as Card[];
    const ids = new Set<string>();
    for (const c of cs) {
      const id = String(c.id);
      if (ids.has(id)) err(`${id}: duplicate id`);
      ids.add(id);
      if (!topicIds.has(c.topicId)) err(`${id}: unknown topic ${c.topicId}`);
      if (words(String(c.text)) > 90) err(`${id}: text over 90 words`);
      if (typeof c.source?.page !== 'number') err(`${id}: missing source page`);
      if (c.check?.origin !== 'ai') err(`${id}: check must be marked origin "ai"`);
      if (!Array.isArray(c.check?.options) || c.check?.options.length !== 4) err(`${id}: check needs 4 options`);
      const a = c.check?.answer;
      if (typeof a !== 'number' || a < 0 || a > 3) err(`${id}: check answer 0–3`);
    }
    console.log(`cards ${f}: ${cs.length}`);
  }
}
const MAN = 'public/content/manifest.json';
if (existsSync(MAN)) {
  const m = JSON.parse(readFileSync(MAN, 'utf8')) as { counts: { pyq: number } };
  if (m.counts.pyq !== allPyq.length) err(`manifest says ${m.counts.pyq} pyq, found ${allPyq.length}`);
}

if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log('content OK');
