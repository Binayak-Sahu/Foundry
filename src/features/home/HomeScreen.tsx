import { ChevronRight, Palette, Settings as SettingsIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Screen } from '../../ui/Screen';

// Phase 0 shell only. Match, countdown and Factory arrive in Phases 2–3.
export function HomeScreen() {
  return (
    <Screen title="FOUNDRY">
      <p className="secondary" style={{ marginBottom: 'var(--s6)' }}>App shell. The factory floor opens in a later phase.</p>
      <ul className="nav-list">
        <li>
          <Link to="/design-system" className="card nav-item">
            <Palette size={24} aria-hidden="true" />
            <span className="grow"><strong>Design system</strong><br /><span className="t-meta">Tokens, components and springs</span></span>
            <ChevronRight size={20} aria-hidden="true" />
          </Link>
        </li>
        <li>
          <Link to="/settings" className="card nav-item">
            <SettingsIcon size={24} aria-hidden="true" />
            <span className="grow"><strong>Settings</strong><br /><span className="t-meta">Theme, backup, repair</span></span>
            <ChevronRight size={20} aria-hidden="true" />
          </Link>
        </li>
      </ul>
    </Screen>
  );
}
