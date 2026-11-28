import { useState } from 'react';
import { ArrowUpRight, BookOpen, Repeat } from 'lucide-react';
import type { CardStatus } from '../../db/types';
import { citeCard, keyLine, type NcertCard, type Pyq } from '../../engine/content';
import type { CardItem } from '../../engine/run';
import { STATUS_LABEL } from './labels';


/** Card reveal inside the FeedbackSheet: Ore shows the whole card; Maintenance shows the key line + "Show card". */
export function CardReveal({ item, correct, before, after }: { item: CardItem; correct: boolean; before: CardStatus; after: CardStatus }) {
  const { card } = item;
  const short = item.kind !== 'ore' && !item.retry;
  const line = keyLine(card.text);
  const [full, setFull] = useState(!short || line === card.text.trim());
  const answer = card.check.options[card.check.answer]!;
  return (
    <div className="reveal">
      {!correct && <p className="reveal-answer">Answer: <strong>{answer}</strong></p>}
      {/* Teach-first: a new card was just read, so a right answer doesn't repeat it. */}
      {!(item.kind === 'ore' && correct) && <p className="reveal-text flow-body">{full ? card.text : line}</p>}
      {!full && !(item.kind === 'ore' && correct) && (
        <button type="button" className="link-btn t-meta" onClick={() => setFull(true)}>
          <BookOpen size={16} aria-hidden="true" /> Show card
        </button>
      )}
      {!correct && !item.retry && <p className="t-meta reveal-note"><Repeat size={14} aria-hidden="true" /> This card comes back later in this Run.</p>}
      {after !== before && <p className="t-meta reveal-note"><ArrowUpRight size={14} aria-hidden="true" /> Card now <strong>{STATUS_LABEL[after]}</strong></p>}
    </div>
  );
}

export function CardCiteChip({ card }: { card: NcertCard }) {
  return <span className="chip t-meta"><BookOpen size={14} aria-hidden="true" />{citeCard(card)}</span>;
}

/** PYQ reveal: the correct answer, its source and key, then linked cards if any. */
export function PyqReveal({ q, cards }: { q: Pyq; cards: NcertCard[] }) {
  const linked = (q.explanation?.cardIds ?? []).map((id) => cards.find((c) => c.id === id)).filter((c): c is NcertCard => Boolean(c));
  const a = q.answer;
  return (
    <div className="reveal">
      {a !== null && <p className="reveal-answer">Answer: <strong>({'abcd'[a]}) {q.options[a]}</strong></p>}
      {q.explanation?.text && <p className="flow-body">{q.explanation.text}</p>}
      {linked.map((c) => (
        <div key={c.id} className="reveal-linked">
          <p className="flow-body">{c.text}</p>
          <p className="t-meta">{citeCard(c)}</p>
        </div>
      ))}
      <p className="t-meta reveal-note">
        {q.source ? q.source.paper.replace(/\s*\(.*?\)\s*/g, ' ').trim() : `UPSC GS-I ${q.year}`}, Q{q.qNo} · UPSC official answer key
      </p>
    </div>
  );
}
