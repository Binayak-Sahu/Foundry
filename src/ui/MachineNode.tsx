import { motion } from 'motion/react';
import { AlertTriangle, Cog, Hammer, Lock, Plus, Unplug } from 'lucide-react';
import type { MachineStatus } from '../db/types';
import { useSettings } from '../app/settingsContext';

/** Stored status (DATA_MODEL) plus the two derived display states from DESIGN.md §1 / §7. */
export type NodeView = MachineStatus | 'jammed';
type Props = { status: NodeView; title: string; output: number /* 0–1 */; starved?: boolean };

const STATUS_LABEL: Record<NodeView, string> = {
  locked: 'Locked',
  available: 'Ready to build',
  building: 'Under construction',
  built: 'Running',
  jammed: 'Jammed: needs maintenance',
};

export function MachineNode({ status, title, output, starved }: Props) {
  const { reduced } = useSettings();
  const spinning = status === 'built' && !starved && !reduced;
  const iconProps = { size: 28, strokeWidth: 2, 'aria-hidden': true } as const;
  const icon =
    status === 'locked' ? <Lock {...iconProps} /> :
    status === 'available' ? <Plus {...iconProps} /> :
    status === 'building' ? <Hammer {...iconProps} /> :
    status === 'jammed' ? <AlertTriangle {...iconProps} /> :
    <motion.span
      className="node-gear"
      animate={spinning ? { rotate: 360 } : { rotate: 0 }}
      transition={spinning ? { duration: 8, ease: 'linear', repeat: Infinity } : { duration: 0 }}
    ><Cog {...iconProps} /></motion.span>;

  return (
    <div className={`node node-${status}${starved ? ' node-starved' : ''}`} role="img" aria-label={`${title}. ${STATUS_LABEL[status]}${starved ? ', starved by an input' : ''}. Output ${Math.round(output * 100)}%.`}>
      <div className="node-tile">
        {status === 'jammed' && <span className="node-hatch" aria-hidden="true" />}
        <span className="node-icon">{icon}</span>
        {starved && <span className="node-badge" aria-hidden="true"><Unplug size={14} strokeWidth={2.5} /></span>}
        <span className="node-bar" aria-hidden="true">
          <span className="node-bar-fill" style={{ transform: `scaleX(${Math.max(0, Math.min(1, output))})` }} />
        </span>
      </div>
      <span className="node-title t-meta" aria-hidden="true">{title}</span>
    </div>
  );
}
