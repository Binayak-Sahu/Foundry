import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Screen } from '../../ui/Screen';
import { Button } from '../../ui/Button';
import { ActionBar } from '../../ui/ActionBar';
import { Meter } from '../../ui/Meter';
import { FeedbackSheet } from '../../ui/FeedbackSheet';
import { db } from '../../db/dexie';
import type { Confidence } from '../../db/types';
import type { Pyq } from '../../engine/content';
import { formatMarks, marksFor, outcomeOf, type Outcome } from '../../engine/scoring';
import { pickMatch } from '../../engine/match';
import { XP_MATCH_COMPLETE, XP_PER_CORRECT } from '../../engine/xp';
import { loadQuestionPool } from './loadQuestions';
import { getRating, lastSeenMap, recordAnswer, recordMatchComplete } from './progress';
import { QuestionView } from './QuestionView';
import { ConfidencePicker } from './ConfidencePicker';
import { ResultsView, type AnswerRecord } from './ResultsView';

type Phase = { kind: 'loading' } | { kind: 'error'; message: string } | { kind: 'playing' } | { kind: 'results' };

export function MatchScreen() {
  const navigate = useNavigate();
  const [phase, setPhase] = useState<Phase>({ kind: 'loading' });
  const [questions, setQuestions] = useState<Pyq[]>([]);
  const [index, setIndex] = useState(0);
  const [chosen, setChosen] = useState<number | null>(null);
  const [confidence, setConfidence] = useState<Confidence | null>(null);
  const [revealed, setRevealed] = useState<Outcome | null>(null);
  const [answers, setAnswers] = useState<AnswerRecord[]>([]);
  const [ratingStart, setRatingStart] = useState(1000);
  const [ratingNow, setRatingNow] = useState(1000);
  const [saving, setSaving] = useState(false);
  const shownAt = useRef(Date.now());

  const start = useCallback(async (isCancelled: () => boolean = () => false) => {
    setPhase({ kind: 'loading' });
    try {
      const [pool, seen, rating] = await Promise.all([loadQuestionPool(), lastSeenMap(db), getRating(db)]);
      if (isCancelled()) return;
      const picked = pickMatch(pool, seen);
      if (picked.length === 0) throw new Error('No scored questions are available yet.');
      setQuestions(picked);
      setIndex(0);
      setChosen(null);
      setConfidence(null);
      setRevealed(null);
      setAnswers([]);
      setRatingStart(rating.value);
      setRatingNow(rating.value);
      shownAt.current = Date.now();
      setPhase({ kind: 'playing' });
    } catch (e) {
      if (!isCancelled()) setPhase({ kind: 'error', message: (e as Error).message });
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    void start(() => cancelled);
    return () => {
      cancelled = true;
    };
  }, [start]);

  const q = questions[index];

  async function submit(skip: boolean) {
    if (!q || q.answer === null || revealed || saving) return;
    const pick = skip ? null : chosen;
    const outcome = outcomeOf(pick, q.answer);
    setSaving(true);
    try {
      const now = Date.now();
      const { rating } = await recordAnswer(db, { pyqId: q.id, chosen: pick, confidence: skip ? null : confidence, outcome, ms: now - shownAt.current, now });
      setRatingNow(rating);
      if (skip) setChosen(null);
      setAnswers((a) => [...a, { q, chosen: pick, confidence: skip ? null : confidence, outcome }]);
      setRevealed(outcome);
    } finally {
      setSaving(false);
    }
  }

  async function next() {
    if (index + 1 < questions.length) {
      setIndex(index + 1);
      setChosen(null);
      setConfidence(null);
      setRevealed(null);
      shownAt.current = Date.now();
      window.scrollTo({ top: 0 });
    } else {
      await recordMatchComplete(db, Date.now());
      setRevealed(null);
      setPhase({ kind: 'results' });
      window.scrollTo({ top: 0 });
    }
  }

  if (phase.kind === 'results') {
    const xp = XP_MATCH_COMPLETE + XP_PER_CORRECT * answers.filter((a) => a.outcome === 'correct').length;
    return <ResultsView answers={answers} ratingStart={ratingStart} ratingEnd={ratingNow} xp={xp} onAgain={() => void start()} onHome={() => navigate('/')} />;
  }

  const ready = chosen !== null && confidence !== null;
  const hint = revealed ? '' : chosen === null ? 'Pick an answer, or skip for 0.' : confidence === null ? 'Now tag how sure you are.' : 'Ready to submit.';

  return (
    <Screen title={phase.kind === 'playing' ? `Question ${index + 1} of ${questions.length}` : 'Match'} back="/" backLabel="Quit match" bar compact>
      {phase.kind === 'loading' && <p className="secondary">Loading questions…</p>}
      {phase.kind === 'error' && <p role="alert">{phase.message}</p>}
      {phase.kind === 'playing' && q && (
        <>
          <div className="match-head">
            <div className="match-head-row">
              <div className="match-progress"><Meter compact tone="accent" label="Match progress" value={answers.length} max={questions.length} /></div>
              <span className="t-meta">Rating <span className="num">{Math.round(ratingNow)}</span></span>
            </div>
          </div>
          <div className="stack">
            <QuestionView q={q} chosen={chosen} revealed={revealed !== null} onChoose={(i) => setChosen(i === chosen ? null : i)} />
            <ConfidencePicker value={confidence} onChange={setConfidence} disabled={revealed !== null} />
          </div>
          <ActionBar hint={hint}>
            <Button tone="neutral" wrapClassName="btn-narrow" disabled={revealed !== null || saving} onClick={() => void submit(true)}>Skip</Button>
            <Button tone="accent" disabled={!ready || revealed !== null || saving} onClick={() => void submit(false)}>Submit</Button>
          </ActionBar>
          <FeedbackSheet
            open={revealed !== null}
            verdict={revealed === 'skipped' ? 'skipped' : revealed === 'correct' ? 'correct' : 'wrong'}
            marks={formatMarks(marksFor(revealed ?? 'skipped'))}
            year={q.year ?? undefined}
            sample={q.origin === 'sample'}
            ai={q.explanation?.origin === 'ai'}
            explanation={q.explanation?.text ?? 'No explanation yet.'}
            continueLabel={index + 1 < questions.length ? 'Next question' : 'See results'}
            onContinue={() => void next()}
          />
        </>
      )}
    </Screen>
  );
}
