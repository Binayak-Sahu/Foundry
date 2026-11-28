import { useEffect, useRef, useState } from 'react';
import { ChevronsDown } from 'lucide-react';
import type { Pyq } from '../../engine/content';
import { StageCard } from '../../ui/Card';
import { Option, type OptionState } from '../../ui/Option';
import { SampleChip } from '../../ui/Chip';

type Props = { q: Pyq; chosen: number | null; revealed: boolean; onChoose: (i: number) => void };

export function QuestionView({ q, chosen, revealed, onChoose }: Props) {
  const sample = q.origin === 'sample';
  const scroller = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false);
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    el.scrollTop = 0;
    const check = () => setMore(el.scrollHeight - el.scrollTop - el.clientHeight > 4);
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    el.addEventListener('scroll', check, { passive: true });
    return () => {
      ro.disconnect();
      el.removeEventListener('scroll', check);
    };
  }, [q.id]);
  const source = sample ? <>Sample question · Q<span className="num">{String(q.qNo).padStart(2, '0')}</span></> : <>UPSC GS-I <span className="num">{q.year}</span> · Q<span className="num">{q.qNo}</span></>;
  const stateFor = (i: number): OptionState => {
    if (!revealed) return chosen === i ? 'selected' : 'idle';
    if (i === q.answer) return 'correct';
    if (i === chosen) return 'wrong';
    return 'idle';
  };
  return (
    <div className="question">
      <StageCard source={source} badge={sample ? <SampleChip /> : undefined}>
        <div className="q-scroll-wrap">
        <div className="q-scroll" ref={scroller} tabIndex={0} aria-label="Question">
          <p className="q-stem flow-q">{q.stem}</p>
          {q.statements.length > 0 && (
            <ol className="q-statements flow-body">
              {q.statements.map((s, i) => <li key={i}>{s}</li>)}
            </ol>
          )}
          {q.ask && <p className="q-ask">{q.ask}</p>}
        </div>
        {more && (
          <button type="button" className="q-more t-meta" onClick={() => scroller.current?.scrollBy({ top: scroller.current.clientHeight * 0.8, behavior: 'smooth' })}>
            <ChevronsDown size={16} aria-hidden="true" /> More below
          </button>
        )}
        </div>
      </StageCard>
      <div className="ds-options" role="group" aria-label="Options">
        {q.options.map((text, i) => (
          <Option key={i} letter={'abcd'[i] ?? '?'} text={text} state={stateFor(i)} disabled={revealed} onSelect={() => onChoose(i)} />
        ))}
      </div>
    </div>
  );
}
