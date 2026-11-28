import { useEffect, useState, type ReactNode } from 'react';
import { animate, motion, useMotionValue, useTransform, type TargetAndTransition } from 'motion/react';
import { BookOpen, CircleCheck, CircleX, Play, RotateCcw, Volume2, Zap } from 'lucide-react';
import { Screen } from '../ui/Screen';
import { Card, StageCard } from '../ui/Card';
import { Button } from '../ui/Button';
import { TONES, type Tone } from '../ui/tones';
import { Option, type OptionState } from '../ui/Option';
import { AiChip, Chip, SampleChip } from '../ui/Chip';
import { Meter, type MeterTone } from '../ui/Meter';
import { MachineNode, type NodeView } from '../ui/MachineNode';
import { FeedbackSheet, type Verdict } from '../ui/FeedbackSheet';
import { UpdateBannerView } from '../ui/UpdateBannerView';
import { ReducedMotionToggle, SoundToggle, ThemeSegment } from '../ui/Controls';
import { reducedFade, springs, type SpringName } from '../ui/motion';
import { useSettings } from '../app/settingsContext';
import { SFX_PALETTE, sfx } from '../ui/sfx';
import { ConfidencePicker } from '../features/match/ConfidencePicker';
import type { Confidence } from '../db/types';

// Everything on this page is SAMPLE text for the design sandbox, not study content.

const COLORS: [string, string, string, string][] = [
  ['--surface-canvas', '--bg · #F7F7F5', '#0B0F19', 'App background'],
  ['--surface-card', '--surface · #FFFFFF', '#121826', 'Cards, sheets'],
  ['--surface-elevated', '--surface-2 · #FBFBF9', '#161D2D', 'Popovers, insets'],
  ['--border', '--hairline', '9% / 14% alpha', '1px structural lines'],
  ['--border-strong', '--hairline-strong', '16% / 26% alpha', 'Tile edges, strong lines'],
  ['--text-primary', '--n-900 · #0F172A', '#F1F5F9', 'Body, headings'],
  ['--text-secondary', '--n-500 · #536074', '#A7B2C5', 'Meta, captions'],
  ['--accent', '--am-600 · #D97706', '#FBBF24', 'Start action (hazard)'],
  ['--running', '--em-600 · #059669', '#34D399', 'Built / healthy, correct'],
  ['--jammed', '--am-600 · #D97706', '#FBBF24', 'Needs maintenance'],
  ['--wrong', '--rd-600 · #DC2626', '#F87171', 'Incorrect answer'],
  ['--building', '--vi-600 · #7C3AED', '#A78BFA', 'Under construction'],
  ['--locked', '--n-300 · #CBD5E1', '#344262', 'Locked machine'],
  ['--sci-red', '--rd-600', '', 'Red science (NCERT 6–10)'],
  ['--sci-green', '--em-600', '', 'Green science (NCERT 11–12)'],
  ['--sci-blue', '--bl-600', '', 'Blue science (PYQ-proven)'],
  ['--select', '#3B82F6', '#3B82F6', 'Selected tile ring'],
  ['--ai-chip-bg', '#FFF4E0', '#3A2E14', 'AI chip background (own tint)'],
];
const RAMPS: [string, string[]][] = [
  ['Neutral', ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950'].map((k) => `--n-${k}`)],
  ['Emerald', ['50', '100', '200', '300', '600', '700', '800', '900'].map((k) => `--em-${k}`)],
  ['Red', ['50', '100', '200', '300', '600', '700', '800', '900'].map((k) => `--rd-${k}`)],
  ['Amber', ['50', '100', '300', '600', '700', '800'].map((k) => `--am-${k}`)],
  ['Blue', ['50', '100', '300', '600', '700', '800', '900'].map((k) => `--bl-${k}`)],
  ['Violet', ['50', '600'].map((k) => `--vi-${k}`)],
];
const TONE_USE: Record<Tone, string> = {
  ink: 'Main action', hazard: 'Start (Match, Start shift)', safe: 'Continue after correct', tech: 'Info / tech',
  crit: 'Destructive', violet: 'Research', ghost: 'Secondary',
};

const TYPE: [string, string, string][] = [
  ['t-hero', '40/44 · Jakarta 700', '112.67'],
  ['t-h1', '28/34 · Jakarta 700', 'Screen title'],
  ['t-h2', '24/30 (30/36 ≥ 640px) · Jakarta 700', 'Card title'],
  ['flow-q', '19/1.4 · Jakarta 650', 'Question stem. Sample copy only, not study content.'],
  ['flow-body', '17/1.55 · Jakarta 400', 'Body text for statements and lesson cards. Sample copy only.'],
  ['t-option', '16/22 · Jakarta 400', 'Answer option text'],
  ['t-meta', '13/18 · Jakarta 400', 'Source citation · year chip'],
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
        <button type="button" className="ds-replay tile-3d" onClick={() => setRun((r) => r + 1)} aria-label={`Replay ${name}`}>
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
  const [conf, setConf] = useState<Confidence | null>('fifty');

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
          <SoundToggle />
        </Card>

        <Section id="ds-colors" title="Colour tokens" note="STRATA base (DESIGN.md §0). Swatch shows the current theme; the FOUNDRY token, the STRATA value it maps to, and the dark value.">
          <ul className="ds-swatches">
            {COLORS.map(([name, light, dark, use]) => (
              <li key={name} className="ds-swatch">
                <span className="ds-chip" style={{ background: `var(${name})` }} aria-hidden="true" />
                <span className="ds-swatch-text">
                  <code className="num ds-token">{name}</code>
                  <span className="t-meta num">{light}{dark ? ` / ${dark}` : ''}</span>
                  <span className="t-meta">{use}</span>
                </span>
              </li>
            ))}
          </ul>
        </Section>

        <Section id="ds-ramps" title="STRATA ramps" note="Copied exactly from STRATA. Light is Crisp Daylight, dark is Underground Shift Mode.">
          <div className="stack">
            {RAMPS.map(([name, vars]) => (
              <div key={name} className="stack">
                <span className="t-meta">{name}</span>
                <ul className="ds-ramp">
                  {vars.map((v) => (
                    <li key={v}>
                      <span className="ds-ramp-chip" style={{ background: `var(${v})` }} aria-hidden="true" />
                      <code className="t-meta num">{v.replace('--', '')}</code>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Section>

        <Section id="ds-type" title="Type" note="Plus Jakarta Sans Variable for UI and body; JetBrains Mono Variable with tabular numbers. Both bundled for offline.">
          <div className="stack">
            {TYPE.map(([cls, spec, sample]) => (
              <div key={cls} className="ds-type-row">
                <span className="t-meta num">{cls} · {spec}</span>
                <span className={`${cls}${cls === 't-hero' ? ' num' : ''}`}>{sample}</span>
              </div>
            ))}
            <div className="ds-type-row">
              <span className="t-meta num">num · JetBrains Mono Variable, tabular-nums</span>
              <span className="num t-h2">+2 · −0.67 · 0 · 01:42 · 1024</span>
            </div>
          </div>
        </Section>

        <Section id="ds-space" title="Spacing and shape" note="4px grid. Radius: card 20, button 15, tile 16, node 12, chip 999. Cards carry the layered STRATA card shadow.">
          <div className="stack">
            {SPACE.map(([t, px]) => (
              <div key={t} className="ds-space-row">
                <code className="num t-meta ds-space-name">{t} {px}</code>
                <span className="ds-space-bar" style={{ width: px }} />
              </div>
            ))}
            <div className="row">
              <span className="ds-radius" style={{ borderRadius: 20 }}>20</span>
              <span className="ds-radius" style={{ borderRadius: 15 }}>15</span>
              <span className="ds-radius" style={{ borderRadius: 16 }}>16</span>
              <span className="ds-radius" style={{ borderRadius: 12 }}>12</span>
              <span className="ds-radius" style={{ borderRadius: 999 }}>999</span>
              <span className="ds-radius ds-elevated">pop</span>
              <span className="ds-radius card">card</span>
            </div>
          </div>
        </Section>

        <Section id="ds-buttons" title="Buttons" note="STRATA .btn-3d: 52px face, 4px lip, 15px bold, sentence case. On press the face sinks 4px into its lip; the wrapper reserves the lip, so nothing moves.">
          <div className="stack">
            <Button tone="hazard" block icon={<Zap size={20} aria-hidden="true" />}>Match</Button>
            <Button tone="ink" block>Submit</Button>
            <div className="ds-tone-grid">
              {TONES.map((t) => (
                <div key={t} className="stack ds-tone-cell">
                  <Button tone={t} block icon={t === 'ghost' ? <BookOpen size={20} aria-hidden="true" /> : undefined}>{t}</Button>
                  <span className="t-meta">{TONE_USE[t]}</span>
                </div>
              ))}
              <div className="stack ds-tone-cell">
                <Button tone="ink" block disabled>Disabled</Button>
                <span className="t-meta">Any tone, disabled</span>
              </div>
            </div>
            <div className="row">
              <Button tone="ink" aria-label="Play" icon={<Play size={20} aria-hidden="true" />} />
              <span className="t-meta">Icon-only, 52px minimum width</span>
            </div>
          </div>
        </Section>

        <Section id="ds-options" title="Tiles" note="STRATA .tile-3d (3px lip). Tap to select: blue ring, the box never changes size.">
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
          <p className="t-meta">Segmented pick (confidence tag, theme):</p>
          <ConfidencePicker value={conf} onChange={setConf} />
        </Section>

        <Section id="ds-chips" title="Chips">
          <div className="row">
            <Chip>NCERT Class 11 · Ch 2 · p. <span className="num">31</span></Chip>
            <Chip>PYQ <span className="num">2019</span></Chip>
            <AiChip />
            <SampleChip />
          </div>
        </Section>

        <Section id="ds-verdict" title="Verdict strips" note="Tints used by the bottom bar after an answer: verdict-ok (emerald) and verdict-no (amber). Icon and words always say the verdict too.">
          <div className="stack">
            <div className="ds-verdict verdict-ok">
              <CircleCheck className="sheet-icon" size={28} strokeWidth={2.5} aria-hidden="true" style={{ color: 'var(--em-600)' }} />
              <div className="ds-sound-text"><strong>Right</strong><span className="t-meta">verdict-ok · emerald 12% (22% dark)</span></div>
              <span className="num sheet-marks">+2</span>
            </div>
            <div className="ds-verdict verdict-no">
              <CircleX className="sheet-icon" size={28} strokeWidth={2.5} aria-hidden="true" style={{ color: 'var(--rd-600)' }} />
              <div className="ds-sound-text"><strong>Not quite</strong><span className="t-meta">verdict-no · amber 13% (22% dark)</span></div>
              <span className="num sheet-marks">−0.67</span>
            </div>
          </div>
        </Section>

        <Section id="ds-sound" title="Sound" note="STRATA Web Audio palette, no files. Taps play on every button; correct and wrong play on the answer verdict. Sounds off in Settings mutes all of it, vibration too.">
          <div className="ds-sound-grid">
            {SFX_PALETTE.map(({ key, label, note }) => (
              <button key={key} type="button" className="tile-3d ds-sound" data-silent="true" onClick={() => sfx[key]()}>
                <Volume2 size={22} aria-hidden="true" />
                <span className="ds-sound-text"><strong>{label}</strong><span className="t-meta">{key} · {note}</span></span>
              </button>
            ))}
          </div>
        </Section>

        <Section id="ds-stage" title="StageCard">
          <StageCard
            source={<>Sample source · p. <span className="num">00</span></>}
            ai
            footer={<Button tone="ink" block>Check</Button>}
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
            <button type="button" className="ds-replay tile-3d" onClick={() => setNodeKey((k) => k + 1)}>
              <RotateCcw size={18} aria-hidden="true" /> Replay machineBuilt
            </button>
          </div>
        </Section>

        <Section id="ds-sheet" title="FeedbackSheet" note="A verdict strip in a bottom bar. Overlays the screen; nothing underneath moves. Plays the correct / wrong sound.">
          <div className="ds-btn-grid ds-btn-grid-3">
            <Button tone="safe" block onClick={() => setSheet('correct')}>Correct</Button>
            <Button tone="ink" block onClick={() => setSheet('wrong')}>Incorrect</Button>
            <Button tone="ghost" block onClick={() => setSheet('skipped')}>Skipped</Button>
          </div>
        </Section>

        <Section id="ds-banner" title="Update banner" note="In the app it floats over the bottom of the screen when a new version is ready.">
          <div className="ds-banner-slot">
            <UpdateBannerView inline open={banner} onReload={() => setBanner(false)} onDismiss={() => setBanner(false)} />
            {!banner && <button type="button" className="ds-replay tile-3d" onClick={() => setBanner(true)}><RotateCcw size={18} aria-hidden="true" /> Show banner</button>}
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
