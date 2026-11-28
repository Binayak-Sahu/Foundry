import { describe, expect, it } from 'vitest';
import { formatMarks, marksFor, netScore, outcomeOf } from './scoring';
import { expected, updateRating, resultScore, START_RATING } from './rating';
import { calibration } from './calibration';
import { daysUntilExam, istDate, previousIstDate } from './time';
import { pickMatch } from './match';
import { isScorable, type Pyq } from './content';
import { isSample } from './sample';

describe('scoring', () => {
  it('+2 / −2/3 / 0', () => {
    expect(marksFor(outcomeOf(1, 1))).toBe(2);
    expect(marksFor(outcomeOf(0, 1))).toBe(-0.6667);
    expect(marksFor(outcomeOf(null, 1))).toBe(0);
  });
  it('net score is exact for multiples of three wrong', () => {
    expect(netScore(['wrong', 'wrong', 'wrong'])).toBe(-2);
    expect(netScore(['correct', 'correct', 'wrong', 'skipped', 'skipped'])).toBe(3.33);
    expect(netScore(['skipped', 'skipped', 'skipped', 'skipped', 'skipped'])).toBe(0);
    expect(netScore(Array(5).fill('correct'))).toBe(10);
  });
  it('formats with a real minus sign', () => {
    expect(formatMarks(2)).toBe('+2');
    expect(formatMarks(-0.6667)).toBe('−0.67');
    expect(formatMarks(0)).toBe('0');
    expect(formatMarks(3.33)).toBe('+3.33');
  });
});

describe('rating', () => {
  it('K = 24 against default difficulty 1000', () => {
    expect(expected(1000, 1000)).toBe(0.5);
    expect(updateRating(START_RATING, 'correct')).toBe(1012);
    expect(updateRating(START_RATING, 'wrong')).toBe(988);
    expect(updateRating(START_RATING, 'skipped')).toBe(994);
  });
  it('a skip equals the expected result of a blind 4-option guess', () => {
    expect(resultScore('skipped')).toBe(0.25 * resultScore('correct') + 0.75 * resultScore('wrong'));
  });
  it('gains shrink as rating rises above difficulty', () => {
    expect(updateRating(1400, 'correct') - 1400).toBeLessThan(updateRating(1000, 'correct') - 1000);
  });
});

describe('calibration', () => {
  it('groups by confidence and ignores skips', () => {
    const rows = calibration([
      { confidence: 'sure', correct: true }, { confidence: 'sure', correct: false }, { confidence: 'sure', correct: true },
      { confidence: 'guess', correct: false }, { confidence: null, correct: null },
    ]);
    expect(rows).toEqual([
      { confidence: 'sure', answered: 3, correct: 2, accuracy: 2 / 3 },
      { confidence: 'fifty', answered: 0, correct: 0, accuracy: null },
      { confidence: 'guess', answered: 1, correct: 0, accuracy: 0 },
    ]);
  });
});

describe('time (IST)', () => {
  it('counts 176 days from 28 Nov 2026 to 23 May 2027', () => {
    expect(daysUntilExam(Date.parse('2026-11-28T12:00:00+05:30'))).toBe(176);
  });
  it('rolls over at IST midnight, not UTC', () => {
    expect(daysUntilExam(Date.parse('2026-11-28T18:29:00Z'))).toBe(176); // 23:59 IST
    expect(daysUntilExam(Date.parse('2026-11-28T18:31:00Z'))).toBe(175); // 00:01 IST next day
    expect(istDate(Date.parse('2026-11-28T18:31:00Z'))).toBe('2026-11-29');
    expect(daysUntilExam(Date.parse('2027-05-23T09:30:00+05:30'))).toBe(0);
    expect(previousIstDate('2027-03-01')).toBe('2027-02-28');
  });
});

const q = (id: string, extra: Partial<Pyq> = {}): Pyq => ({
  id, year: null, paper: 'GS1', qNo: 1, stem: 's', statements: [], options: ['a', 'b', 'c', 'd'], answer: 0,
  answerSource: 'sample', origin: 'sample', topicIds: [], tagOrigin: 'sample', retired: false, ...extra,
});

describe('match picking', () => {
  it('never picks missing-key or retired questions', () => {
    expect(isScorable(q('x', { answerSource: 'missing', answer: null }))).toBe(false);
    expect(isScorable(q('x', { retired: true }))).toBe(false);
    const pool = [q('a'), q('b', { answerSource: 'missing', answer: null }), q('c', { retired: true }), q('d')];
    expect(pickMatch(pool, new Map()).map((p) => p.id).sort()).toEqual(['a', 'd']);
  });
  it('prefers unseen, then least recently seen', () => {
    const pool = ['q1', 'q2', 'q3', 'q4', 'q5', 'q6', 'q7'].map((id) => q(id));
    const seen = new Map([['q1', 100], ['q2', 50], ['q3', 10]]);
    const ids = pickMatch(pool, seen).map((p) => p.id).sort();
    expect(ids).toEqual(['q3', 'q4', 'q5', 'q6', 'q7']);
  });
  it('picks 5 distinct questions', () => {
    const pool = Array.from({ length: 25 }, (_, i) => q(`sample-q${i}`));
    const ids = pickMatch(pool, new Map()).map((p) => p.id);
    expect(new Set(ids).size).toBe(5);
  });
});

describe('sample ids', () => {
  it('isSample', () => {
    expect(isSample('sample-q01')).toBe(true);
    expect(isSample('pyq-2019-gs1-q037')).toBe(false);
  });
});
