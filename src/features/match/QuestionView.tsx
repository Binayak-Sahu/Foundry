import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronsDown } from 'lucide-react';
import type { Pyq } from '../../engine/content';
import { groupStatements, isMatchCode, splitStemAroundQuote } from '../../engine/statements';
import { StageCard } from '../../ui/Card';
import { Option, type OptionState } from '../../ui/Option';

type Props = { q: Pyq; chosen: number | null; revealed: boolean; onChoose: (i: number) => void; badge?: ReactNode };

/** A real PYQ: stem → optional italic quote → statements (1. / I. / A., List I + List II) → ask → options. */
export function QuestionView({ q, chosen, revealed, onChoose, badge }: Props) {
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
  const source = <>UPSC GS-I <span className="num">{q.year}</span> · Q<span className="num">{q.qNo}</span></>;
  const stateFor = (i: number): OptionState => {
    if (!revealed) return chosen === i ? 'selected' : 'idle';
    if (i === q.answer) return 'correct';
    if (i === chosen) return 'wrong';
    return 'idle';
  };
  const { lead, after } = splitStemAroundQuote(q.stem, Boolean(q.quote));
  const groups = groupStatements(q.statements);
  return (
    <div className="question">
      <StageCard source={source} badge={badge}>
        <div className="q-scroll-wrap">
        <div className="q-scroll" ref={scroller} tabIndex={0} aria-label="Question">
          <p className="q-stem flow-q">{lead}</p>
          {q.quote && <blockquote className="q-quote flow-body"><em>{q.quote}</em></blockquote>}
          {after && <p className="q-stem flow-q">{after}</p>}
          {groups.map((g, gi) => (
            <div key={gi} className="q-group">
              {g.label && <p className="q-group-label t-meta">{g.label}</p>}
              <ol className={`q-statements flow-body q-${g.kind}`}>
                {g.items.map((s, i) => (
                  <li key={i}>
                    {s.marker && <span className="q-marker num" aria-hidden="true">{s.marker}</span>}
                    <span className="q-text">{s.marker && <span className="sr-only">{s.marker} </span>}{s.text}</span>
                  </li>
                ))}
              </ol>
            </div>
          ))}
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
          <Option key={i} letter={'abcd'[i] ?? '?'} text={text} mono={isMatchCode(text)} state={stateFor(i)} disabled={revealed} onSelect={() => onChoose(i)} />
        ))}
      </div>
    </div>
  );
}
