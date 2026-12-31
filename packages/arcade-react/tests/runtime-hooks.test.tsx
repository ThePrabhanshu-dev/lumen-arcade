import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useFixedStep } from '../src/useFixedStep';
import { useGameAudio } from '../src/useGameAudio';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function installAnimationFrames() {
  let nextId = 1;
  let now = 0;
  const callbacks = new Map<number, FrameRequestCallback>();
  vi.stubGlobal(
    'requestAnimationFrame',
    vi.fn((callback: FrameRequestCallback) => {
      const id = nextId;
      nextId += 1;
      callbacks.set(id, callback);
      return id;
    }),
  );
  vi.stubGlobal(
    'cancelAnimationFrame',
    vi.fn((id: number) => {
      callbacks.delete(id);
    }),
  );
  vi.spyOn(performance, 'now').mockImplementation(() => now);
  const run = (time: number) => {
    now = time;
    const entries = [...callbacks.entries()];
    callbacks.clear();
    for (const [, callback] of entries) callback(time);
  };
  return { run, callbacks };
}

describe('useFixedStep', () => {
  it('runs fixed steps, renders alpha, and cancels on unmount', () => {
    const raf = installAnimationFrames();
    const step = vi.fn();
    const render = vi.fn();
    const { result, unmount } = renderHook(() =>
      useFixedStep({ step, render, stepHz: 50, maxFrameSeconds: 0.5 }),
    );
    expect(result.current).toBeUndefined();
    expect(raf.callbacks.size).toBe(1);
    act(() => raf.run(20));
    expect(step).toHaveBeenCalledWith(0.02);
    expect(render).toHaveBeenCalled();
    expect(step).toHaveBeenCalledTimes(1);
    act(() => raf.run(70));
    expect(step.mock.calls.length).toBeGreaterThanOrEqual(3);
    expect(Number.isFinite(render.mock.calls.at(-1)?.[0])).toBe(true);
    const before = raf.callbacks.size;
    unmount();
    expect(cancelAnimationFrame).toHaveBeenCalled();
    expect(raf.callbacks.size).toBe(before - 1);
  });

  it('stops while paused and resumes with a fresh clock', () => {
    const raf = installAnimationFrames();
    const step = vi.fn();
    const { rerender, unmount } = renderHook(
      ({ paused }) => useFixedStep({ step, paused, stepHz: 60 }),
      {
        initialProps: { paused: false },
      },
    );
    act(() => raf.run(20));
    expect(step).toHaveBeenCalledTimes(1);
    rerender({ paused: true });
    expect(raf.callbacks.size).toBe(0);
    rerender({ paused: false });
    expect(raf.callbacks.size).toBe(1);
    act(() => raf.run(40));
    expect(step.mock.calls.length).toBeGreaterThanOrEqual(2);
    unmount();
  });
});

class FakeAudioParam {
  setValueAtTime = vi.fn();
  exponentialRampToValueAtTime = vi.fn();
}

describe('useGameAudio', () => {
  it('unlocks on demand, respects mute persistence, and closes on unmount', () => {
    const oscillator = {
      type: 'sine',
      frequency: new FakeAudioParam(),
      connect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
    };
    const gain = { gain: new FakeAudioParam(), connect: vi.fn() };
    oscillator.connect.mockReturnValue(gain);
    gain.connect.mockReturnValue({});
    const close = vi.fn(() => Promise.resolve());
    const resume = vi.fn(() => Promise.resolve());
    const AudioContextMock = vi.fn(function AudioContextMock() {
      return {
        state: 'suspended',
        currentTime: 1,
        destination: {},
        resume,
        close,
        createOscillator: () => oscillator,
        createGain: () => gain,
      };
    });
    vi.stubGlobal('AudioContext', AudioContextMock);

    const { result, unmount } = renderHook(() => useGameAudio('audio-test'));
    expect(result.current.muted).toBe(false);
    expect(AudioContextMock).not.toHaveBeenCalled();
    act(() => result.current.playTone(440, 100, 'square', 0.05));
    expect(AudioContextMock).toHaveBeenCalledTimes(1);
    expect(resume).toHaveBeenCalled();
    expect(oscillator.start).toHaveBeenCalled();
    expect(gain.gain.exponentialRampToValueAtTime).toHaveBeenCalled();
    expect(result.current.muted).toBe(false);

    act(() => result.current.playTone(880));
    expect(oscillator.start).toHaveBeenCalledTimes(2);
    act(() => result.current.toggleMute());
    expect(result.current.muted).toBe(true);
    act(() => result.current.playTone(880));
    expect(oscillator.start).toHaveBeenCalledTimes(2);

    unmount();
    expect(close).toHaveBeenCalled();
  });

  it('survives browsers without Web Audio', () => {
    vi.stubGlobal('AudioContext', undefined);
    const { result } = renderHook(() => useGameAudio('no-audio-test'));
    expect(() => result.current.playTone(300)).not.toThrow();
    expect(() => result.current.dispose()).not.toThrow();
  });
});
