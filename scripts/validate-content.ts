// Validates generated content and prints counts. Exits 1 on any error.
// Phase 2 (sample) version; Phase 1a extends it for real PYQs and the manifest.
import { existsSync, readFileSync } from 'node:fs';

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
console.log('pyq: none yet (Phase 1)');

if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log('content OK');
