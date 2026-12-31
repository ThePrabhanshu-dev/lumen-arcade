import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

import { parse } from 'yaml';

export interface QueueRow {
  slug: string;
  status: string;
  publishAt: string;
  note?: string;
}

export interface AuditRecord {
  actor: string;
  timestamp: string;
  action: string;
  before: unknown;
  after: unknown;
}

function resolveGamesRoot(): string {
  const candidates = [
    process.env.LUMEN_GAMES_DIR,
    resolve(process.cwd(), '../../games'),
    resolve(process.cwd(), 'games'),
  ].filter((value): value is string => typeof value === 'string' && value.length > 0);
  return (
    candidates.find((candidate) => existsSync(join(candidate, 'queue.yaml'))) ??
    candidates[0] ??
    'games'
  );
}

export async function loadQueueRows(): Promise<QueueRow[]> {
  try {
    const raw: unknown = parse(await readFile(join(resolveGamesRoot(), 'queue.yaml'), 'utf8'));
    if (raw === null || typeof raw !== 'object') return [];
    const entries = (raw as { entries?: unknown }).entries;
    if (!Array.isArray(entries)) return [];
    return entries
      .filter(
        (entry): entry is Record<string, unknown> => entry !== null && typeof entry === 'object',
      )
      .map((entry) => ({
        slug: String(entry.slug ?? ''),
        status: String(entry.status ?? ''),
        publishAt: String(entry.publishAt ?? ''),
        ...(typeof entry.note === 'string' ? { note: entry.note } : {}),
      }));
  } catch {
    return [];
  }
}

export async function loadAuditRecords(limit = 50): Promise<AuditRecord[]> {
  const path = join(process.cwd(), '.data', 'audit.jsonl');
  try {
    const lines = (await readFile(path, 'utf8')).trim().split('\n').filter(Boolean);
    return lines
      .slice(-limit)
      .reverse()
      .map((line) => JSON.parse(line) as AuditRecord);
  } catch {
    return [];
  }
}
