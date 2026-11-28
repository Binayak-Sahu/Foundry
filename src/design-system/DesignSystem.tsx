import { useEffect, useState, type ReactNode } from 'react';
import { animate, motion, useMotionValue, useTransform, type TargetAndTransition } from 'motion/react';
import { BookOpen, Play, RotateCcw, Zap } from 'lucide-react';
import { Screen } from '../ui/Screen';
import { Card, StageCard } from '../ui/Card';
import { Button } from '../ui/Button';
import { Option, type OptionState } from '../ui/Option';
import { AiChip, Chip, SampleChip } from '../ui/Chip';
import { Meter, type MeterTone } from '../ui/Meter';
import { MachineNode, type NodeView } from '../ui/MachineNode';
import { FeedbackSheet, type Verdict } from '../ui/FeedbackSheet';
import { UpdateBannerView } from '../ui/UpdateBannerView';
import { ReducedMotionToggle, ThemeSegment } from '../ui/Controls';
import { reducedFade, springs, type SpringName } from '../ui/motion';
import { useSettings } from '../app/settingsContext';

// Everything on this page is SAMPLE text for the design sandbox, not study content.

const COLORS: [string, string, string, string][] = [
  ['--surface-canvas', '#F6F4EF', '#121417', 'App background'],
  ['--surface-card', '#FFFFFF', '#1B1E23', 'Cards, sheets'],
  ['--surface-elevated', '#FFFFFF', '#242830', 'Popovers, active card'],
  ['--border', '#E3DED3', '#2E333B', '1px structural borders'],
  ['--text-primary', '#1A1C1F', '#F1EFEA', 'Body, headings'],
  ['--text-secondary', '#5C6068', '#A3A8B0', 'Meta, captions'],
  ['--accent', '#E8590C', '#FF7A2E', 'Primary action, Match'],
  ['--accent-press', '#B8460A', '#C95A1C', '3D button bottom edge'],
  ['--running', '#0C8A7B', '#2CC4B0', 'Built / healthy, correct'],
  ['--running-press', '#086B5F', '#1E9284', 'Running button edge'],
  ['--jammed', '#C2410C', '#F0743A', 'Needs maintenance'],
  ['--wrong', '#D6336C', '#F06595', 'Incorrect answer'],
  ['--building', '#B08900', '#F2C94C', 'Under construction'],
  ['--locked', '#B9B4AA', '#4A4F58', 'Locked machine'],
  ['--sci-red', '#D9480F', '#FF8A5B', 'Red science (NCERT 6–10)'],
  ['--sci-green', '#2B8A3E', '#69DB7C', 'Green science (NCERT 11–12)'],
  ['--sci-blue', '#1864AB', '#74C0FC', 'Blue science (PYQ-proven)'],
  ['--ai-chip-bg', '#FFF4E0', '#3A2E14', 'AI chip background'],
  ['--on-color', '#121417', '#121417', 'Ink on accent / running fills'],
];

const TYPE: [string, string, string][] = [
  ['t-hero', '40/44 · Bricolage 700', '112.67'],
  ['t-h1', '28/34 · Bricolage 700', 'Screen title'],
  ['t-h2', '22/28 · Bricolage 700', 'Card title'],
  ['t-body', '17/26 · Atkinson 400', 'Body text for question stems and lesson cards. Sample copy only.'],
  ['t-option', '16/22 · Atkinson 400', 'Answer option text'],
  ['t-meta', '13/18 · Atkinson 400', 'Source citation · year chip'],
];
const SPACE = [['--s1', 4], ['--s2', 8], ['--s3', 12], ['--s4', 16], ['--s5', 20], ['--s6', 24], ['--s8', 32], ['--s12', 48]] as const;

function Section({ id, title, note, children }: { id: string; title: string; note?: string; children: ReactNode }) {
  return (
    <section className="ds-section" aria-labelledby={id}>
      <h2 id={id} className="t-h2">{title}</h2>
      {note && <p className="t-meta">{note}</p>}
      {children}
    </section>
  );
}

function SpringDemo({ name }: { name: SpringName }) {
  const { reduced } = useSettings();
  const [run, setRun] = useState(0);
  const t = reduced ? reducedFade : springs[name];
  const motionFor: Record<Exclude<SpringName, 'scoreTick'>, { initial: TargetAndTransition; animate: TargetAndTransition }> = {
    tactilePress: { initial: { scale: 0.9 }, animate: { scale: 1 } },
    stageSlide: { initial: { x: '-100%' }, animate: { x: 0 } },
    feedbackSheet: { initial: { y: '100%' }, animate: { y: 0 } },
    machineBuilt: { initial: { scale: 0.4 }, animate: { scale: 1 } },
  };
  const spec = (springs[name] as object);
  return (
    <div className="ds-spring">
      <div className="ds-spring-head">
        <div className="ds-spring-name">
          <code className="num">{name}</code>
          <span className="t-meta num ds-spring-spec">{JSON.stringify(spec).replace(/"/g, '').replace(/,/g, ', ')}</span>
        </div>
        <button type="button" className="ds-replay" onClick={() => setRun((r) => r + 1)} aria-label={`Replay ${name}`}>
          <RotateCcw size={18} aria-hidden="true" /> Replay
        </button>
      </div>
      <div className="ds-stage">
        {name === 'scoreTick' ? (
          <ScoreTick key={run} reduced={reduced} />
        ) : (
          <motion.div
            key={run}
            className="ds-puck"
            initial={reduced ? { opacity: 0 } : motionFor[name].initial}
            animate={reduced ? { opacity: 1 } : motionFor[name].animate}
            transition={t}
          />
        )}
      </div>
    </div>
  );
}

function ScoreTick({ reduced }: { reduced: boolean }) {
  const v = useMotionValue(0);
  const text = useTransform(v, (n) => n.toFixed(2));
  useEffect(() => {
    if (reduced) {
      v.set(112.67);
      return;
    }
    const c = animate(v, 112.67, springs.scoreTick);
    return () => c.stop();
  }, [v, reduced]);
  return <motion.span className="t-hero num ds-tick">{text}</motion.span>;
}

export function DesignSystem() {
  const [selected, setSelected] = useState<number | null>(1);
  const [sheet, setSheet] = useState<Verdict | null>(null);
  const [banner, setBanner] = useState(true);
  const [nodeKey, setNodeKey] = useState(0);
  const { reduced } = useSettings();

  const optionStates: OptionState[] = [0, 1, 2, 3].map((i) => (i === selected ? 'selected' : 'idle'));
  const nodes: { status: NodeView; title: string; output: number; starved?: boolean; note: string }[] = [
    { status: 'locked', title: 'Sample machine', output: 0, note: 'locked' },
    { status: 'available', title: 'Sample machine', output: 0, note: 'available' },
    { status: 'building', title: 'Sample machine', output: 0.45, note: 'building' },
    { status: 'built', title: 'Sample machine', output: 0.92, note: 'built (running)' },
    { status: 'jammed', title: 'Sample machine', output: 0.6, note: 'jammed (derived)' },
    { status: 'built', title: 'Sample machine', output: 0.5, starved: true, note: 'starved (derived)' },
  ];
  const tones: MeterTone[] = ['accent', 'running', 'building', 'jammed', 'sci-red', 'sci-green', 'sci-blue'];

  return (
    <Screen title="Design system" back="/">
      <div className="ds">
        <Card className="stack ds-controls">
          <ThemeSegment />
          <ReducedMotionToggle />
        </Card>

        <Section id="ds-colors" title="Colour tokens" note="Swatch shows the current theme. Both hex values listed: light / dark.">
          <ul className="ds-swatches">
            {COLORS.map(([name, light, dark, use]) => (
              <li key={name} className="ds-swatch">
                <span className="ds-chip" style={{ background: `var(${name})` }} aria-hidden="true" />
                <span className="ds-swatch-text">
                  <code className="num ds-token">{name}</code>
                  <span className="t-meta num">{light} / {dark}</span>
                  <span className="t-meta">{use}</span>
                </span>
              </li>
            ))}
          </ul>
        </Section>

        <Section id="ds-type" title="Type">
          <div className="stack">
            {TYPE.map(([cls, spec, sample]) => (
              <div key={cls} className="ds-type-row">
                <span className="t-meta num">{cls} · {spec}</span>
                <span className={`${cls}${cls === 't-hero' ? ' num' : ''}`}>{sample}</span>
              </div>
            ))}
            <div className="ds-type-row">
              <span className="t-meta num">num · JetBrains Mono, tabular-nums</span>
              <span className="num t-h2">+2 · −0.67 · 0 · 01:42 · 1024</span>
            </div>
          </div>
        </Section>

        <Section id="ds-space" title="Spacing and shape" note="4px grid. Radius: card 16, button 14, chip 999, node 12.">
          <div className="stack">
            {SPACE.map(([t, px]) => (
              <div key={t} className="ds-space-row">
                <code className="num t-meta ds-space-name">{t} {px}</code>
                <span className="ds-space-bar" style={{ width: px }} />
              </div>
            ))}
            <div className="row">
              <span className="ds-radius" style={{ borderRadius: 16 }}>16</span>
              <span className="ds-radius" style={{ borderRadius: 14 }}>14</span>
              <span className="ds-radius" style={{ borderRadius: 12 }}>12</span>
              <span className="ds-radius" style={{ borderRadius: 999 }}>999</span>
              <span className="ds-radius ds-elevated">shadow</span>
            </div>
          </div>
        </Section>

        <Section id="ds-buttons" title="Buttons" note="Tactile 3D: 4px bottom edge; on press the face sinks 2px and the edge drops to 2px. Height 52, no layout shift.">
          <div className="stack">
            <Button tone="accent" block icon={<Zap size={20} aria-hidden="true" />}>Match</Button>
            <Button tone="running" block>Continue</Button>
            <div className="ds-btn-grid">
              <Button tone="neutral" block icon={<BookOpen size={20} aria-hidden="true" />}>Secondary</Button>
              <Button tone="accent" block disabled>Disabled</Button>
            </div>
            <div className="row">
              <Button tone="accent" aria-label="Play" icon={<Play size={20} aria-hidden="true" />} />
              <span className="t-meta">Icon-only, 44px minimum width</span>
            </div>
          </div>
        </Section>

        <Section id="ds-options" title="Options" note="Tap to select. Selection adds an inset ring; the box never changes size.">
          <div className="ds-options">
            {['Sample option one', 'Sample option two', 'Sample option three, which is a longer line of text that wraps onto two lines on a phone', 'Sample option four'].map((txt, i) => (
              <Option key={i} letter={'abcd'[i]!} text={txt} state={optionStates[i]} onSelect={() => setSelected(i === selected ? null : i)} />
            ))}
          </div>
          <p className="t-meta">After submit:</p>
          <div className="ds-options">
            <Option letter="a" text="Revealed correct answer" state="correct" disabled />
            <Option letter="b" text="Your answer, incorrect" state="wrong" disabled />
            <Option letter="c" text="Other option" disabled />
          </div>
        </Section>

        <Section id="ds-chips" title="Chips">
          <div className="row">
            <Chip>NCERT Class 11 · Ch 2 · p. <span className="num">31</span></Chip>
            <Chip>PYQ <span className="num">2019</span></Chip>
            <AiChip />
            <SampleChip />
          </div>
        </Section>

        <Section id="ds-stage" title="StageCard">
          <StageCard
            source={<>Sample source · p. <span className="num">00</span></>}
            ai
            footer={<Button tone="accent" block>Check</Button>}
          >
            Sample card body. Real cards are at most 90 words and always cite their page. This one is placeholder text for the sandbox.
          </StageCard>
        </Section>

        <Section id="ds-meter" title="Meter" note="Fill animates with scoreTick. The number is always shown.">
          <div className="stack">
            {tones.map((tone, i) => (
              <Meter key={tone} tone={tone} label={tone} value={[24, 40, 12, 6, 30, 18, 9][i]!} max={40} />
            ))}
            <Meter tone="running" label="compact" value={30} max={40} compact />
          </div>
        </Section>

        <Section id="ds-nodes" title="MachineNode" note="Four stored states, plus jammed and starved (derived from health). 72px on phone, 88px on desktop. State is shown by icon and pattern, not colour alone.">
          <div className="ds-nodes">
            {nodes.map((n, i) => (
              <div key={i} className="ds-node-cell">
                <MachineNode status={n.status} title={n.title} output={n.output} starved={n.starved} />
                <span className="t-meta num">{n.note}</span>
              </div>
            ))}
          </div>
          <div className="ds-built-demo">
            <motion.div
              key={nodeKey}
              initial={reduced ? { opacity: 0 } : { scale: 0.4 }}
              animate={reduced ? { opacity: 1 } : { scale: 1 }}
              transition={reduced ? reducedFade : springs.machineBuilt}
            >
              <MachineNode status="built" title="Machine built" output={1} />
            </motion.div>
            <button type="button" className="ds-replay" onClick={() => setNodeKey((k) => k + 1)}>
              <RotateCcw size={18} aria-hidden="true" /> Replay machineBuilt
            </button>
          </div>
        </Section>

        <Section id="ds-sheet" title="FeedbackSheet" note="Overlays the screen from the bottom; nothing underneath moves.">
          <div className="ds-btn-grid ds-btn-grid-3">
            <Button tone="running" block onClick={() => setSheet('correct')}>Correct</Button>
            <Button tone="accent" block onClick={() => setSheet('wrong')}>Incorrect</Button>
            <Button tone="neutral" block onClick={() => setSheet('skipped')}>Skipped</Button>
          </div>
        </Section>

        <Section id="ds-banner" title="Update banner" note="In the app it floats over the bottom of the screen when a new version is ready.">
          <div className="ds-banner-slot">
            <UpdateBannerView inline open={banner} onReload={() => setBanner(false)} onDismiss={() => setBanner(false)} />
            {!banner && <button type="button" className="ds-replay" onClick={() => setBanner(true)}><RotateCcw size={18} aria-hidden="true" /> Show banner</button>}
          </div>
        </Section>

        <Section id="ds-springs" title="Springs" note={reduced ? 'Reduced motion is on: every spring is a 0.15 s fade.' : 'Every spring from DESIGN.md §5. Tap Replay.'}>
          <div className="stack">
            {(Object.keys(springs) as SpringName[]).map((n) => <SpringDemo key={n} name={n} />)}
          </div>
        </Section>
      </div>

      <FeedbackSheet
        open={sheet !== null}
        verdict={sheet ?? 'correct'}
        marks={sheet === 'correct' ? '+2' : sheet === 'wrong' ? '−0.67' : '0'}
        year={2019}
        ai
        explanation="Sample explanation. Real explanations link to the NCERT card they came from, or carry the AI chip."
        onContinue={() => setSheet(null)}
      />
    </Screen>
  );
}
