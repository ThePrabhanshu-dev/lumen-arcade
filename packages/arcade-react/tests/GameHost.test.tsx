import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { GameHost, type GameHostApi } from '../src/GameHost';
import {
  isTrustedMessage,
  makeEnvelope,
  parseEnvelope,
  byteLength,
  MAX_MESSAGE_BYTES,
} from '../src/protocol';

afterEach(() => {
  vi.useRealTimers();
});

function renderHost(onApi?: (api: GameHostApi) => void) {
  return render(
    <GameHost gameId="test-game" preloadMs={200}>
      {(api) => {
        onApi?.(api);
        return (
          <div>
            <span data-testid="phase">{api.phase}</span>
            <button type="button" onClick={api.start}>
              start
            </button>
            <button type="button" onClick={api.pause}>
              pause
            </button>
            <button type="button" onClick={api.resume}>
              resume
            </button>
            <button type="button" onClick={api.restart}>
              restart
            </button>
            <button type="button" onClick={() => api.finishGame(42)}>
              finish
            </button>
          </div>
        );
      }}
    </GameHost>,
  );
}

describe('GameHost', () => {
  it('moves boot -> preload -> menu and then plays', () => {
    vi.useFakeTimers();
    renderHost();
    expect(screen.getByTestId('phase')).toHaveTextContent('boot');
    act(() => vi.advanceTimersByTime(1));
    expect(screen.getByTestId('phase')).toHaveTextContent('preload');
    act(() => vi.advanceTimersByTime(200));
    expect(screen.getByTestId('phase')).toHaveTextContent('menu');
    fireEvent.click(screen.getByText('start'));
    expect(screen.getByTestId('phase')).toHaveTextContent('playing');
  });

  it('pauses, resumes, restarts, and ends the game', () => {
    vi.useFakeTimers();
    renderHost();
    act(() => vi.advanceTimersByTime(201));
    fireEvent.click(screen.getByText('start'));
    fireEvent.click(screen.getByText('pause'));
    expect(screen.getByTestId('phase')).toHaveTextContent('paused');
    fireEvent.click(screen.getByText('resume'));
    expect(screen.getByTestId('phase')).toHaveTextContent('playing');
    fireEvent.click(screen.getByText('restart'));
    expect(screen.getByTestId('phase')).toHaveTextContent('restart');
    act(() => vi.advanceTimersByTime(1));
    expect(screen.getByTestId('phase')).toHaveTextContent('playing');
    fireEvent.click(screen.getByText('finish'));
    expect(screen.getByTestId('phase')).toHaveTextContent('gameOver');
    fireEvent.click(screen.getByText('start'));
    expect(screen.getByTestId('phase')).toHaveTextContent('playing');
  });

  it('ignores pause and resume outside their valid phases', () => {
    vi.useFakeTimers();
    renderHost();
    fireEvent.click(screen.getByText('pause'));
    expect(screen.getByTestId('phase')).toHaveTextContent('boot');
    fireEvent.click(screen.getByText('resume'));
    expect(screen.getByTestId('phase')).toHaveTextContent('boot');
  });

  it('auto-pauses when the window loses focus while playing', () => {
    vi.useFakeTimers();
    renderHost();
    act(() => vi.advanceTimersByTime(201));
    fireEvent.click(screen.getByText('start'));
    act(() => {
      window.dispatchEvent(new Event('blur'));
    });
    expect(screen.getByTestId('phase')).toHaveTextContent('paused');
  });

  it('reports phase changes', () => {
    vi.useFakeTimers();
    const onPhaseChange = vi.fn();
    render(
      <GameHost gameId="test-game" onPhaseChange={onPhaseChange}>
        {(api) => (
          <button type="button" onClick={api.start}>
            {api.phase}
          </button>
        )}
      </GameHost>,
    );
    act(() => vi.advanceTimersByTime(400));
    expect(onPhaseChange).toHaveBeenCalledWith('menu');
  });
});

describe('postMessage protocol', () => {
  it('accepts only valid, small envelopes', () => {
    expect(parseEnvelope(makeEnvelope('pause'))?.type).toBe('pause');
    expect(parseEnvelope({ v: 2, type: 'pause', payload: {} })).toBeNull();
    expect(parseEnvelope({ v: 1, type: 'unknown', payload: {} })).toBeNull();
    expect(parseEnvelope('not json')).toBeNull();
    expect(parseEnvelope(42)).toBeNull();
    expect(parseEnvelope('x'.repeat(MAX_MESSAGE_BYTES + 1))).toBeNull();
    expect(byteLength('abc')).toBe(3);
    expect(
      parseEnvelope({ v: 1, type: 'score', payload: { note: 'x'.repeat(MAX_MESSAGE_BYTES) } }),
    ).toBeNull();
  });

  it('checks origin and exact source window', () => {
    const source = {} as MessageEventSource;
    expect(
      isTrustedMessage({ origin: 'https://portal.test', source }, ['https://portal.test'], source),
    ).toBe(true);
    expect(
      isTrustedMessage({ origin: 'https://evil.test', source }, ['https://portal.test'], source),
    ).toBe(false);
    expect(
      isTrustedMessage({ origin: 'https://portal.test', source }, ['https://portal.test'], null),
    ).toBe(false);
    expect(
      isTrustedMessage(
        { origin: 'https://portal.test', source: {} as MessageEventSource },
        ['https://portal.test'],
        source,
      ),
    ).toBe(false);
  });
});
