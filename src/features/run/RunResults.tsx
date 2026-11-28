import { useEffect } from 'react';
import { Blocks, CircleCheck, CircleMinus, CircleX, Cog, Minus, Power, TrendingDown, TrendingUp, Zap } from 'lucide-react';
import type { CardStatus, Confidence } from '../../db/types';
import type { Content } from '../../engine/content';
import type { RunItem } from '../../engine/run';
import { formatMarks, marksFor, netScore, type Outcome } from '../../engine/scoring';
import { CONFIDENCE_LABEL } from '../../engine/calibration';
import { Screen } from '../../ui/Screen';
import { Card } from '../../ui/Card';
import { Button } from '../../ui/Button';
import { ActionBar } from '../../ui/ActionBar';
import { sfx } from '../../ui/sfx';
import { CARD_KIND_LABEL, STATUS_LABEL } from './labels';

export type RunRecord = { item: RunItem; outcome: Outcome; confidence: Confidence | null; before?: CardStatus; after?: CardStatus };
type Props = {
  records: RunRecord[]; content: Content; built: string[]; overtime: boolean;
  ratingStart: number; ratingEnd: number; xp: number; onNext: () => void; onEnd: () => void;
};

const OUTCOME_ICON = { correct: CircleCheck, wrong: CircleX, skipped: CircleMinus } as const;
const OUTCOME_LABEL = { correct: 'Right', wrong: 'Wrong', skipped: 'Skipped' } as const;

export function RunResults({ records, content, built, overtime, ratingStart, ratingEnd, xp, onNext, onEnd }: Props) {
  const right = records.filter((r) => r.outcome === 'correct').length;
  const assembled = new Set(records.filter((r) => r.before === 'ore' && r.after && r.after !== 'ore').map((r) => r.item.kind !== 'pyq' && r.item.card.id)).size;
  const promoted = records.filter((r) => r.before && r.after && r.before !== r.after && r.before !== 'ore').length;
  const pyqs = records.filter((r) => r.item.kind === 'pyq');
  const delta = Math.round(ratingEnd) - Math.round(ratingStart);
  const DeltaIcon = delta > 0 ? TrendingUp : delta < 0 ? TrendingDown : Minus;
  const builtTitles = built.map((id) => content.topics.find((t) => t.id === id)?.title ?? id);
  useEffect(() => {
    if (built.length) sfx.unlock(); // machine built = unlock (DESIGN.md §0)
  }, [built.length]);

  return (
    <Screen title={overtime ? 'Overtime run done' : 'Run complete'} back="/" backLabel="Home" bar>
      <div className="stack">
        <Card className="result-hero">
          <span className="t-meta">Right answers</span>
          <span className="t-hero num">{right}/{records.length}</span>
          <span className="t-meta">+<span className="num">{xp}</span> XP</span>
        </Card>

        {builtTitles.length > 0 && (
          <Card className="result-built">
            <Cog size={28} aria-hidden="true" className="result-built-icon" />
            <span className="stack-tight">
              <strong>Machine built</strong>
              <span className="t-meta">{builtTitles.join(', ')}. Its next topic can start.</span>
            </span>
          </Card>
        )}

        <div className="result-stats">
          <Card className="result-stat">
            <span className="t-meta home-stat-label"><Blocks size={16} aria-hidden="true" /> Cards assembled</span>
            <span className="t-h2 num">{assembled}</span>
            <span className="t-meta">{promoted > 0 ? <><span className="num">{promoted}</span> moved up a state</> : 'new cards right at least once'}</span>
          </Card>
          <Card className="result-stat">
            <span className="t-meta">Rating</span>
            <span className="t-h2 num">{Math.round(ratingEnd)}</span>
            <span className={`result-delta delta-${delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat'}`}>
              <DeltaIcon size={18} aria-hidden="true" />
              <span className="num">{delta > 0 ? `+${delta}` : delta < 0 ? `−${-delta}` : '0'}</span>
              <span className="sr-only">{delta > 0 ? 'up' : delta < 0 ? 'down' : 'no change'}</span>
            </span>
            {pyqs.length > 0 && <span className="t-meta">PYQ net <span className="num">{formatMarks(netScore(pyqs.map((p) => p.outcome)))}</span></span>}
          </Card>
        </div>

        <Card className="stack">
          <h2 className="t-h2">This Run</h2>
          <ol className="result-list">
            {records.map((r, i) => {
              const Icon = OUTCOME_ICON[r.outcome];
              const it = r.item;
              const title = it.kind === 'pyq' ? `PYQ ${it.q.year} Q${it.q.qNo}` : it.card.check.prompt;
              const kind = it.kind === 'pyq' ? 'Quality control' : it.retry ? 'Try again' : CARD_KIND_LABEL[it.kind];
              return (
                <li key={i} className={`result-row result-${r.outcome}`}>
                  <Icon size={22} aria-hidden="true" className="result-icon" />
                  <span className="result-row-text">
                    <span className="result-title">{title}</span>
                    <span className="t-meta">
                      {OUTCOME_LABEL[r.outcome]} · {r.confidence ? CONFIDENCE_LABEL[r.confidence] : 'No tag'} · {kind}
                      {it.kind !== 'pyq' && r.after && r.after !== r.before && <> · now {STATUS_LABEL[r.after]}</>}
                    </span>
                  </span>
                  {it.kind === 'pyq' && <span className="num result-marks">{formatMarks(marksFor(r.outcome))}</span>}
                </li>
              );
            })}
          </ol>
        </Card>
      </div>
      <ActionBar>
        <Button tone="ghost" wrapClassName="btn-narrow" icon={<Power size={20} aria-hidden="true" />} onClick={onEnd}>End shift</Button>
        <Button tone="hazard" icon={<Zap size={20} aria-hidden="true" />} onClick={onNext}>Next run</Button>
      </ActionBar>
    </Screen>
  );
}
