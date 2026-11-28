import { motion } from 'motion/react';
import { Check, X } from 'lucide-react';
import { useSettings } from '../app/settingsContext';
import { reducedFade, tactilePress } from './motion';

export type OptionState = 'idle' | 'selected' | 'correct' | 'wrong';
type Props = { letter: string; text: string; state?: OptionState; disabled?: boolean; onSelect?: () => void };

/** Answer option. Selection never changes its size: border stays 1px, the 2nd px is an inset ring. */
export function Option({ letter, text, state = 'idle', disabled, onSelect }: Props) {
  const { reduced } = useSettings();
  return (
    <motion.button
      type="button"
      className={`option option-${state}`}
      aria-pressed={state === 'selected'}
      disabled={disabled}
      onClick={onSelect}
      whileTap={disabled ? undefined : reduced ? { opacity: 0.8 } : { scale: 0.98 }}
      transition={reduced ? reducedFade : tactilePress}
    >
      <span className="option-letter num" aria-hidden="true">{letter}</span>
      <span className="option-text t-option">{text}</span>
      <span className="option-mark" aria-hidden="true">
        {state === 'correct' && <Check size={20} strokeWidth={2.5} />}
        {state === 'wrong' && <X size={20} strokeWidth={2.5} />}
      </span>
      {(state === 'correct' || state === 'wrong') && <span className="sr-only">{state === 'correct' ? 'Correct answer' : 'Your answer, incorrect'}</span>}
    </motion.button>
  );
}
