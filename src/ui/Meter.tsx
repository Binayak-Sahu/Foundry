import { motion } from 'motion/react';
import { useSettings } from '../app/settingsContext';
import { reducedFade, scoreTick } from './motion';

export type MeterTone = 'accent' | 'running' | 'building' | 'jammed' | 'sci-red' | 'sci-green' | 'sci-blue';
type Props = { value: number; max: number; tone?: MeterTone; label: string; unit?: string; compact?: boolean };

/** XP, machine output, timer. Value is always printed as a number too (never colour alone). */
export function Meter({ value, max, tone = 'accent', label, unit = '', compact }: Props) {
  const { reduced } = useSettings();
  const pct = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;
  return (
    <div className={`meter${compact ? ' meter-compact' : ''}`}>
      {!compact && (
        <div className="meter-row">
          <span className="t-meta meter-label">{label}</span>
          <span className="num t-meta meter-value">{value}{unit} / {max}{unit}</span>
        </div>
      )}
      <div className="meter-track" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value}>
        <motion.div
          className="meter-fill"
          style={{ background: `var(--${tone})`, originX: 0 }}
          initial={false}
          animate={{ scaleX: pct }}
          transition={reduced ? reducedFade : scoreTick}
        />
      </div>
    </div>
  );
}
