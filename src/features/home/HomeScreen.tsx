import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { CalendarClock, Clock, Cog, Flame, Gauge, Hammer, Palette, Play, Settings as SettingsIcon } from 'lucide-react';
import { Screen } from '../../ui/Screen';
import { Card } from '../../ui/Card';
import { Meter } from '../../ui/Meter';
import { Button } from '../../ui/Button';
import { ActionBar } from '../../ui/ActionBar';
import { db } from '../../db/dexie';
import { daysUntilExam, istDate, previousIstDate } from '../../engine/time';
import { WIP_LIMIT } from '../../engine/wip';
import { getRating } from '../match/progress';
import { loadContent } from '../run/content';
import { shiftStatus, type ShiftStatus } from '../run/runStore';

export function HomeScreen() {
  const navigate = useNavigate();
  const [rating, setRating] = useState<number | null>(null);
  const [streak, setStreak] = useState(0);
  const [status, setStatus] = useState<ShiftStatus | null>(null);
  const [error, setError] = useState('');
  const [now] = useState(() => Date.now());
  const days = daysUntilExam(now);

  useEffect(() => {
    let live = true;
    void (async () => {
      try {
        const content = await loadContent();
        const [r, d, y, s] = await Promise.all([
          getRating(db), db.daily.get(istDate(now)), db.daily.get(previousIstDate(istDate(now))), shiftStatus(db, content, now),
        ]);
        if (!live) return;
        setRating(r.value);
        // Until today earns XP, yesterday's streak is still alive.
        setStreak(d?.streak ?? (y && y.xp > 0 ? y.streak : 0));
        setStatus(s);
      } catch (e) {
        if (live) setError((e as Error).message);
      }
    })();
    return () => {
      live = false;
    };
  }, [now]);

  const overtime = status ? status.newToday >= status.cap : false;
  const hint = !status ? '' : overtime ? 'New-card cap reached: Overtime runs are PYQs and review-ahead.' : 'Runs of 10: due reviews, new cards, real PYQs.';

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
        {error && <p role="alert">{error}</p>}
        <Card className="countdown">
          <span className="countdown-label t-meta"><CalendarClock size={16} aria-hidden="true" /> Prelims · 23 May 2027</span>
          <span className="t-hero num">{days > 0 ? days : 0}</span>
          <span className="t-body">{days > 1 ? 'days to go' : days === 1 ? 'day to go' : days === 0 ? 'Exam day' : 'Exam done'}</span>
        </Card>

        <Card className="stack-tight">
          <Meter tone={overtime ? 'jammed' : 'running'} label="New cards today" value={status?.newToday ?? 0} max={status?.cap ?? 50} />
          <p className="t-meta">{overtime ? 'Cap reached. More new cards today would be forgotten faster than learned.' : 'The cap protects memory. Change it in Settings.'}</p>
        </Card>

        <div className="result-stats">
          <Card className="result-stat">
            <span className="t-meta home-stat-label"><Clock size={16} aria-hidden="true" /> Due now</span>
            <span className="t-h2 num">{status ? status.dueNow : '—'}</span>
            <span className="t-meta">cards to review</span>
          </Card>
          <Card className="result-stat">
            <span className="t-meta home-stat-label"><Gauge size={16} aria-hidden="true" /> Rating</span>
            <span className="t-h2 num">{rating === null ? '—' : Math.round(rating)}</span>
            <span className="t-meta home-stat-label"><Flame size={14} aria-hidden="true" /><span>Streak <span className="num">{streak}</span> {streak === 1 ? 'day' : 'days'}</span></span>
          </Card>
        </div>

        {status && (
          <Card className="stack-tight">
            <h2 className="t-h2">Machines</h2>
            <p className="t-meta">
              Building <span className="num">{status.active.length}</span> of <span className="num">{WIP_LIMIT}</span> · built <span className="num">{status.builtCount}</span>
            </p>
            <ul className="home-machines">
              {status.active.map((m) => (
                <li key={m.topicId} className="home-machine">
                  <Hammer size={18} aria-hidden="true" className="home-machine-icon" />
                  <span className="home-machine-text">
                    <span>{m.title}</span>
                    <span className="t-meta"><span className="num">{m.assembled}</span> of <span className="num">{m.total}</span> cards assembled</span>
                  </span>
                </li>
              ))}
              {status.active.length === 0 && (
                <li className="home-machine"><Cog size={18} aria-hidden="true" className="home-machine-icon" /><span className="t-meta">Nothing under construction. Keep reviewing to build what you started.</span></li>
              )}
            </ul>
          </Card>
        )}
      </div>

      <ActionBar hint={hint}>
        <Button tone="hazard" icon={<Play size={22} aria-hidden="true" />} onClick={() => navigate('/run')}>Start shift</Button>
      </ActionBar>
    </Screen>
  );
}
