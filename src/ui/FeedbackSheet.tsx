import { AnimatePresence, motion } from 'motion/react';
import { CircleCheck, CircleMinus, CircleX } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';
import { useSettings } from '../app/settingsContext';
import { feedbackSheet, reducedFade } from './motion';
import { AiChip, Chip } from './Chip';
import { Button } from './Button';

export type Verdict = 'correct' | 'wrong' | 'skipped';
type Props = {
  open: boolean;
  verdict: Verdict;
  marks: string; // '+2' | '−0.67' | '0'
  year?: number;
  explanation: ReactNode;
  ai?: boolean;
  onContinue: () => void;
};

const HEAD: Record<Verdict, { label: string; Icon: typeof CircleCheck }> = {
  correct: { label: 'Correct', Icon: CircleCheck },
  wrong: { label: 'Incorrect', Icon: CircleX },
  skipped: { label: 'Skipped', Icon: CircleMinus },
};

/** Fixed bottom sheet that overlays the screen; nothing underneath moves (DESIGN.md §6). */
export function FeedbackSheet({ open, verdict, marks, year, explanation, ai, onContinue }: Props) {
  const { reduced } = useSettings();
  useEffect(() => {
    if (open && verdict === 'correct' && 'vibrate' in navigator) navigator.vibrate(15);
  }, [open, verdict]);
  const { label, Icon } = HEAD[verdict];
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="sheet"
          role="dialog"
          aria-modal="false"
          aria-label={`${label}, ${marks} marks`}
          className={`sheet sheet-${verdict}`}
          initial={reduced ? { opacity: 0 } : { y: '110%' }}
          animate={reduced ? { opacity: 1 } : { y: 0 }}
          exit={reduced ? { opacity: 0 } : { y: '110%' }}
          transition={reduced ? reducedFade : feedbackSheet}
        >
          <div className="sheet-inner">
            <div className="sheet-head">
              <span className="sheet-verdict">
                <Icon className="sheet-icon" size={28} strokeWidth={2.5} aria-hidden="true" />
                <span className="t-h2">{label}</span>
              </span>
              <span className="num sheet-marks">{marks}</span>
            </div>
            <div className="sheet-chips">
              {year != null && <Chip>PYQ <span className="num">{year}</span></Chip>}
              {ai && <AiChip />}
            </div>
            <div className="t-body sheet-expl">{explanation}</div>
            <Button tone={verdict === 'correct' ? 'running' : 'accent'} block onClick={onContinue}>Continue</Button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
