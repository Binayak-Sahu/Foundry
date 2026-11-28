import type { ReactNode } from 'react';

/** Fixed bottom bar for primary actions (thumb zone, DESIGN.md §7). Pair with <Screen bar>. */
export function ActionBar({ children, hint }: { children: ReactNode; hint?: ReactNode }) {
  return (
    <div className="action-bar">
      <div className="action-bar-inner">
        {hint !== undefined && <p className="t-meta action-hint" aria-live="polite">{hint}</p>}
        <div className="action-row">{children}</div>
      </div>
    </div>
  );
}
