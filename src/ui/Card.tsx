import { AiChip } from './Chip';
import type { ReactNode } from 'react';

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={`card${className ? ` ${className}` : ''}`}>{children}</div>;
}

/** The one card for NCERT cards and PYQs (DESIGN.md §6). */
export function StageCard({ source, ai, badge, children, footer }: { source: ReactNode; ai?: boolean; badge?: ReactNode; children: ReactNode; footer?: ReactNode }) {
  return (
    <article className="card stage-card">
      <header className="stage-head">
        <span className="t-meta">{source}</span>
        {(ai || badge) && <span className="stage-badges">{badge}{ai && <AiChip />}</span>}
      </header>
      <div className="stage-body t-body">{children}</div>
      {footer && <footer className="stage-foot">{footer}</footer>}
    </article>
  );
}
