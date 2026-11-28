import { createContext, useContext } from 'react';
import type { Settings } from '../db/types';

export const DEFAULT_SETTINGS: Settings = { id: 'me', targetScore: 110, dailyGoalXp: 40, theme: 'system', reducedMotion: false, dailyNewCards: 50 };

export type SettingsCtx = {
  settings: Settings;
  update: (patch: Partial<Omit<Settings, 'id'>>) => Promise<void>;
  resolvedTheme: 'light' | 'dark';
  reduced: boolean;
  reload: () => Promise<void>;
  /** Sounds (and vibration) on; stored in meta 'soundOn', default on. */
  soundOn: boolean;
  setSoundOn: (on: boolean) => Promise<void>;
};
export const SettingsContext = createContext<SettingsCtx | null>(null);

export function useSettings(): SettingsCtx {
  const c = useContext(SettingsContext);
  if (!c) throw new Error('useSettings outside SettingsProvider');
  return c;
}
