import { Check, X } from 'lucide-react';

export type OptionState = 'idle' | 'selected' | 'correct' | 'wrong';
type Props = { letter: string; text: string; state?: OptionState; disabled?: boolean; mono?: boolean; onSelect?: () => void };

/** Answer option: a STRATA .tile-3d. Selection never changes its size: border stays 1px, the ring is inset. */
export function Option({ letter, text, state = 'idle', disabled, mono, onSelect }: Props) {
  return (
    <button
      type="button"
      className={`option tile-3d option-${state}`}
      data-on={state === 'selected'}
      aria-pressed={state === 'selected'}
      disabled={disabled}
      onClick={onSelect}
    >
      <span className="option-letter num" aria-hidden="true">{letter}</span>
      <span className={`option-text t-option${mono ? ' num option-code' : ''}`}>{text}</span>
      <span className="option-mark" aria-hidden="true">
        {state === 'correct' && <Check size={20} strokeWidth={2.5} />}
        {state === 'wrong' && <X size={20} strokeWidth={2.5} />}
      </span>
      {(state === 'correct' || state === 'wrong') && <span className="sr-only">{state === 'correct' ? 'Correct answer' : 'Your answer, incorrect'}</span>}
    </button>
  );
}
