import type { Confidence } from '../../db/types';
import { CONFIDENCE_LABEL } from '../../engine/calibration';

export function ConfidencePicker({ value, onChange, disabled }: { value: Confidence | null; onChange: (c: Confidence) => void; disabled?: boolean }) {
  return (
    <fieldset className="confidence" disabled={disabled}>
      <legend className="t-meta confidence-legend">How sure are you?</legend>
      <div className="segment" role="radiogroup" aria-label="How sure are you?">
        {(['sure', 'fifty', 'guess'] as const).map((c) => (
          <button key={c} type="button" role="radio" aria-checked={value === c}
            className={`segment-btn${value === c ? ' is-on' : ''}`} onClick={() => onChange(c)}>
            {CONFIDENCE_LABEL[c]}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
