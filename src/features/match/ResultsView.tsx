import { CircleCheck, CircleMinus, CircleX, House, Minus, RotateCcw, TrendingDown, TrendingUp } from 'lucide-react';
import type { Confidence } from '../../db/types';
import type { Pyq } from '../../engine/content';
import { formatMarks, marksFor, netScore, type Outcome } from '../../engine/scoring';
import { calibration, CONFIDENCE_LABEL } from '../../engine/calibration';
import { Screen } from '../../ui/Screen';
import { Card } from '../../ui/Card';
import { SampleChip } from '../../ui/Chip';
import { Meter } from '../../ui/Meter';
import { Button } from '../../ui/Button';
import { ActionBar } from '../../ui/ActionBar';

export type AnswerRecord = { q: Pyq; chosen: number | null; confidence: Confidence | null; outcome: Outcome };
type Props = { answers: AnswerRecord[]; ratingStart: number; ratingEnd: number; xp: number; onAgain: () => void; onHome: () => void };

const OUTCOME_ICON = { correct: CircleCheck, wrong: CircleX, skipped: CircleMinus } as const;
const OUTCOME_LABEL = { correct: 'Correct', wrong: 'Incorrect', skipped: 'Skipped' } as const;

export function ResultsView({ answers, ratingStart, ratingEnd, xp, onAgain, onHome }: Props) {
  const net = netScore(answers.map((a) => a.outcome));
  const max = answers.length * 2;
  const delta = Math.round(ratingEnd) - Math.round(ratingStart);
  const DeltaIcon = delta > 0 ? TrendingUp : delta < 0 ? TrendingDown : Minus;
  const cal = calibration(answers.map((a) => ({ confidence: a.confidence, correct: a.outcome === 'skipped' ? null : a.outcome === 'correct' })));
  const sure = cal[0]!;
  const sample = answers.some((a) => a.q.origin === 'sample');

  return (
    <Screen title="Match complete" back="/" backLabel="Home" bar>
      <div className="stack">
        {sample && <div><SampleChip /></div>}
        <Card className="result-hero">
          <span className="t-meta">Net score</span>
          <span className="t-hero num">{formatMarks(net)}</span>
          <span className="t-meta">out of <span className="num">{max}</span> · +2 correct, −0.67 wrong, 0 skipped</span>
        </Card>

        <div className="result-stats">
          <Card className="result-stat">
            <span className="t-meta">Rating</span>
            <span className="t-h2 num">{Math.round(ratingEnd)}</span>
            <span className={`result-delta delta-${delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat'}`}>
              <DeltaIcon size={18} aria-hidden="true" />
              <span className="num">{delta > 0 ? `+${delta}` : delta < 0 ? `−${-delta}` : '0'}</span>
              <span className="sr-only">{delta > 0 ? 'up' : delta < 0 ? 'down' : 'no change'}</span>
            </span>
          </Card>
          <Card className="result-stat">
            <span className="t-meta">XP earned</span>
            <span className="t-h2 num">+{xp}</span>
            <span className="t-meta">added to today</span>
          </Card>
        </div>

        <Card className="stack">
          <h2 className="t-h2">Calibration</h2>
          <p className="secondary t-meta">
            {sure.answered > 0
              ? <>When you said Sure, you were right <span className="num">{sure.correct}</span> of <span className="num">{sure.answered}</span> times.</>
              : 'You did not tag any answer Sure this match.'}
          </p>
          {cal.map((r) => (
            r.answered > 0
              ? <Meter key={r.confidence} tone={r.confidence === 'sure' ? 'running' : r.confidence === 'fifty' ? 'building' : 'accent'}
                  label={`${CONFIDENCE_LABEL[r.confidence]}: right`} value={r.correct} max={r.answered} />
              : <div key={r.confidence} className="meter-row"><span className="t-meta">{CONFIDENCE_LABEL[r.confidence]}</span><span className="t-meta">not used</span></div>
          ))}
        </Card>

        <Card className="stack">
          <h2 className="t-h2">Questions</h2>
          <ol className="result-list">
            {answers.map((a, i) => {
              const Icon = OUTCOME_ICON[a.outcome];
              return (
                <li key={a.q.id} className={`result-row result-${a.outcome}`}>
                  <Icon size={22} aria-hidden="true" className="result-icon" />
                  <span className="result-row-text">
                    <span>Q<span className="num">{i + 1}</span> · {OUTCOME_LABEL[a.outcome]}</span>
                    <span className="t-meta">{a.confidence ? CONFIDENCE_LABEL[a.confidence] : 'No tag'} · {a.q.origin === 'sample' ? `Sample Q${String(a.q.qNo).padStart(2, '0')}` : `${a.q.year} Q${a.q.qNo}`}</span>
                  </span>
                  <span className="num result-marks">{formatMarks(marksFor(a.outcome))}</span>
                </li>
              );
            })}
          </ol>
        </Card>
      </div>
      <ActionBar>
        <Button tone="neutral" wrapClassName="btn-narrow" icon={<House size={20} aria-hidden="true" />} onClick={onHome}>Home</Button>
        <Button tone="accent" icon={<RotateCcw size={20} aria-hidden="true" />} onClick={onAgain}>Play again</Button>
      </ActionBar>
    </Screen>
  );
}
