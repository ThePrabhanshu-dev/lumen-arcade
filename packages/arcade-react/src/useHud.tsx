'use client';

import { useEffect, useRef, useState } from 'react';

export interface HudValues {
  score: number;
  lives?: number;
  timer?: number;
  combo?: number;
}

/** Sample a plain game store at a low rate. Use it for HUD text, never for simulation. */
export function useHud(read: () => HudValues, initial: HudValues, hz = 10): HudValues {
  const [snapshot, setSnapshot] = useState<HudValues>(initial);
  const readRef = useRef(read);

  useEffect(() => {
    readRef.current = read;
  }, [read]);

  useEffect(() => {
    const interval = window.setInterval(
      () => setSnapshot(readRef.current()),
      Math.max(100, Math.round(1000 / Math.min(10, Math.max(1, hz)))),
    );
    return () => window.clearInterval(interval);
  }, [hz]);

  return snapshot;
}

export interface GameHudProps {
  values: HudValues;
  announcement?: string;
  paused: boolean;
  muted: boolean;
  onPause: () => void;
  onResume?: () => void;
  onToggleMute: () => void;
  title?: string;
}

function formatTime(seconds: number): string {
  return seconds >= 10 ? Math.ceil(seconds).toString() : Math.max(0, seconds).toFixed(1);
}

/** Shared accessible HUD: score, optional lives/timer/combo, pause and mute controls. */
export function GameHud({
  values,
  announcement = '',
  paused,
  muted,
  onPause,
  onResume,
  onToggleMute,
  title = 'Game status',
}: GameHudProps) {
  return (
    <div className="arcade-hud">
      <div className="arcade-hud__stats" role="group" aria-label={title}>
        <div className="arcade-stat">
          <span className="arcade-stat__label">Score</span>
          <span className="arcade-stat__value" data-testid="hud-score">
            {Math.round(values.score).toLocaleString('en-IN')}
          </span>
        </div>
        {typeof values.timer === 'number' ? (
          <div className="arcade-stat">
            <span className="arcade-stat__label">Time</span>
            <span className="arcade-stat__value" data-testid="hud-timer">
              {formatTime(values.timer)}s
            </span>
          </div>
        ) : null}
        {typeof values.lives === 'number' ? (
          <div className="arcade-stat">
            <span className="arcade-stat__label">Lives</span>
            <span className="arcade-stat__value" data-testid="hud-lives">
              {Math.max(0, values.lives)}
            </span>
          </div>
        ) : null}
        {typeof values.combo === 'number' && values.combo > 1 ? (
          <div className="arcade-stat">
            <span className="arcade-stat__label">Combo</span>
            <span className="arcade-stat__value" data-testid="hud-combo">
              ×{values.combo}
            </span>
          </div>
        ) : null}
      </div>
      <div className="arcade-hud__actions">
        <button
          type="button"
          className="arcade-button"
          onClick={paused ? onResume : onPause}
          aria-pressed={paused}
        >
          {paused ? 'Resume' : 'Pause'}
        </button>
        <button type="button" className="arcade-button" onClick={onToggleMute} aria-pressed={muted}>
          {muted ? 'Sound off' : 'Sound on'}
        </button>
      </div>
      <p className="arcade-sr-only" role="status" aria-live="polite" aria-atomic="true">
        {announcement}
      </p>
    </div>
  );
}
