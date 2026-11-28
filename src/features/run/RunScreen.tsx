import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Timer } from 'lucide-react';
import { Screen } from '../../ui/Screen';
import { Button } from '../../ui/Button';
import { ActionBar } from '../../ui/ActionBar';
import { Meter } from '../../ui/Meter';
import { Chip } from '../../ui/Chip';
import { FeedbackSheet } from '../../ui/FeedbackSheet';
import { db } from '../../db/dexie';
import type { CardStatus, Confidence } from '../../db/types';
import type { Content } from '../../engine/content';
import { formatMarks, marksFor, outcomeOf, type Outcome } from '../../engine/scoring';
import { withRetry, type RunItem } from '../../engine/run';
import { XP_PER_CORRECT, XP_RUN_COMPLETE } from '../../engine/xp';
import { getRating, recordAnswer, recordRunComplete } from '../match/progress';
import { QuestionView } from '../match/QuestionView';
import { ConfidencePicker } from '../match/ConfidencePicker';
import { loadContent } from './content';
import { recordCardAnswer, startRun } from './runStore';
import { CardQuestion } from './CardQuestion';
import { TeachCard } from './TeachCard';
import { CardCiteChip, CardReveal, PyqReveal } from './Reveal';
import { RunResults, type RunRecord } from './RunResults';

type Phase = { kind: 'loading' } | { kind: 'error'; message: string } | { kind: 'playing' } | { kind: 'results' };
type Revealed =
  | { kind: 'card'; correct: boolean; before: CardStatus; after: CardStatus }
  | { kind: 'pyq'; outcome: Outcome };

export function RunScreen() {
  const navigate = useNavigate();
  const [phase, setPhase] = useState<Phase>({ kind: 'loading' });
  const [content, setContent] = useState<Content | null>(null);
  const [items, setItems] = useState<RunItem[]>([]);
  const [overtime, setOvertime] = useState(false);
  const [oreBlocked, setOreBlocked] = useState<'cap' | 'none' | null>(null);
  const [index, setIndex] = useState(0);
  const [chosen, setChosen] = useState<number | null>(null);
  const [confidence, setConfidence] = useState<Confidence | null>(null);
  const [revealed, setRevealed] = useState<Revealed | null>(null);
  const [records, setRecords] = useState<RunRecord[]>([]);
  const [built, setBuilt] = useState<string[]>([]);
  const [ratingStart, setRatingStart] = useState(1000);
  const [ratingNow, setRatingNow] = useState(1000);
  const [saving, setSaving] = useState(false);
  const [taught, setTaught] = useState(false);
  const shownAt = useRef(Date.now());

  const start = useCallback(async (isCancelled: () => boolean = () => false) => {
    setPhase({ kind: 'loading' });
    try {
      const c = await loadContent();
      const [plan, rating] = await Promise.all([startRun(db, c, Date.now()), getRating(db)]);
      if (isCancelled()) return;
      if (plan.items.length === 0) throw new Error('Nothing to practise yet.');
      setContent(c);
      setItems(plan.items);
      setOvertime(plan.overtime);
      setOreBlocked(plan.oreBlocked);
      setIndex(0);
      setChosen(null);
      setConfidence(null);
      setRevealed(null);
      setTaught(false);
      setRecords([]);
      setBuilt([]);
      setRatingStart(rating.value);
      setRatingNow(rating.value);
      shownAt.current = Date.now();
      setPhase({ kind: 'playing' });
      window.scrollTo({ top: 0 });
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

  const item = items[index];

  async function submit(skip: boolean) {
    if (!item || !content || revealed || saving) return;
    setSaving(true);
    try {
      const now = Date.now();
      if (item.kind === 'pyq') {
        if (item.q.answer === null) return;
        const pick = skip ? null : chosen;
        const outcome = outcomeOf(pick, item.q.answer);
        const conf = skip ? null : confidence;
        const { rating } = await recordAnswer(db, { pyqId: item.q.id, chosen: pick, confidence: conf, outcome, ms: now - shownAt.current, now, mode: 'run' });
        setRatingNow(rating);
        if (skip) setChosen(null);
        setRecords((r) => [...r, { item, outcome, confidence: conf }]);
        setRevealed({ kind: 'pyq', outcome });
      } else {
        if (chosen === null) return;
        const correct = item.order[chosen] === item.card.check.answer;
        const res = await recordCardAnswer(db, content, { card: item.card, correct, confidence, now });
        if (res.builtTopics.length) setBuilt((b) => [...b, ...res.builtTopics.filter((t) => !b.includes(t))]);
        setRecords((r) => [...r, { item, outcome: correct ? 'correct' : 'wrong', confidence, before: res.before, after: res.after }]);
        setRevealed({ kind: 'card', correct, before: res.before, after: res.after });
      }
    } finally {
      setSaving(false);
    }
  }

  async function next() {
    if (!revealed) return;
    const nextItems = revealed.kind === 'card' ? withRetry(items, index, revealed.correct) : items;
    setItems(nextItems);
    if (index + 1 < nextItems.length) {
      setIndex(index + 1);
      setTaught(false);
      setChosen(null);
      setConfidence(null);
      setRevealed(null);
      shownAt.current = Date.now();
      window.scrollTo({ top: 0 });
    } else {
      await recordRunComplete(db, Date.now());
      setRevealed(null);
      setPhase({ kind: 'results' });
      window.scrollTo({ top: 0 });
    }
  }

  if (phase.kind === 'results' && content) {
    const xp = XP_RUN_COMPLETE + XP_PER_CORRECT * records.filter((r) => r.outcome === 'correct').length;
    return (
      <RunResults records={records} content={content} built={built} overtime={overtime} ratingStart={ratingStart} ratingEnd={ratingNow} xp={xp}
        onNext={() => void start()} onEnd={() => navigate('/')} />
    );
  }

  // New cards are taught first; their question checks the card just read, so no confidence tag is needed.
  const teaching = item?.kind === 'ore' && !item.retry && !taught;
  const needsConfidence = item?.kind !== 'ore';
  const ready = chosen !== null && (confidence !== null || !needsConfidence);
  const isPyq = item?.kind === 'pyq';
  const hint = revealed ? '' : teaching ? 'Read it once. One quick question follows.'
    : chosen === null ? (isPyq ? 'Pick an answer, or skip for 0.' : item?.kind === 'ore' ? 'Answer from the card you just read.' : 'What do you remember?')
    : needsConfidence && confidence === null ? 'Now tag how sure you are.' : 'Ready to submit.';
  const topicTitle = (id: string) => content?.topics.find((t) => t.id === id)?.title ?? id;
  const last = index + 1 >= items.length && !(revealed?.kind === 'card' && !revealed.correct && item?.kind !== 'pyq' && !item?.retry);

  return (
    <Screen title={phase.kind === 'playing' ? `${overtime ? 'Overtime' : 'Run'} · ${index + 1} of ${items.length}` : 'Run'} back="/" backLabel="End run" bar compact>
      {phase.kind === 'loading' && <p className="secondary">Loading the Run…</p>}
      {phase.kind === 'error' && <p role="alert">{phase.message}</p>}
      {phase.kind === 'playing' && item && (
        // Keyed by position so each item mounts fresh (scroll, sheet, reveal state).
        <Fragment key={index}>
          <div className="match-head">
            <div className="match-head-row">
              <div className="match-progress"><Meter compact tone="accent" label="Run progress" value={records.length} max={items.length} /></div>
              {overtime && <Chip icon={<Timer size={14} aria-hidden="true" />}>Overtime</Chip>}
              <span className="t-meta">Rating <span className="num">{Math.round(ratingNow)}</span></span>
            </div>
            {index === 0 && oreBlocked === 'none' && !overtime && (
              <p className="t-meta">No new cards right now: you have read everything available. Add more chapters to keep learning.</p>
            )}
          </div>
          {teaching ? (
            <>
              <div className="stack"><TeachCard item={item} topicTitle={topicTitle(item.card.topicId)} /></div>
              <ActionBar hint={hint}>
                <Button tone="ink" onClick={() => { setTaught(true); shownAt.current = Date.now(); window.scrollTo({ top: 0 }); }}>Got it</Button>
              </ActionBar>
            </>
          ) : (<>
          <div className="stack">
            {item.kind === 'pyq'
              ? <QuestionView q={item.q} chosen={chosen} revealed={revealed !== null} onChoose={(i) => setChosen(i === chosen ? null : i)} />
              : <CardQuestion item={item} topicTitle={topicTitle(item.card.topicId)} chosen={chosen} revealed={revealed !== null} onChoose={(i) => setChosen(i === chosen ? null : i)} />}
            {needsConfidence && <ConfidencePicker value={confidence} onChange={setConfidence} disabled={revealed !== null} />}
          </div>
          <ActionBar hint={hint}>
            {isPyq && <Button tone="ghost" wrapClassName="btn-narrow" disabled={revealed !== null || saving} onClick={() => void submit(true)}>Skip</Button>}
            <Button tone="ink" disabled={!ready || revealed !== null || saving} onClick={() => void submit(false)}>Submit</Button>
          </ActionBar>
          {item.kind === 'pyq' ? (
            <FeedbackSheet
              open={revealed?.kind === 'pyq'}
              verdict={revealed?.kind === 'pyq' ? revealed.outcome : 'skipped'}
              marks={formatMarks(marksFor(revealed?.kind === 'pyq' ? revealed.outcome : 'skipped'))}
              year={item.q.year ?? undefined}
              ai={item.q.explanation?.origin === 'ai'}
              explanation={<PyqReveal q={item.q} cards={content?.cards ?? []} />}
              continueLabel={last ? 'See results' : 'Next'}
              onContinue={() => void next()}
            />
          ) : (
            <FeedbackSheet
              open={revealed?.kind === 'card'}
              verdict={revealed?.kind === 'card' && revealed.correct ? 'correct' : 'wrong'}
              chips={<CardCiteChip card={item.card} />}
              explanation={revealed?.kind === 'card'
                ? <CardReveal item={item} correct={revealed.correct} before={revealed.before} after={revealed.after} />
                : null}
              continueLabel={last ? 'See results' : 'Continue'}
              onContinue={() => void next()}
            />
          )}
          </>)}
        </Fragment>
      )}
    </Screen>
  );
}
