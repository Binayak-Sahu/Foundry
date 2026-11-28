import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

/** Canvas + safe areas + a solid sticky header bar (STRATA sticky bar, no blur) + 640px column. */
export function Screen({ title, back, backLabel = 'Back', actions, bar, compact, children }: {
  title: string; back?: string; backLabel?: string; actions?: ReactNode; bar?: boolean; compact?: boolean; children: ReactNode;
}) {
  return (
    <div className={`screen${bar ? ' screen-has-bar' : ''}${compact ? ' screen-compact' : ''}`}>
      <div className="screen-bar">
        <header className={`screen-head${compact ? ' screen-head-compact' : ''}`}>
          {back && (
            <Link to={back} className="icon-btn" aria-label={backLabel}>
              <ArrowLeft size={22} aria-hidden="true" />
            </Link>
          )}
          <h1 className={`${compact ? 't-h2' : 't-h1'} screen-title`}>{title}</h1>
          {actions && <div className="screen-actions">{actions}</div>}
        </header>
      </div>
      <div className="screen-body">
        <main className="screen-main">{children}</main>
      </div>
    </div>
  );
}
