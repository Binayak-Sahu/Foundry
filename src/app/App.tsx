import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { SettingsProvider } from './settings';
import { UpdateBanner } from './UpdateBanner';
import { HomeScreen } from '../features/home/HomeScreen';
import { SettingsScreen } from '../features/settings/SettingsScreen';
import { DesignSystem } from '../design-system/DesignSystem';
import { RunScreen } from '../features/run/RunScreen';

// HashRouter: deep links work on GitHub Pages and offline without a 404.html trick.
export function App() {
  return (
    <SettingsProvider>
      <HashRouter>
        <Routes>
          <Route path="/" element={<HomeScreen />} />
          <Route path="/run" element={<RunScreen />} />
          <Route path="/match" element={<Navigate to="/run" replace />} />
          <Route path="/settings" element={<SettingsScreen />} />
          <Route path="/design-system" element={<DesignSystem />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </HashRouter>
      <UpdateBanner />
    </SettingsProvider>
  );
}
