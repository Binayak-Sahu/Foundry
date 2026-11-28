import { BookOpen } from 'lucide-react';
import { citeCard } from '../../engine/content';
import type { CardItem } from '../../engine/run';
import { StageCard } from '../../ui/Card';

/** Teach-first (28 Nov): a new card is read before its question. The question then checks only this card. */
export function TeachCard({ item, topicTitle }: { item: CardItem; topicTitle: string }) {
  return (
    <StageCard source={<>Learn · {topicTitle}</>} footer={<span className="t-meta"><BookOpen size={14} aria-hidden="true" /> {citeCard(item.card)}</span>}>
      <p className="flow-body teach-text">{item.card.text}</p>
    </StageCard>
  );
}
