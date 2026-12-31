import type { GameManifest, QueueEntry, QueueFile } from './schema';

export const PUBLISH_TIME_ZONE = 'Asia/Kolkata';

/** YYYY-MM-DD in a given IANA time zone. Used for the Asia/Kolkata publication calendar. */
export function dateKeyInTimeZone(date: Date | string, timeZone = PUBLISH_TIME_ZONE): string {
  const instant = typeof date === 'string' ? new Date(date) : date;
  if (Number.isNaN(instant.getTime())) throw new RangeError(`Invalid date: ${String(date)}`);
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(instant);
  const value = (type: Intl.DateTimeFormatPartTypes): string =>
    parts.find((part) => part.type === type)?.value ?? '';
  return `${value('year')}-${value('month')}-${value('day')}`;
}

export interface SelectionResult {
  entry: QueueEntry | null;
  reason: string;
  alreadyPublishedToday: boolean;
}

/**
 * Choose the first approved, unpublished queue entry whose publishAt calendar date is on or
 * before today in Asia/Kolkata. Never returns a game twice for the same date (idempotency).
 */
export function selectNextGame(
  queue: QueueFile,
  manifests: readonly GameManifest[],
  now: Date = new Date(),
): SelectionResult {
  const today = dateKeyInTimeZone(now);
  const publishedSlugs = new Set<string>([
    ...manifests
      .filter((manifest) => manifest.status === 'published')
      .map((manifest) => manifest.slug),
    ...queue.entries.filter((entry) => entry.status === 'published').map((entry) => entry.slug),
  ]);

  const publishedToday = queue.entries.some(
    (entry) => entry.status === 'published' && dateKeyInTimeZone(entry.publishAt) === today,
  );
  if (publishedToday) {
    return {
      entry: null,
      reason: `A game is already published for ${today} (Asia/Kolkata). No second release is allowed.`,
      alreadyPublishedToday: true,
    };
  }

  for (const entry of queue.entries) {
    if (entry.status !== 'approved') continue;
    if (publishedSlugs.has(entry.slug)) continue;
    if (dateKeyInTimeZone(entry.publishAt) <= today) {
      return {
        entry,
        reason: `Selected ${entry.slug}; scheduled for ${dateKeyInTimeZone(entry.publishAt)} and due ${today}.`,
        alreadyPublishedToday: false,
      };
    }
  }

  return {
    entry: null,
    reason: `No approved, unpublished queue entry is due on or before ${today} (Asia/Kolkata).`,
    alreadyPublishedToday: false,
  };
}
