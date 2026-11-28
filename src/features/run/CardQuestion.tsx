import type { CardItem } from '../../engine/run';
import { StageCard } from '../../ui/Card';
import { Option, type OptionState } from '../../ui/Option';
import { CARD_KIND_LABEL } from './labels';


type Props = { item: CardItem; topicTitle: string; chosen: number | null; revealed: boolean; onChoose: (i: number) => void };

/** A card's AI-written check question. For new cards it comes right after the card is taught (teach-first). Options in item.order. */
export function CardQuestion({ item, topicTitle, chosen, revealed, onChoose }: Props) {
  const { check } = item.card;
  const label = item.retry ? 'Try again' : CARD_KIND_LABEL[item.kind];
  const stateFor = (d: number): OptionState => {
    if (!revealed) return chosen === d ? 'selected' : 'idle';
    if (item.order[d] === check.answer) return 'correct';
    if (d === chosen) return 'wrong';
    return 'idle';
  };
  return (
    <div className="question">
      <StageCard source={<>{label} · {topicTitle}</>} ai>
        <p className="q-stem flow-q">{check.prompt}</p>
      </StageCard>
      <div className="ds-options" role="group" aria-label="Options">
        {item.order.map((orig, d) => (
          <Option key={`${item.card.id}-${d}`} letter={'abcd'[d] ?? '?'} text={check.options[orig]!} state={stateFor(d)} disabled={revealed} onSelect={() => onChoose(d)} />
        ))}
      </div>
    </div>
  );
}
