// Generates public/content/sample/pyq-sample.json: 25 PLACEHOLDER questions in UPSC formats.
// They contain NO real facts: every topic, statement and option is an obvious placeholder.
// Run: npm run content:sample
import { mkdirSync, writeFileSync } from 'node:fs';

type Q = {
  id: string; year: null; paper: 'GS1'; qNo: number; stem: string; statements: string[]; ask?: string;
  options: string[]; answer: number; answerSource: 'sample'; origin: 'sample'; topicIds: string[];
  tagOrigin: 'sample'; explanation: { text: string; origin: 'sample'; cardIds: string[] }; retired: false;
};

const L = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
const TWO = ['1 only', '2 only', 'Both 1 and 2', 'Neither 1 nor 2'];
const HOW_MANY = ['Only one', 'Only two', 'All three', 'None'];
const PAIRS = ['Only one pair', 'Only two pairs', 'All three pairs', 'None of the pairs'];
const AR = [
  'Both Statement-I and Statement-II are correct and Statement-II explains Statement-I',
  'Both Statement-I and Statement-II are correct, but Statement-II does not explain Statement-I',
  'Statement-I is correct, but Statement-II is incorrect',
  'Statement-I is incorrect, but Statement-II is correct',
];
const LONG_LEAD =
  'This is a deliberately long sample stem used only to test how the Match screen lays out lengthy questions on a phone. ' +
  'It describes Sample Topic X in neutral placeholder words so that nobody mistakes it for study material. ' +
  'A real question of this length usually sets up a scenario, quotes a passage, or lists several conditions before asking anything. ' +
  'Here every clause is filler: sample clause one, sample clause two, sample clause three, and sample clause four, ' +
  'followed by a closing remark that still carries no information at all about any real subject.';

const qs: Omit<Q, 'id' | 'qNo' | 'year' | 'paper' | 'answerSource' | 'origin' | 'topicIds' | 'tagOrigin' | 'retired' | 'explanation'>[] = [];

// 6 plain MCQ
for (let i = 0; i < 6; i++) {
  qs.push({
    stem: `Which one of the following best describes Sample Term ${L[i]}?`,
    statements: [],
    options: [1, 2, 3, 4].map((k) => `Sample description ${k}`),
    answer: i % 4,
  });
}
// 5 two-statement
for (let i = 0; i < 5; i++) {
  qs.push({
    stem: `Consider the following statements about Sample Topic ${L[i]}:`,
    statements: ['1. Sample statement one.', '2. Sample statement two.'],
    ask: 'Which of the statements given above is/are correct?',
    options: TWO,
    answer: (i + 1) % 4,
  });
}
// 5 three-statement "how many"
for (let i = 0; i < 5; i++) {
  qs.push({
    stem: `Consider the following statements regarding Sample Topic ${L[i + 2]}:`,
    statements: ['1. Sample statement one.', '2. Sample statement two.', '3. Sample statement three.'],
    ask: 'How many of the above statements are correct?',
    options: HOW_MANY,
    answer: (i + 2) % 4,
  });
}
// 4 match-the-pairs
for (let i = 0; i < 4; i++) {
  qs.push({
    stem: 'Consider the following pairs:',
    statements: ['1. Sample item P : Sample match P', '2. Sample item Q : Sample match Q', '3. Sample item R : Sample match R'],
    ask: 'How many of the pairs given above are correctly matched?',
    options: PAIRS,
    answer: (i + 3) % 4,
  });
}
// 5 assertion–reason
for (let i = 0; i < 5; i++) {
  qs.push({
    stem: 'Consider the following statements:',
    statements: [`Statement-I: Sample assertion about Sample Topic ${L[i]}.`, `Statement-II: Sample reason about Sample Topic ${L[i]}.`],
    ask: 'Which one of the following is correct in respect of the above statements?',
    options: AR,
    answer: i % 4,
  });
}

// Make 5 of them long (stem > 80 words): one of each format.
for (const idx of [0, 6, 11, 16, 20]) {
  const q = qs[idx]!;
  q.stem = `${LONG_LEAD} ${q.stem}`;
}

const out: Q[] = qs.map((q, i) => {
  const n = String(i + 1).padStart(2, '0');
  return {
    id: `sample-q${n}`,
    year: null,
    paper: 'GS1',
    qNo: i + 1,
    ...q,
    answerSource: 'sample',
    origin: 'sample',
    topicIds: [],
    tagOrigin: 'sample',
    explanation: {
      text: `Sample explanation. The keyed answer for this placeholder is (${'abcd'[q.answer]}). Sample questions test the app, not your knowledge.`,
      origin: 'sample',
      cardIds: [],
    },
    retired: false,
  };
});

mkdirSync('public/content/sample', { recursive: true });
writeFileSync('public/content/sample/pyq-sample.json', `${JSON.stringify(out, null, 2)}\n`);
console.log(`wrote ${out.length} sample questions`);
