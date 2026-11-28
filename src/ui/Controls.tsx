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
          className={`segment-btn${settings.theme === id ? ' is-on' : ''}`} onClick={() => void update({ theme: id })}>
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
