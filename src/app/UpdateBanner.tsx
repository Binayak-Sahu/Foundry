import { useRegisterSW } from 'virtual:pwa-register/react';
import { UpdateBannerView } from '../ui/UpdateBannerView';

/** Service-worker update prompt (registerType: 'prompt'). Must keep working at all times (CLAUDE.md). */
export function UpdateBanner() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, reg) {
      // Check for a new version every hour while the app is open.
      if (reg) setInterval(() => void reg.update(), 60 * 60 * 1000);
    },
  });
  return <UpdateBannerView open={needRefresh} onReload={() => void updateServiceWorker(true)} onDismiss={() => setNeedRefresh(false)} />;
}
