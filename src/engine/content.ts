// Static content shapes (DATA_MODEL.md "Content"). Read-only; generated in the Claude chat, never edited here.

export type AnswerSource = 'upsc-official' | 'missing' | 'sample';

export type Pyq = {
  id: string;
  year: number | null; // null only for sample questions
  paper: 'GS1';
  series?: string;
  qNo: number;
  stem: string;
  quote?: string; // optional italic assertion shown after the stem's lead-in
  statements: string[]; // numbered "1.", Roman "I." or lettered "A." (match-the-list)
  ask?: string; // the line after the statements, e.g. "Which of the statements given above is/are correct?"
  options: string[];
  answer: number | null; // 0-based option index (a = 0); null when the key is missing
  answerSource: AnswerSource;
  dropped?: boolean;
  subject?: string;
  origin?: 'sample';
  topicIds: string[];
  tagOrigin: 'ai' | 'sample';
  explanation?: { text: string; origin: 'ai' | 'sample'; cardIds: string[] };
  source?: { paper: string; key: string };
  retired: boolean;
};

export type NcertSource = { book: string; class: number; chapter: number; chapterTitle?: string; page: number };

export type NcertCard = {
  id: string;
  topicId: string;
  text: string;
  textOrigin?: 'paraphrase' | 'ncert';
  source: NcertSource;
  check: { prompt: string; options: string[]; answer: number; origin: 'ai' };
  retired: boolean;
};

export type Topic = {
  id: string;
  subject: string;
  tier: number;
  title: string;
  requires: string[];
  sources: { book: string; class: number; chapter: number; chapterTitle?: string; pages: string }[];
  pyqWeight: number | null;
  retired: boolean;
};

export type Manifest = { contentVersion: number; generatedAt: string; counts: Record<string, number>; sources?: string[] };

export type Content = { pyqs: Pyq[]; cards: NcertCard[]; topics: Topic[]; manifest: Manifest };

/**
 * Only real questions with an official key can be scored. "missing" (and dropped) is practice-only and
 * never scored (CLAUDE.md). Sample placeholders are no longer scored now that real PYQs exist.
 */
export function isScorable(q: Pyq): boolean {
  return !q.retired && !q.dropped && q.answer !== null && q.answerSource === 'upsc-official';
}

/** "NCERT Class 11, Ch 1, p. 3" */
export function citeCard(c: NcertCard): string {
  return `NCERT Class ${c.source.class}, Ch ${c.source.chapter}, p. ${c.source.page}`;
}

/** First sentence of a card: the Maintenance reveal's "key line". */
export function keyLine(text: string): string {
  const m = /^(.+?[.!?])(\s|$)/.exec(text.trim());
  return m ? m[1]! : text.trim();
}
