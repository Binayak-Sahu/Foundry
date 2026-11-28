import { Sparkles } from 'lucide-react';
import type { ReactNode } from 'react';

export function Chip({ children, icon }: { children: ReactNode; icon?: ReactNode }) {
  return <span className="chip t-meta">{icon}{children}</span>;
}

/** Required on anything with origin: "ai" (CLAUDE.md content rules). */
export function AiChip() {
  return (
    <span className="chip chip-ai t-meta">
      <Sparkles size={14} aria-hidden="true" />
      AI-written · verify
    </span>
  );
}
