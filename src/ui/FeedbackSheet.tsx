import { AnimatePresence, motion } from 'motion/react';
import { CircleCheck, CircleMinus, CircleX } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';
import { useSettings } from '../app/settingsContext';
import { feedbackSheet, reducedFade } from './motion';
import { AiChip, Chip, SampleChip } from './Chip';
import { Button } from './Button';
import { sfx } from './sfx';

export type Verdict = 'correct' | 'wrong' | 'skipped';
type Props = {
  open: boolean;
  verdict: Verdict;
  marks: string; // '+2' | '−0.67' | '0'
  year?: number;
  explanation: ReactNode;
  ai?: boolean;
  sample?: boolean;
  continueLabel?: string;
  onContinue: () => void;
};

const HEAD: Record<Verdict, { label: string; Icon: typeof CircleCheck }> = {
  correct: { label: 'Correct', Icon: CircleCheck },
  wrong: { label: 'Incorrect', Icon: CircleX },
  skipped: { label: 'Skipped', Icon: CircleMinus },
};

/** Fixed bottom bar with a STRATA verdict strip; it overlays the screen and nothing underneath moves (DESIGN.md §0, §6). */
export function FeedbackSheet({ open, verdict, marks, year, explanation, ai, sample, continueLabel = 'Continue', onContinue }: Props) {
  const { reduced } = useSettings();
  // Correct = marimba rising fifth, wrong = muted thump (both also vibrate; all off when Sounds is off).
  useEffect(() => {
    if (!open) return;
    if (verdict === 'correct') sfx.correct();
    else if (verdict === 'wrong') sfx.wrong();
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
          className={`sheet sheet-${verdict}${verdict === 'correct' ? ' verdict-ok' : verdict === 'wrong' ? ' verdict-no' : ''}`}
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
              {sample && <SampleChip />}
              {ai && <AiChip />}
            </div>
            <div className="t-body sheet-expl">{explanation}</div>
            <Button tone={verdict === 'correct' ? 'safe' : 'ink'} block onClick={onContinue} autoFocus>{continueLabel}</Button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
