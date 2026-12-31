import { z } from 'zod';

const MAX_BYTES = 64 * 1024;

const envelopeSchema = z
  .object({
    v: z.literal(1),
    type: z.enum([
      'ready',
      'score',
      'gameOver',
      'pause',
      'resume',
      'requestFullscreen',
      'saveProgress',
      'loadProgress',
    ]),
    payload: z.record(z.string(), z.unknown()),
  })
  .strict();

export type GameMessage = z.infer<typeof envelopeSchema>;

/** Validate a message from the game iframe. Size check happens before Zod parsing. */
export function parseGameMessage(data: unknown): GameMessage | null {
  if (data === null || typeof data !== 'object') return null;
  try {
    if (new TextEncoder().encode(JSON.stringify(data)).byteLength > MAX_BYTES) return null;
  } catch {
    return null;
  }
  const parsed = envelopeSchema.safeParse(data);
  return parsed.success ? parsed.data : null;
}
