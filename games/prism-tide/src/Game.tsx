'use client';

import { useCallback, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';

import {
  GameHost,
  GameHud,
  ShaderCanvas,
  useFixedStep,
  useGameAudio,
  useHud,
  useStorage,
  type GameHostApi,
  type HudValues,
} from '@lumen/arcade-react';
import { dailySeed } from '@lumen/game-core';

import fragmentSource from './shaders/prism-tide.frag?raw';
import vertexSource from './shaders/fullscreen.vert?raw';
import { PrismTideSimulation, type TideEvent } from './simulation';

export function Game() {
  return (
    <GameHost gameId="prism-tide" preloadMs={500}>
      {(host) => <TideSession host={host} />}
    </GameHost>
  );
}

function TideSession({ host }: { host: GameHostApi }) {
  const [sim] = useState(() => new PrismTideSimulation());
  const [best, saveBest] = useStorage('best', 0, { namespace: 'prism-tide' });
  const [announcement, setAnnouncement] = useState('');
  const [reducedMotion] = useState(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true,
  );
  const hud = useHud(() => sim.getHud(), sim.getHud() satisfies HudValues);
  const audio = useGameAudio('prism-tide');
  const reportedRef = useRef(false);
  const flashRef = useRef(0);
  const aspectRef = useRef(16 / 9);
  const stageRef = useRef<HTMLDivElement | null>(null);

  const announce = useCallback(
    (events: TideEvent[]) => {
      for (const event of events) {
        if (event.type === 'hit') {
          setAnnouncement(`Pearl found. Plus ${event.score}. Combo ${event.combo}.`);
          audio.playTone(380 + event.combo * 65, 85, 'sine');
        } else if (event.type === 'miss') {
          setAnnouncement(`Empty water. ${event.lives} bubbles left.`);
          audio.playTone(120, 140, 'triangle');
        } else {
          setAnnouncement(
            `${event.reason === 'time' ? 'The tide is out' : 'No bubbles left'}. Final score ${sim.score}.`,
          );
          audio.playTone(180, 240, 'triangle');
        }
      }
    },
    [audio, sim],
  );

  useFixedStep({
    paused: host.phase !== 'playing',
    step: (dt) => {
      if (sim.over) return;
      flashRef.current = Math.max(0, flashRef.current - dt * 2.8);
      const events = sim.step(dt);
      if (events.length > 0) announce(events);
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
    setAnnouncement('Tap a glowing pearl. Empty water costs a bubble.');
    audio.playTone(490, 100, 'sine');
    host.start();
  };

  const replay = () => {
    sim.reset();
    flashRef.current = 0;
    reportedRef.current = false;
    setAnnouncement('New tide. Tap a glowing pearl.');
    host.restart();
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (host.phase !== 'playing') return;
    if ((event.target as HTMLElement).closest('button')) return;
    const element = stageRef.current;
    if (!element) return;
    const rect = element.getBoundingClientRect();
    const x = (event.clientX - rect.left) / Math.max(1, rect.width);
    const y = 1 - (event.clientY - rect.top) / Math.max(1, rect.height);
    const aspect = rect.width / Math.max(1, rect.height);
    aspectRef.current = aspect;
    const events = sim.tap(x, y, aspect);
    if (events.length > 0) announce(events);
    if (sim.over && !reportedRef.current) {
      reportedRef.current = true;
      if (sim.score > best) saveBest(sim.score);
      host.finishGame(sim.score);
    }
  };

  return (
    <main
      ref={stageRef}
      className="tide-game"
      onPointerDown={onPointerDown}
      aria-label="Prism Tide play field"
    >
      <ShaderCanvas
        fragmentSource={fragmentSource}
        vertexSource={vertexSource}
        paused={host.phase !== 'playing'}
        ariaLabel="Shimmering tidal water with three glowing pearl rings to tap"
        uniforms={(clock) => ({
          u_time: reducedMotion ? 0 : clock.elapsed,
          u_aspect: aspectRef.current,
          u_targets: sim.getTargetUniforms(),
          u_flash: reducedMotion ? 0 : Math.min(flashRef.current, sim.flash),
        })}
        onCompileError={(error) =>
          setAnnouncement(`${error.shaderName} shader error at line ${error.line}.`)
        }
      />

      <GameHud
        values={hud}
        announcement={announcement}
        paused={host.phase === 'paused'}
        muted={audio.muted}
        onPause={host.pause}
        onResume={host.resume}
        onToggleMute={audio.toggleMute}
        title="Prism Tide status"
      />

      {host.phase === 'menu' || host.phase === 'preload' || host.phase === 'boot' ? (
        <section className="tide-overlay" aria-labelledby="tide-title">
          <p className="tide-kicker">Lumen Arcade original · raw WebGL2</p>
          <h1 id="tide-title">Prism Tide</h1>
          <p className="tide-lead">
            Tap the glowing pearls before the tide turns. Each empty tap costs one of three bubbles.
          </p>
          <ul className="tide-rules">
            <li>Tap or click the bright rings</li>
            <li>Chain finds within three seconds for a combo</li>
            <li>30 seconds · three bubbles</li>
          </ul>
          <button
            type="button"
            className="tide-play"
            onClick={startRun}
            disabled={host.phase !== 'menu'}
          >
            {host.phase === 'menu' ? 'Follow the tide' : 'Mixing colours…'}
          </button>
          {best > 0 ? <p className="tide-best">Your best: {best.toLocaleString('en-IN')}</p> : null}
        </section>
      ) : null}

      {host.phase === 'paused' ? (
        <section className="tide-overlay tide-overlay--soft" aria-labelledby="tide-paused">
          <p className="tide-kicker">Paused</p>
          <h2 id="tide-paused">The water is still.</h2>
          <p className="tide-lead">The clock and every pearl are frozen.</p>
          <button
            type="button"
            className="tide-play"
            onClick={() => {
              audio.playTone(440, 80, 'sine');
              host.resume();
            }}
          >
            Resume dive
          </button>
        </section>
      ) : null}

      {host.phase === 'gameOver' ? (
        <section className="tide-overlay" aria-labelledby="tide-over">
          <p className="tide-kicker">
            {sim.endReason === 'time' ? 'Tide turned' : 'Out of bubbles'}
          </p>
          <h2 id="tide-over">Final score {sim.score.toLocaleString('en-IN')}</h2>
          <p className="tide-lead">
            {sim.score >= best && sim.score > 0
              ? 'A new personal best, kept on this device.'
              : `Your best is ${Math.max(best, sim.score).toLocaleString('en-IN')}.`}
          </p>
          <button type="button" className="tide-play" onClick={replay}>
            Dive again
          </button>
        </section>
      ) : null}
    </main>
  );
}

export const GAME_SEED = dailySeed;
