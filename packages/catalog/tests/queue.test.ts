import { describe, expect, it } from 'vitest';

import { dateKeyInTimeZone, selectNextGame } from '../src/queue';
import type { GameManifest, QueueFile } from '../src/schema';

function queue(entries: QueueFile['entries']): QueueFile {
  return { schemaVersion: 1, entries };
}

const manifest = (slug: string, status: GameManifest['status']): GameManifest =>
  ({ slug, status }) as GameManifest;

describe('Asia/Kolkata publication calendar', () => {
  it('uses the India date at the 02:30 UTC publish time', () => {
    expect(dateKeyInTimeZone('2027-01-01T02:30:00Z')).toBe('2027-01-01');
    expect(dateKeyInTimeZone('2027-01-01T18:29:59Z')).toBe('2027-01-01');
    expect(dateKeyInTimeZone('2027-01-01T18:30:00Z')).toBe('2027-01-02');
    expect(() => dateKeyInTimeZone('not-a-date')).toThrow(RangeError);
  });

  it('selects the first approved entry that is due and not yet published', () => {
    const now = new Date('2026-12-31T02:30:00Z');
    const due = queue([
      { slug: 'draft-one', status: 'draft', publishAt: '2026-12-30T08:00:00+05:30' },
      { slug: 'future-one', status: 'approved', publishAt: '2027-01-02T08:00:00+05:30' },
      { slug: 'already-live', status: 'approved', publishAt: '2026-12-28T08:00:00+05:30' },
      { slug: 'first-due', status: 'approved', publishAt: '2026-12-30T08:00:00+05:30' },
      { slug: 'second-due', status: 'approved', publishAt: '2026-12-31T08:00:00+05:30' },
    ]);
    const result = selectNextGame(due, [manifest('already-live', 'published')], now);
    expect(result.entry?.slug).toBe('first-due');
    expect(result.alreadyPublishedToday).toBe(false);
  });

  it('accepts a game scheduled for later today in India even if UTC is still the previous day', () => {
    const queueFile = queue([
      { slug: 'today', status: 'approved', publishAt: '2027-01-01T08:00:00+05:30' },
    ]);
    expect(selectNextGame(queueFile, [], new Date('2027-01-01T02:30:00Z')).entry?.slug).toBe(
      'today',
    );
  });

  it('returns nothing when no approved entry is due', () => {
    const queueFile = queue([
      { slug: 'future', status: 'approved', publishAt: '2027-02-01T08:00:00+05:30' },
      { slug: 'rejected', status: 'rejected', publishAt: '2026-12-01T08:00:00+05:30' },
    ]);
    const result = selectNextGame(queueFile, [], new Date('2026-12-31T02:30:00Z'));
    expect(result.entry).toBeNull();
    expect(result.reason).toMatch(/No approved/);
  });

  it('never publishes twice on the same Asia/Kolkata date', () => {
    const due = queue([
      { slug: 'live-today', status: 'published', publishAt: '2026-12-31T08:00:00+05:30' },
      { slug: 'extra', status: 'approved', publishAt: '2026-12-31T08:00:00+05:30' },
    ]);
    const result = selectNextGame(due, [], new Date('2026-12-31T05:00:00Z'));
    expect(result.entry).toBeNull();
    expect(result.alreadyPublishedToday).toBe(true);
  });

  it('treats a late scheduled run as due on the next day', () => {
    const due = queue([
      { slug: 'late', status: 'approved', publishAt: '2026-12-31T08:00:00+05:30' },
    ]);
    const result = selectNextGame(due, [], new Date('2027-01-01T03:00:00Z'));
    expect(result.entry?.slug).toBe('late');
  });
});
