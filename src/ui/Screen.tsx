import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

export function Screen({ title, back, actions, children }: { title: string; back?: string; actions?: ReactNode; children: ReactNode }) {
  return (
    <div className="screen">
      <header className="screen-head">
        {back && (
          <Link to={back} className="icon-btn" aria-label="Back">
            <ArrowLeft size={22} aria-hidden="true" />
          </Link>
        )}
        <h1 className="t-h1 screen-title">{title}</h1>
        {actions && <div className="screen-actions">{actions}</div>}
      </header>
      <main className="screen-main">{children}</main>
    </div>
  );
}
