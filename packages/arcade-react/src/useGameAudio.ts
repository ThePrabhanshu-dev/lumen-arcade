'use client';

import { useCallback, useEffect, useRef } from 'react';

import { useMetaStore } from './metaStore';
import { useStorage } from './useStorage';

type OscillatorKind = 'sine' | 'square' | 'triangle' | 'sawtooth';

export interface GameAudioApi {
  muted: boolean;
  toggleMute(): void;
  /** Play a short procedural tone. Audio unlocks only when this is called from a gesture. */
  playTone(frequency: number, durationMs?: number, kind?: OscillatorKind, volume?: number): void;
  dispose(): void;
}

/**
 * Minimal procedural sound through the Web Audio API. Sound never autoplays, and the mute
 * preference persists in localStorage. Call playTone from a click/tap/keydown handler.
 */
export function useGameAudio(namespace: string, storageVersion = 1): GameAudioApi {
  const [muted, saveMuted] = useStorage(`${namespace}:muted`, false, {
    namespace,
    version: storageVersion,
  });
  const setSharedMuted = useMetaStore((state) => state.setMuted);
  const contextRef = useRef<AudioContext | null>(null);
  const mutedRef = useRef(muted);

  useEffect(() => {
    mutedRef.current = muted;
    setSharedMuted(namespace, muted);
  }, [muted, namespace, setSharedMuted]);

  useEffect(
    () => () => {
      const context = contextRef.current;
      contextRef.current = null;
      if (context) void context.close().catch(() => undefined);
    },
    [],
  );

  const toggleMute = useCallback(() => {
    saveMuted(!mutedRef.current);
  }, [saveMuted]);

  const playTone = useCallback(
    (frequency: number, durationMs = 90, kind: OscillatorKind = 'sine', volume = 0.045) => {
      if (mutedRef.current) return;
      try {
        let context = contextRef.current;
        if (!context) {
          const Constructor =
            window.AudioContext ??
            (window as typeof window & { webkitAudioContext?: typeof AudioContext })
              .webkitAudioContext;
          if (!Constructor) return;
          context = new Constructor();
          contextRef.current = context;
        }
        if (context.state === 'suspended') void context.resume();
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        const now = context.currentTime;
        oscillator.type = kind;
        oscillator.frequency.setValueAtTime(frequency, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(volume, now + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + durationMs / 1000);
        oscillator.connect(gain).connect(context.destination);
        oscillator.start(now);
        oscillator.stop(now + durationMs / 1000 + 0.02);
      } catch {
        // Audio is optional. Never let it break gameplay.
      }
    },
    [],
  );

  const dispose = useCallback(() => {
    const context = contextRef.current;
    contextRef.current = null;
    if (context) void context.close().catch(() => undefined);
  }, []);

  return { muted, toggleMute, playTone, dispose };
}
