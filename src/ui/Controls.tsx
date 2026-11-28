import { Monitor, Moon, Sun } from 'lucide-react';
import { useSettings } from '../app/settingsContext';
import type { Settings } from '../db/types';

const THEMES: { id: Settings['theme']; label: string; Icon: typeof Sun }[] = [
  { id: 'system', label: 'System', Icon: Monitor },
  { id: 'light', label: 'Light', Icon: Sun },
  { id: 'dark', label: 'Dark', Icon: Moon },
];

export function ThemeSegment() {
  const { settings, update } = useSettings();
  return (
    <div className="segment" role="radiogroup" aria-label="Theme">
      {THEMES.map(({ id, label, Icon }) => (
        <button key={id} type="button" role="radio" aria-checked={settings.theme === id}
          className="segment-btn tile-3d" data-on={settings.theme === id} onClick={() => void update({ theme: id })}>
          <Icon size={18} aria-hidden="true" />
          {label}
        </button>
      ))}
    </div>
  );
}

export function ReducedMotionToggle() {
  const { settings, update } = useSettings();
  return (
    <label className="switch-row">
      <span>Reduce motion</span>
      <input type="checkbox" role="switch" className="switch" checked={settings.reducedMotion}
        onChange={(e) => void update({ reducedMotion: e.target.checked })} />
    </label>
  );
}

export function SoundToggle() {
  const { soundOn, setSoundOn } = useSettings();
  return (
    <label className="switch-row">
      <span>Sounds</span>
      <input type="checkbox" role="switch" className="switch" checked={soundOn}
        onChange={(e) => void setSoundOn(e.target.checked)} />
    </label>
  );
}

/** Daily new-card cap, 20–100 in steps of 10 (PRD "Shift structure"). − / + steppers, 44 px targets. */
export function NewCardCap() {
  const { settings, update } = useSettings();
  const v = settings.dailyNewCards;
  const set = (n: number) => void update({ dailyNewCards: Math.max(20, Math.min(100, n)) });
  return (
    <div className="switch-row cap-row">
      <span id="cap-label">New cards per day</span>
      <span className="cap-stepper" role="group" aria-labelledby="cap-label">
        <button type="button" className="tile-3d cap-btn" aria-label="Fewer new cards" disabled={v <= 20} onClick={() => set(v - 10)}>−</button>
        <output className="num cap-value" aria-live="polite">{v}</output>
        <button type="button" className="tile-3d cap-btn" aria-label="More new cards" disabled={v >= 100} onClick={() => set(v + 10)}>+</button>
      </span>
    </div>
  );
}
