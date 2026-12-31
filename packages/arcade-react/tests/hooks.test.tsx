import { act, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { GameHud, useHud, type HudValues } from '../src/useHud';
import { useInputMap, type InputMapConfig } from '../src/useInputMap';
import { createStorage, idbGet, idbSet, useStorage } from '../src/useStorage';
import { useRng } from '../src/useRng';

afterEach(() => {
  vi.useRealTimers();
});

describe('useHud and GameHud', () => {
  it('samples a store at no more than 10 Hz', () => {
    vi.useFakeTimers();
    let score = 0;
    const read = (): HudValues => ({ score });
    const { result } = renderHook(() => useHud(read, { score: 0 }));
    expect(result.current.score).toBe(0);
    score = 25;
    act(() => vi.advanceTimersByTime(99));
    expect(result.current.score).toBe(0);
    act(() => vi.advanceTimersByTime(1));
    expect(result.current.score).toBe(25);
  });

  it('renders all stats, buttons, and a live region', () => {
    const onPause = vi.fn();
    const onResume = vi.fn();
    const onToggleMute = vi.fn();
    const { rerender } = render(
      <GameHud
        values={{ score: 1200, timer: 9.87, lives: 3, combo: 4 }}
        announcement="Combo four"
        paused={false}
        muted={false}
        onPause={onPause}
        onResume={onResume}
        onToggleMute={onToggleMute}
      />,
    );
    expect(screen.getByTestId('hud-score')).toHaveTextContent('1,200');
    expect(screen.getByTestId('hud-timer')).toHaveTextContent('9.9s');
    expect(screen.getByTestId('hud-lives')).toHaveTextContent('3');
    expect(screen.getByTestId('hud-combo')).toHaveTextContent('×4');
    expect(screen.getByRole('status')).toHaveTextContent('Combo four');
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }));
    expect(onPause).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole('button', { name: 'Sound on' }));
    expect(onToggleMute).toHaveBeenCalledOnce();

    rerender(
      <GameHud
        values={{ score: 0, timer: 12 }}
        paused
        muted
        onPause={onPause}
        onResume={onResume}
        onToggleMute={onToggleMute}
      />,
    );
    expect(screen.getByTestId('hud-timer')).toHaveTextContent('12s');
    expect(screen.queryByTestId('hud-lives')).toBeNull();
    expect(screen.queryByTestId('hud-combo')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Resume' }));
    expect(onResume).toHaveBeenCalledOnce();
    expect(screen.getByRole('button', { name: 'Sound off' })).toBeInTheDocument();
  });
});

const config: InputMapConfig = {
  left: { keys: ['ArrowLeft', 'KeyA'], buttons: [14], axes: [{ axis: 0, direction: -1 }] },
  right: { keys: ['ArrowRight', 'KeyD'], axes: [{ axis: 0, direction: 1 }] },
  jump: { keys: ['Space'], buttons: [0] },
};

describe('useInputMap', () => {
  it('tracks keys, edge presses, and typing targets', () => {
    const { result } = renderHook(() => useInputMap(config));
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyA' }));
    });
    expect(result.current.isDown('left')).toBe(true);
    expect(result.current.consumePressed('left')).toBe(true);
    expect(result.current.consumePressed('left')).toBe(false);
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyA' }));
    });
    expect(result.current.isDown('left')).toBe(false);

    const input = document.createElement('input');
    document.body.append(input);
    act(() => {
      input.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', bubbles: true }));
    });
    expect(result.current.isDown('jump')).toBe(false);
    input.remove();
  });

  it('supports on-screen press and release', () => {
    const { result } = renderHook(() => useInputMap(config));
    act(() => result.current.press('jump'));
    expect(result.current.isDown('jump')).toBe(true);
    expect(result.current.consumePressed('jump')).toBe(true);
    act(() => result.current.release('jump'));
    expect(result.current.isDown('jump')).toBe(false);
    act(() => result.current.press('left'));
    act(() => result.current.clear());
    expect(result.current.isDown('left')).toBe(false);

    const props = result.current.getTouchButtonProps('jump', 'Jump');
    expect(props.type).toBe('button');
    expect(props['aria-label']).toBe('Jump');
    const fakeEvent = {
      preventDefault: vi.fn(),
      pointerId: 1,
      currentTarget: { setPointerCapture: vi.fn() },
    } as unknown as React.PointerEvent<HTMLElement>;
    act(() => props.onPointerDown(fakeEvent));
    expect(result.current.isDown('jump')).toBe(true);
    act(() => props.onPointerUp(fakeEvent));
    expect(result.current.isDown('jump')).toBe(false);
  });

  it('clears state when disabled', () => {
    const { result, rerender } = renderHook(({ enabled }) => useInputMap(config, enabled), {
      initialProps: { enabled: true },
    });
    act(() => result.current.press('jump'));
    rerender({ enabled: false });
    expect(result.current.isDown('jump')).toBe(false);
    expect(result.current.consumePressed('jump')).toBe(false);
  });
});

describe('useStorage', () => {
  it('namespaces values, versions them, and survives bad JSON', () => {
    const api = createStorage('test', 2);
    expect(api.get('missing', 7)).toBe(7);
    expect(api.set('score', { best: 9 })).toBe(true);
    expect(api.get('score', { best: 0 })).toEqual({ best: 9 });
    expect(createStorage('test', 3).get('score', { best: 0 })).toEqual({ best: 0 });
    window.localStorage.setItem('lumen:test:bad', '{oops');
    expect(api.get('bad', 'fallback')).toBe('fallback');
    api.remove('score');
    expect(api.get('score', { best: 0 })).toEqual({ best: 0 });
  });

  it('handles quota and unavailable storage without throwing', () => {
    const failing = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('quota');
      },
      removeItem: () => {
        throw new Error('blocked');
      },
    } as unknown as Storage;
    const api = createStorage('quota', 1, failing);
    expect(api.get('a', 1)).toBe(1);
    expect(api.set('a', 2)).toBe(false);
    expect(() => api.remove('a')).not.toThrow();
    const empty = createStorage('none', 1, null);
    expect(empty.get('a', 1)).toBe(1);
    expect(empty.set('a', 1)).toBe(false);
    expect(() => empty.remove('a')).not.toThrow();
  });

  it('backs React state with namespaced storage', () => {
    const { result } = renderHook(() => useStorage('best', 0, { namespace: 'game', version: 1 }));
    expect(result.current[0]).toBe(0);
    act(() => {
      expect(result.current[1](12)).toBe(true);
    });
    expect(result.current[0]).toBe(12);
    expect(createStorage('game', 1).get('best', 0)).toBe(12);
    act(() => result.current[2]());
    expect(result.current[0]).toBe(0);
  });

  it('returns safe defaults when IndexedDB is absent', async () => {
    expect(await idbGet('db', 'store', 'key')).toBeUndefined();
    expect(await idbSet('db', 'store', 'key', 1)).toBe(false);
  });
});

describe('useRng', () => {
  it('keeps one stable generator per mount', () => {
    const { result, rerender } = renderHook(({ seed }) => useRng(seed), {
      initialProps: { seed: 1 },
    });
    const first = result.current;
    rerender({ seed: 2 });
    expect(result.current).toBe(first);
    expect(first.next()).toBeGreaterThanOrEqual(0);
  });
});
