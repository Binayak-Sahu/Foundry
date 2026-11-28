import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { MotionConfig } from 'motion/react';
import { db } from '../db/dexie';
import type { Settings } from '../db/types';
import { DEFAULT_SETTINGS, SettingsContext } from './settingsContext';
import { loadSoundOn, saveSoundOn } from './soundPref';
import { installGlobalSfx, setSoundOn as setSfxOn } from '../ui/sfx';

function useMedia(query: string): boolean {
  const [m, setM] = useState(() => typeof matchMedia !== 'undefined' && matchMedia(query).matches);
  useEffect(() => {
    const mq = matchMedia(query);
    const on = () => setM(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [query]);
  return m;
}

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [soundOn, setSoundOnState] = useState(true);
  const systemDark = useMedia('(prefers-color-scheme: dark)');
  const systemReduced = useMedia('(prefers-reduced-motion: reduce)');

  const reload = useCallback(async () => {
    const [s, on] = await Promise.all([db.settings.get('me'), loadSoundOn(db)]);
    setSettings(s ? { ...DEFAULT_SETTINGS, ...s } : DEFAULT_SETTINGS);
    setSfxOn(on);
    setSoundOnState(on);
  }, []);
  useEffect(() => {
    void reload();
  }, [reload]);
  // Tap sound on every button/link press (STRATA's single global listener).
  useEffect(() => installGlobalSfx(), []);

  const setSoundOn = useCallback(async (on: boolean) => {
    setSfxOn(on);
    setSoundOnState(on);
    await saveSoundOn(db, on);
  }, []);

  const update = useCallback(async (patch: Partial<Omit<Settings, 'id'>>) => {
    let next: Settings = DEFAULT_SETTINGS;
    setSettings((prev) => (next = { ...prev, ...patch }));
    await db.settings.put(next);
  }, []);

  const resolvedTheme = settings.theme === 'system' ? (systemDark ? 'dark' : 'light') : settings.theme;
  const reduced = settings.reducedMotion || systemReduced;

  useEffect(() => {
    document.documentElement.dataset.theme = resolvedTheme;
    document.documentElement.dataset.reducedMotion = String(reduced);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', resolvedTheme === 'dark' ? '#0B0F19' : '#F7F7F5');
    try {
      localStorage.setItem('foundry-theme', resolvedTheme); // pre-paint hint only; source of truth is Dexie
    } catch {
      /* storage unavailable */
    }
  }, [resolvedTheme, reduced]);

  const value = useMemo(
    () => ({ settings, update, resolvedTheme, reduced, reload, soundOn, setSoundOn }),
    [settings, update, resolvedTheme, reduced, reload, soundOn, setSoundOn],
  );
  return (
    <SettingsContext.Provider value={value}>
      <MotionConfig reducedMotion={reduced ? 'always' : 'never'}>{children}</MotionConfig>
    </SettingsContext.Provider>
  );
}
