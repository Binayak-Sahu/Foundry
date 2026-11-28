// Splits PYQ statements into display groups: "1." numbered, "I." Roman, "A." lettered (match-the-list).
// Pure presentation; the content text is never changed.

export type MarkerKind = 'number' | 'roman' | 'letter' | 'none';
export type StatementItem = { marker: string; text: string };
export type StatementGroup = { kind: MarkerKind; label?: string; items: StatementItem[] };

const ROMAN = /^([IVX]{1,4})\.\s+/;
const NUMBER = /^(\d{1,2})\.\s+/;
const LETTER = /^([A-H])\.\s+/;

export function parseStatement(s: string): { kind: MarkerKind; marker: string; text: string } {
  const t = s.trim();
  let m = NUMBER.exec(t);
  if (m) return { kind: 'number', marker: `${m[1]}.`, text: t.slice(m[0].length) };
  m = ROMAN.exec(t);
  if (m) return { kind: 'roman', marker: `${m[1]}.`, text: t.slice(m[0].length) };
  m = LETTER.exec(t);
  if (m) return { kind: 'letter', marker: `${m[1]}.`, text: t.slice(m[0].length) };
  return { kind: 'none', marker: '', text: t };
}

/** Consecutive statements with the same marker kind form a group. A lettered group followed by a numbered one is List I / List II. */
export function groupStatements(statements: string[]): StatementGroup[] {
  const groups: StatementGroup[] = [];
  for (const s of statements) {
    const p = parseStatement(s);
    const last = groups[groups.length - 1];
    if (last && last.kind === p.kind) last.items.push({ marker: p.marker, text: p.text });
    else groups.push({ kind: p.kind, items: [{ marker: p.marker, text: p.text }] });
  }
  for (let i = 0; i + 1 < groups.length; i++) {
    if (groups[i]!.kind === 'letter' && groups[i + 1]!.kind === 'number') {
      groups[i]!.label = 'List I';
      groups[i + 1]!.label = 'List II';
    }
  }
  return groups;
}

/** Options like "A-3, B-1, C-2, D-4" (match-the-list codes) get the mono number style. */
export function isMatchCode(option: string): boolean {
  return /^[A-H]\s*-\s*\d(\s*,\s*[A-H]\s*-\s*\d)+$/.test(option.trim());
}

/**
 * When a question has a quote, its stem holds a lead-in and the real question, joined by " : "
 * ("Consider the following assertion : Which of the following ..."). The quote goes between them.
 */
export function splitStemAroundQuote(stem: string, hasQuote: boolean): { lead: string; after: string } {
  if (!hasQuote) return { lead: stem, after: '' };
  const i = stem.indexOf(' : ');
  if (i < 0) return { lead: stem, after: '' };
  return { lead: stem.slice(0, i + 2).trim(), after: stem.slice(i + 3).trim() };
}
