import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ShaderCanvas } from '../src/ShaderCanvas';
import { installErrorCapture } from '../src/error-capture';
import { LeaderboardClient, cleanPlayerName, signSubmission } from '../src/leaderboard';
import { createTelemetry } from '../src/telemetry';
import { describeShaderLog } from '../src/webgl';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('ShaderCanvas and WebGL errors', () => {
  it('reports shader errors by name and line without source', () => {
    const error = describeShaderLog(
      "ERROR: 0:17: 'foo' : undeclared identifier\nsecret source line",
      'fragment',
    );
    expect(error.shaderName).toBe('fragment');
    expect(error.line).toBe(17);
    expect(error.message).toContain('fragment');
    expect(error.message).toContain('17');
    expect(error.message).not.toContain('secret source line');
    expect(describeShaderLog('', 'vertex').line).toBe(0);
  });

  it('shows an accessible fallback without WebGL2', async () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    render(<ShaderCanvas fragmentSource="void main() {}" fallbackMessage="No WebGL2 here." />);
    expect(await screen.findByRole('alert')).toHaveTextContent('No WebGL2 here.');
    expect(screen.getByRole('img')).toBeInTheDocument();
  });
});

describe('LeaderboardClient', () => {
  it('normalizes player names', () => {
    expect(cleanPlayerName('  Ada❤️!!  ')).toBe('Ada');
    expect(cleanPlayerName('x'.repeat(40))).toHaveLength(16);
  });

  it('signs deterministically', async () => {
    async function run() {
      return signSubmission(
        { gameId: 'g', playerName: 'Ada', score: 10, durationMs: 1000, nonce: 'n' },
        'key',
      );
    }
    vi.stubGlobal('crypto', globalThis.crypto);
    const first = await run();
    const second = await run();
    expect(first).toBe(second);
    expect(first).toMatch(/^[0-9a-f]{64}$/);
  });

  it('queues submissions when the network fails and flushes later', async () => {
    const storage = new Map<string, string>();
    const backend = {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => void storage.set(key, value),
      removeItem: (key: string) => void storage.delete(key),
    };
    const fetcher = vi
      .fn<typeof fetch>()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(new Response('{}', { status: 200 }));
    const client = new LeaderboardClient({
      endpoint: '/scores',
      gameId: 'g',
      hmacKey: 'k',
      storage: backend,
      fetcher,
    });
    expect(
      await client.submit({ playerName: 'Ada', score: 12.4, durationMs: 900, nonce: 'n1' }),
    ).toBe('queued');
    expect(client.pendingCount).toBe(1);
    expect(await client.flush()).toBe(1);
    expect(client.pendingCount).toBe(0);
    expect(await client.flush()).toBe(0);
  });

  it('rejects invalid submissions and drops permanent 4xx failures', async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response('{}', { status: 400 }));
    const client = new LeaderboardClient({
      endpoint: '/scores',
      gameId: 'g',
      hmacKey: 'k',
      storage: null,
      fetcher,
    });
    expect(await client.submit({ playerName: '', score: 1, durationMs: 1, nonce: 'n' })).toBe(
      'rejected',
    );
    expect(await client.submit({ playerName: 'Ada', score: 1, durationMs: 1, nonce: 'n' })).toBe(
      'sent',
    );
  });
});

describe('telemetry', () => {
  it('honors consent and Do Not Track', () => {
    const sent: string[] = [];
    const sendBeacon = vi.fn((_url: string, data?: BodyInit | null) => {
      sent.push(String(data));
      return true;
    });
    vi.stubGlobal('navigator', { ...navigator, sendBeacon, doNotTrack: null });
    const denied = createTelemetry({ endpoint: '/t', hasConsent: () => false, doNotTrack: false });
    denied.track('game_start');
    expect(denied.pending).toBe(0);

    const dnt = createTelemetry({ endpoint: '/t', hasConsent: () => true, doNotTrack: true });
    dnt.track('game_start');
    expect(dnt.flush()).toBe(true);

    const allowed = createTelemetry({
      endpoint: '/t',
      hasConsent: () => true,
      doNotTrack: false,
      batchSize: 2,
    });
    allowed.track('game_start', { slug: 'x', ignored: null as unknown as string });
    allowed.track('game_over', { score: 5 });
    expect(sendBeacon).toHaveBeenCalledTimes(1);
    expect(sent.length).toBe(1);
    expect(allowed.flush()).toBe(true);
  });
});

describe('error capture', () => {
  it('deduplicates reports and caps them at ten', () => {
    const seen: string[] = [];
    const capture = installErrorCapture({ onError: (error) => seen.push(error.message) });
    for (let index = 0; index < 15; index += 1) {
      window.dispatchEvent(new ErrorEvent('error', { message: `boom ${index}` }));
      window.dispatchEvent(new ErrorEvent('error', { message: `boom ${index}` }));
    }
    expect(seen).toHaveLength(10);
    expect(capture.count).toBe(10);
    capture.uninstall();
    window.dispatchEvent(new ErrorEvent('error', { message: 'after' }));
    expect(seen).toHaveLength(10);
  });
});
