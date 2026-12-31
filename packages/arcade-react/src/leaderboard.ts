export interface LeaderboardSubmission {
  gameId: string;
  playerName: string;
  score: number;
  durationMs: number;
  nonce: string;
}

export interface SignedSubmission extends LeaderboardSubmission {
  signature: string;
}

interface QueueRecord extends SignedSubmission {
  queuedAt: number;
}

export interface LeaderboardClientOptions {
  endpoint: string;
  gameId: string;
  /** Per-game HMAC key. A server must still validate the score and nonce. */
  hmacKey: string;
  storageKey?: string;
  fetcher?: typeof fetch;
  storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null;
}

export type SubmitResult = 'sent' | 'queued' | 'rejected';

const MAX_QUEUE = 10;
const MAX_NAME_LENGTH = 16;

function bytesToHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export async function signSubmission(
  submission: LeaderboardSubmission,
  hmacKey: string,
): Promise<string> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(hmacKey),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const message = [
    submission.gameId,
    submission.nonce,
    submission.score,
    submission.durationMs,
  ].join('|');
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(message));
  return bytesToHex(signature);
}

/** Normalize a player name before sending it. Server-side filtering is still required. */
export function cleanPlayerName(name: string): string {
  return name
    .replace(/[^\p{L}\p{N} _-]/gu, '')
    .trim()
    .slice(0, MAX_NAME_LENGTH);
}

/**
 * Offline-capable leaderboard client. Signatures are bound to a server-issued nonce.
 * The client key is an integrity checksum, not a secret; server plausibility checks are required.
 */
export class LeaderboardClient {
  private readonly endpoint: string;
  private readonly gameId: string;
  private readonly hmacKey: string;
  private readonly storageKey: string;
  private readonly fetcher: typeof fetch;
  private readonly storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null;

  constructor(options: LeaderboardClientOptions) {
    this.endpoint = options.endpoint;
    this.gameId = options.gameId;
    this.hmacKey = options.hmacKey;
    this.storageKey = options.storageKey ?? `lumen:leaderboard:${options.gameId}`;
    this.fetcher = options.fetcher ?? fetch;
    let storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null =
      options.storage ?? null;
    if (!storage && typeof window !== 'undefined') {
      try {
        storage = window.localStorage;
      } catch {
        storage = null;
      }
    }
    this.storage = storage;
  }

  private readQueue(): QueueRecord[] {
    if (!this.storage) return [];
    try {
      const raw = this.storage.getItem(this.storageKey);
      if (!raw) return [];
      const parsed: unknown = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as QueueRecord[]) : [];
    } catch {
      return [];
    }
  }

  private writeQueue(queue: QueueRecord[]): void {
    if (!this.storage) return;
    try {
      if (queue.length === 0) this.storage.removeItem(this.storageKey);
      else this.storage.setItem(this.storageKey, JSON.stringify(queue.slice(-MAX_QUEUE)));
    } catch {
      // Quota failure: the submission is lost, gameplay continues.
    }
  }

  private async send(record: SignedSubmission): Promise<boolean> {
    try {
      const response = await this.fetcher(this.endpoint, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(record),
        keepalive: true,
      });
      if (response.ok) return true;
      return response.status < 500 && response.status !== 429;
    } catch {
      return false;
    }
  }

  async submit(
    input: Omit<LeaderboardSubmission, 'gameId' | 'nonce'> & { nonce: string },
  ): Promise<SubmitResult> {
    const playerName = cleanPlayerName(input.playerName);
    const score = Math.max(0, Math.round(input.score));
    const durationMs = Math.max(0, Math.round(input.durationMs));
    if (!playerName || !input.nonce || !Number.isFinite(score)) return 'rejected';
    const unsigned: LeaderboardSubmission = {
      gameId: this.gameId,
      playerName,
      score,
      durationMs,
      nonce: input.nonce,
    };
    const signature = await signSubmission(unsigned, this.hmacKey);
    const record: SignedSubmission = { ...unsigned, signature };
    const online = typeof navigator === 'undefined' || navigator.onLine !== false;
    if (!online) {
      this.writeQueue([...this.readQueue(), { ...record, queuedAt: Date.now() }]);
      return 'queued';
    }
    const accepted = await this.send(record);
    if (accepted) return 'sent';
    this.writeQueue([...this.readQueue(), { ...record, queuedAt: Date.now() }]);
    return 'queued';
  }

  /** Try to flush queued submissions. Stops at the first network failure. */
  async flush(): Promise<number> {
    const queue = this.readQueue();
    let sent = 0;
    while (queue.length > 0) {
      const next = queue[0] as QueueRecord;
      const accepted = await this.send(next);
      if (!accepted) break;
      queue.shift();
      sent += 1;
    }
    this.writeQueue(queue);
    return sent;
  }

  get pendingCount(): number {
    return this.readQueue().length;
  }
}
