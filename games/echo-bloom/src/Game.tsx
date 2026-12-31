'use client';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';

import {
  GameHost,
  GameHud,
  ShaderCanvas,
  useFixedStep,
  useGameAudio,
  useInputMap,
  useStorage,
  type GameHostApi,
  type InputMapConfig,
} from '@lumen/arcade-react';

import fragmentSource from './shaders/echo-bloom.frag?raw';
import vertexSource from './shaders/fullscreen.vert?raw';
import { EchoSimulation, type EchoEvent, type EchoSnapshot } from './simulation';

const PAD_KEYS: InputMapConfig = {
  pad0: { keys: ['Digit1', 'Numpad1'] },
  pad1: { keys: ['Digit2', 'Numpad2'] },
  pad2: { keys: ['Digit3', 'Numpad3'] },
  pad3: { keys: ['Digit4', 'Numpad4'] },
};

const PAD_LABELS = [
  { name: 'Sun petal', glyph: '●' },
  { name: 'Mint petal', glyph: '▲' },
  { name: 'Iris petal', glyph: '◆' },
  { name: 'Rose petal', glyph: '■' },
] as const;

export function Game() {
  return (
    <GameHost gameId="echo-bloom" preloadMs={500}>
      {(host) => <EchoSession host={host} />}
    </GameHost>
  );
}

function EchoSession({ host }: { host: GameHostApi }) {
  const [sim] = useState(() => new EchoSimulation());
  const [snapshot, setSnapshot] = useState<EchoSnapshot>(() => sim.snapshot());
  const [best, saveBest] = useStorage('best', 0, { namespace: 'echo-bloom' });
  const [announcement, setAnnouncement] = useState('');
  const [reducedMotion] = useState(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true,
  );
  const audio = useGameAudio('echo-bloom');
  const input = useInputMap(PAD_KEYS, host.phase === 'playing');
  const reportedRef = useRef(false);
  const aspectRef = useRef(16 / 9);
  const stageRef = useRef<HTMLDivElement | null>(null);

  // Throttled read-only subscription for React DOM. Simulation state stays in the class above.
  useEffect(() => {
    const interval = window.setInterval(() => setSnapshot(sim.snapshot()), 100);
    return () => window.clearInterval(interval);
  }, [sim]);

  const handleEvents = useCallback(
    (events: EchoEvent[]) => {
      for (const event of events) {
        if (event.type === 'show') {
          audio.playTone(260 + event.pad * 90, 160, 'sine', 0.035);
        } else if (event.type === 'correct') {
          setAnnouncement(`Correct. ${sim.inputIndex} of ${sim.length} echoes.`);
        } else if (event.type === 'roundWon') {
          setAnnouncement(
            `Round complete. Plus ${event.score}. Next sequence has ${sim.length} echoes.`,
          );
          audio.playTone(620, 130, 'triangle');
        } else if (event.type === 'wrong') {
          setAnnouncement(`Wrong petal. ${event.lives} lives left. Watch the sequence again.`);
          audio.playTone(140, 180, 'sawtooth');
        } else {
          setAnnouncement(
            `${event.reason === 'time' ? 'Time is up' : 'No lives left'}. Final score ${sim.score}.`,
          );
          audio.playTone(170, 240, 'triangle');
        }
      }
    },
    [audio, sim],
  );

  const padTapped = useCallback(
    (pad: number) => {
      if (host.phase !== 'playing') return;
      const events = sim.tap(pad);
      if (events.length === 0) return;
      setSnapshot(sim.snapshot());
      handleEvents(events);
      if (sim.over && !reportedRef.current) {
        reportedRef.current = true;
        if (sim.score > best) saveBest(sim.score);
        host.finishGame(sim.score);
      }
    },
    [best, handleEvents, host, saveBest, sim],
  );

  useFixedStep({
    paused: host.phase !== 'playing',
    step: (dt) => {
      if (host.phase !== 'playing') return;
      for (let pad = 0; pad < 4; pad += 1) {
        if (input.consumePressed(`pad${pad}`)) {
          padTapped(pad);
          break;
        }
      }
      if (sim.over) return;
      const events = sim.step(dt);
      if (events.length > 0) handleEvents(events);
      if (sim.over && !reportedRef.current) {
        reportedRef.current = true;
        const finalScore = sim.score;
        if (finalScore > best) saveBest(finalScore);
        host.finishGame(finalScore);
      }
    },
  });

  const startRun = () => {
    reportedRef.current = false;
    const events = sim.begin();
    setAnnouncement('Watch the petals, then echo them with taps or keys 1 to 4.');
    setSnapshot(sim.snapshot());
    audio.playTone(520, 100, 'triangle');
    host.start();
    handleEvents(events);
  };

  const replay = () => {
    reportedRef.current = false;
    sim.reset();
    setSnapshot(sim.snapshot());
    setAnnouncement('New run. Press Start to watch the first two petals.');
    host.restart();
  };

  const onPointerDown = (_event: ReactPointerEvent<HTMLDivElement>) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (rect) aspectRef.current = rect.width / Math.max(1, rect.height);
  };

  const litPad = snapshot.litPad;
  const showOverlay = host.phase === 'menu' || host.phase === 'preload' || host.phase === 'boot';

  return (
    <main
      ref={stageRef}
      className="echo-game"
      onPointerDown={onPointerDown}
      aria-label="Echo Bloom play field"
    >
      <ShaderCanvas
        fragmentSource={fragmentSource}
        vertexSource={vertexSource}
        paused={host.phase !== 'playing'}
        ariaLabel="A slow indigo bloom of petals and glowing lines"
        uniforms={(clock) => ({
          u_time: reducedMotion ? 0 : clock.elapsed,
          u_aspect: aspectRef.current,
          u_energy: sim.accepting ? 0.75 : 0.22 + 0.18 * Math.sin(clock.elapsed * 1.6),
          u_pad: litPad ?? -1,
        })}
        onCompileError={(error) =>
          setAnnouncement(`${error.shaderName} shader error at line ${error.line}.`)
        }
      />

      <GameHud
        values={{
          score: snapshot.score,
          timer: snapshot.timer,
          lives: snapshot.lives,
          combo: snapshot.level,
        }}
        announcement={announcement}
        paused={host.phase === 'paused'}
        muted={audio.muted}
        onPause={host.pause}
        onResume={host.resume}
        onToggleMute={audio.toggleMute}
        title="Echo Bloom status"
      />

      <section className="echo-stage" aria-label="Echo pads">
        <p className="echo-prompt" aria-hidden="true">
          {host.phase !== 'playing'
            ? 'Four petals, one pattern'
            : sim.show.active
              ? 'Watch the petals'
              : snapshot.accepting
                ? `Echo ${snapshot.length} petals`
                : 'Get ready'}
        </p>
        <div className="echo-pads">
          {PAD_LABELS.map((pad, index) => {
            const lit = litPad === index;
            return (
              <button
                key={pad.name}
                type="button"
                className={`echo-pad echo-pad--${index + 1}${lit ? ' is-lit' : ''}`}
                aria-label={`${pad.name} pad. Echo key ${index + 1}.`}
                aria-pressed={lit}
                onClick={() => padTapped(index)}
              >
                <span className="echo-pad__glyph" aria-hidden="true">
                  {pad.glyph}
                </span>
                <span className="echo-pad__name">{pad.name}</span>
                <span className="echo-pad__key" aria-hidden="true">
                  {index + 1}
                </span>
              </button>
            );
          })}
        </div>
        <p className="echo-progress" aria-hidden="true">
          Sequence {snapshot.length} · Round {snapshot.level}
        </p>
      </section>

      {showOverlay ? (
        <section className="echo-overlay" aria-labelledby="echo-title">
          <p className="echo-kicker">Lumen Arcade original · hybrid shader + React HUD</p>
          <h1 id="echo-title">Echo Bloom</h1>
          <p className="echo-lead">
            Watch four petals light in order, then tap the same pattern. Each round adds one more
            echo.
          </p>
          <ul className="echo-rules">
            <li>Tap the pads or press 1–4</li>
            <li>Three lives · 45 seconds</li>
            <li>Longer sequences score more</li>
          </ul>
          <button
            type="button"
            className="echo-play"
            onClick={startRun}
            disabled={host.phase !== 'menu'}
          >
            {host.phase === 'menu' ? 'Start the bloom' : 'Waking the garden…'}
          </button>
          {best > 0 ? <p className="echo-best">Your best: {best.toLocaleString('en-IN')}</p> : null}
        </section>
      ) : null}

      {host.phase === 'paused' ? (
        <section className="echo-overlay echo-overlay--soft" aria-labelledby="echo-paused">
          <p className="echo-kicker">Paused</p>
          <h2 id="echo-paused">The petals hold still.</h2>
          <p className="echo-lead">The sequence and timer are frozen.</p>
          <button
            type="button"
            className="echo-play"
            onClick={() => {
              audio.playTone(440, 80, 'sine');
              host.resume();
            }}
          >
            Resume bloom
          </button>
        </section>
      ) : null}

      {host.phase === 'gameOver' ? (
        <section className="echo-overlay" aria-labelledby="echo-over">
          <p className="echo-kicker">{sim.endReason === 'time' ? 'Time is up' : 'No lives left'}</p>
          <h2 id="echo-over">Final score {sim.score.toLocaleString('en-IN')}</h2>
          <p className="echo-lead">
            {sim.score >= best && sim.score > 0
              ? 'A new personal best, kept on this device.'
              : `Your best is ${Math.max(best, sim.score).toLocaleString('en-IN')}.`}
          </p>
          <button type="button" className="echo-play" onClick={replay}>
            Start a new bloom
          </button>
        </section>
      ) : null}
    </main>
  );
}
