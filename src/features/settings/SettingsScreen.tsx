import { useRef, useState } from 'react';
import { Download, Upload, Wrench } from 'lucide-react';
import { Screen } from '../../ui/Screen';
import { Card } from '../../ui/Card';
import { Button } from '../../ui/Button';
import { useSettings } from '../../app/settingsContext';
import { downloadBackup, exportBackup, importBackup } from '../../db/backup';
import { repairApp } from '../../app/repair';
import { NewCardCap, ThemeSegment, ReducedMotionToggle, SoundToggle } from '../../ui/Controls';

export function SettingsScreen() {
  const { reload } = useSettings();
  const fileRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState('');

  async function onExport() {
    try {
      downloadBackup(await exportBackup());
      setStatus('Backup saved to your downloads.');
    } catch (e) {
      setStatus(`Export failed: ${(e as Error).message}`);
    }
  }

  async function onImport(file: File) {
    try {
      const raw: unknown = JSON.parse(await file.text());
      if (!confirm('Importing replaces all progress on this device with the backup. Continue?')) return;
      await importBackup(raw);
      await reload();
      setStatus('Backup restored.');
    } catch (e) {
      setStatus(`Import failed: ${e instanceof SyntaxError ? 'this file is not valid JSON.' : (e as Error).message}`);
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  async function onRepair() {
    setStatus('Repairing…');
    const r = await repairApp();
    setStatus(`Cleared ${r.caches} cache(s) and ${r.workers} service worker(s). Your progress is kept. Reloading…`);
    setTimeout(() => location.reload(), 900);
  }

  return (
    <Screen title="Settings" back="/">
      <div className="stack">
        <Card className="stack">
          <h2 className="t-h2">Study</h2>
          <NewCardCap />
          <p className="t-meta">Default 50. Past the cap, new cards are forgotten faster than they are learned, so Runs switch to Overtime: PYQs and review-ahead.</p>
        </Card>
        <Card className="stack">
          <h2 className="t-h2">Look and sound</h2>
          <ThemeSegment />
          <ReducedMotionToggle />
          <SoundToggle />
        </Card>
        <Card className="stack">
          <h2 className="t-h2">Backup</h2>
          <p className="secondary">Your progress lives only on this device. Export a backup file now and then.</p>
          <Button tone="ink" block icon={<Download size={20} aria-hidden="true" />} onClick={() => void onExport()}>Export backup</Button>
          <Button tone="ghost" block icon={<Upload size={20} aria-hidden="true" />} onClick={() => fileRef.current?.click()}>Import backup</Button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden data-testid="import-file"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) void onImport(f); }} />
        </Card>
        <Card className="stack">
          <h2 className="t-h2">Repair app</h2>
          <p className="secondary">If the app looks stuck or out of date: clears the offline cache and service worker, then reloads. Your progress is not touched.</p>
          <Button tone="ghost" block icon={<Wrench size={20} aria-hidden="true" />} onClick={() => void onRepair()}>Repair app</Button>
        </Card>
        <p className="status-line t-meta" role="status" aria-live="polite">{status}</p>
      </div>
    </Screen>
  );
}
