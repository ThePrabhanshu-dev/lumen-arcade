'use client';

import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';

import { isTrustedMessage, makeEnvelope, parseEnvelope, type MessageType } from './protocol';

export type GamePhase = 'boot' | 'preload' | 'menu' | 'playing' | 'paused' | 'gameOver' | 'restart';

export interface GameHostApi {
  phase: GamePhase;
  start(): void;
  pause(): void;
  resume(): void;
  restart(): void;
  finishGame(score?: number): void;
  reportScore(score: number): void;
  setMuted?(muted: boolean): void;
  muted?: boolean;
}

export interface GameHostProps {
  gameId: string;
  children: (api: GameHostApi) => ReactNode;
  /** Time spent in the preload state before the menu is shown. */
  preloadMs?: number;
  /** Portal origins whose messages are accepted. Empty means no incoming bridge. */
  allowedPortalOrigins?: readonly string[];
  /** Optional callback for each phase change. */
  onPhaseChange?: (phase: GamePhase) => void;
}

/**
 * State machine and postMessage bridge shared by every game. It never owns simulation state.
 * It pauses on hidden tabs, window blur, and orientation changes. Resuming needs an explicit tap.
 */
export function GameHost({
  gameId,
  children,
  preloadMs = 350,
  allowedPortalOrigins = [],
  onPhaseChange,
}: GameHostProps) {
  const [phase, setPhase] = useState<GamePhase>('boot');
  const parentWindow = typeof window !== 'undefined' ? window.parent : null;

  useEffect(() => {
    const bootTimer = window.setTimeout(() => setPhase('preload'), 0);
    const menuTimer = window.setTimeout(() => setPhase('menu'), preloadMs);
    return () => {
      window.clearTimeout(bootTimer);
      window.clearTimeout(menuTimer);
    };
  }, [preloadMs]);

  useEffect(() => {
    onPhaseChange?.(phase);
  }, [onPhaseChange, phase]);

  const post = useCallback(
    (type: MessageType, payload: Record<string, unknown> = {}) => {
      const target = parentWindow;
      if (!target || target === window) return;
      target.postMessage(makeEnvelope(type, payload), '*');
    },
    [parentWindow],
  );

  // Identify this frame as the game's iframe, without requiring the portal to know its window first.
  useEffect(() => {
    if (window.parent === window) return;
    window.parent.postMessage(makeEnvelope('ready', { gameId }), '*');
  }, [gameId]);

  const start = useCallback(() => {
    setPhase((current) =>
      current === 'menu' || current === 'gameOver' || current === 'restart' ? 'playing' : current,
    );
  }, []);

  const pause = useCallback(() => {
    setPhase((current) => {
      if (current !== 'playing') return current;
      post('pause', { gameId });
      return 'paused';
    });
  }, [gameId, post]);

  const resume = useCallback(() => {
    setPhase((current) => {
      if (current !== 'paused') return current;
      post('resume', { gameId });
      return 'playing';
    });
  }, [gameId, post]);

  const restart = useCallback(() => {
    setPhase('restart');
  }, []);

  useEffect(() => {
    if (phase !== 'restart') return;
    const timer = window.setTimeout(() => setPhase('playing'), 0);
    return () => window.clearTimeout(timer);
  }, [phase]);

  const reportScore = useCallback(
    (score: number) => {
      if (!Number.isFinite(score)) return;
      post('score', { gameId, score: Math.max(0, Math.round(score)) });
    },
    [gameId, post],
  );

  const finishGame = useCallback(
    (score?: number) => {
      const finalScore =
        typeof score === 'number' && Number.isFinite(score) ? Math.max(0, Math.round(score)) : 0;
      setPhase('gameOver');
      post('gameOver', { gameId, score: finalScore });
    },
    [gameId, post],
  );

  // Incoming bridge messages from the portal, with origin and source checks.
  useEffect(() => {
    if (allowedPortalOrigins.length === 0) return;
    const onMessage = (event: MessageEvent) => {
      // The parent window is the only trusted sender when this game runs inside an iframe.
      if (window.parent === window || !isTrustedMessage(event, allowedPortalOrigins, window.parent))
        return;
      const envelope = parseEnvelope(event.data);
      if (!envelope) return;
      if (envelope.type === 'pause') pause();
      if (envelope.type === 'resume') resume();
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [allowedPortalOrigins, pause, resume]);

  // Pause automatically on tab hide, window blur, and orientation change.
  useEffect(() => {
    if (phase !== 'playing') return;
    const autoPause = () => pause();
    const onVisibility = () => {
      if (document.hidden) autoPause();
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('blur', autoPause);
    window.addEventListener('orientationchange', autoPause);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('blur', autoPause);
      window.removeEventListener('orientationchange', autoPause);
    };
  }, [pause, phase]);

  const api = useMemo<GameHostApi>(
    () => ({ phase, start, pause, resume, restart, finishGame, reportScore }),
    [finishGame, pause, phase, reportScore, restart, resume, start],
  );

  return <>{children(api)}</>;
}
