import { AnimatePresence, motion } from 'motion/react';
import { RefreshCw, X } from 'lucide-react';
import { useSettings } from '../app/settingsContext';
import { feedbackSheet, reducedFade } from './motion';
import { Button } from './Button';

type Props = { open: boolean; onReload: () => void; onDismiss: () => void; inline?: boolean };

/** Overlay (never pushes content). `inline` renders it in place for the design sandbox. */
export function UpdateBannerView({ open, onReload, onDismiss, inline }: Props) {
  const { reduced } = useSettings();
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="status"
          className={`update-banner${inline ? ' update-banner-inline' : ''}`}
          initial={reduced || inline ? { opacity: 0 } : { y: 24, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={reduced || inline ? { opacity: 0 } : { y: 24, opacity: 0 }}
          transition={reduced ? reducedFade : feedbackSheet}
        >
          <RefreshCw size={20} aria-hidden="true" />
          <span className="update-text">Update available</span>
          <Button tone="ink" className="update-reload" onClick={onReload}>Reload</Button>
          <button type="button" className="icon-btn" aria-label="Dismiss" onClick={onDismiss}><X size={20} aria-hidden="true" /></button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
