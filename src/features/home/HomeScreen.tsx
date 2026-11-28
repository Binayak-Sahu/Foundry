import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { CalendarClock, Flame, Gauge, Palette, Settings as SettingsIcon, Zap } from 'lucide-react';
import { Screen } from '../../ui/Screen';
import { Card } from '../../ui/Card';
import { SampleChip } from '../../ui/Chip';
import { Meter } from '../../ui/Meter';
import { Button } from '../../ui/Button';
import { ActionBar } from '../../ui/ActionBar';
import { db } from '../../db/dexie';
import type { Daily } from '../../db/types';
import { useSettings } from '../../app/settingsContext';
import { daysUntilExam, istDate } from '../../engine/time';
import { getRating } from '../match/progress';

export function HomeScreen() {
  const navigate = useNavigate();
  const { settings } = useSettings();
  const [rating, setRating] = useState<number | null>(null);
  const [today, setToday] = useState<Daily | null>(null);
  const [now] = useState(() => Date.now());
  const days = daysUntilExam(now);

  useEffect(() => {
    let live = true;
    void Promise.all([getRating(db), db.daily.get(istDate(now))]).then(([r, d]) => {
      if (!live) return;
      setRating(r.value);
      setToday(d ?? null);
    });
    return () => {
      live = false;
    };
  }, [now]);

  const xp = today?.xp ?? 0;
  const streak = today?.streak ?? 0;

  return (
    <Screen
      title="FOUNDRY"
      bar
      actions={
        <>
          <Link to="/design-system" className="icon-btn" aria-label="Design system"><Palette size={22} aria-hidden="true" /></Link>
          <Link to="/settings" className="icon-btn" aria-label="Settings"><SettingsIcon size={22} aria-hidden="true" /></Link>
        </>
      }
    >
      <div className="stack">
        <Card className="home-sample">
          <SampleChip />
          <p className="t-meta">Matches use 25 placeholder questions until the real UPSC papers are added. Progress from them will be cleared then.</p>
        </Card>

        <Card className="countdown">
          <span className="countdown-label t-meta"><CalendarClock size={16} aria-hidden="true" /> Prelims · 23 May 2027</span>
          <span className="t-hero num">{days > 0 ? days : 0}</span>
          <span className="t-body">{days > 1 ? 'days to go' : days === 1 ? 'day to go' : days === 0 ? 'Exam day' : 'Exam done'}</span>
        </Card>

        <div className="result-stats">
          <Card className="result-stat">
            <span className="t-meta home-stat-label"><Gauge size={16} aria-hidden="true" /> Rating</span>
            <span className="t-h2 num">{rating === null ? '—' : Math.round(rating)}</span>
          </Card>
          <Card className="result-stat">
            <span className="t-meta home-stat-label"><Flame size={16} aria-hidden="true" /> Streak</span>
            <span className="t-h2 num">{streak}</span>
          </Card>
        </div>

        <Card>
          <Meter tone="running" label="Today's XP" value={xp} max={settings.dailyGoalXp} />
          <p className="t-meta home-goal">{xp >= settings.dailyGoalXp ? 'Daily goal reached.' : `Goal ${settings.dailyGoalXp} XP. One Match earns 10 to 20.`}</p>
        </Card>
      </div>

      <ActionBar>
        <Button tone="accent" icon={<Zap size={22} aria-hidden="true" />} onClick={() => navigate('/match')}>Match</Button>
      </ActionBar>
    </Screen>
  );
}
