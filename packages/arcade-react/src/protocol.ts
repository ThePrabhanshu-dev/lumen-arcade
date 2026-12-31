import { z } from 'zod';

export const MAX_MESSAGE_BYTES = 64 * 1024;

export const MESSAGE_TYPES = [
  'ready',
  'score',
  'gameOver',
  'pause',
  'resume',
  'requestFullscreen',
  'saveProgress',
  'loadProgress',
] as const;
export type MessageType = (typeof MESSAGE_TYPES)[number];

const payloadSchema = z.record(z.string(), z.unknown());
export const envelopeSchema = z
  .object({
    v: z.literal(1),
    type: z.enum(MESSAGE_TYPES),
    payload: payloadSchema,
  })
  .strict();

export type Envelope = z.infer<typeof envelopeSchema>;

export function byteLength(value: string): number {
  return new TextEncoder().encode(value).byteLength;
}

/** Parse and size-check an untrusted message. Returns null instead of throwing. */
export function parseEnvelope(data: unknown): Envelope | null {
  if (typeof data === 'string') {
    if (byteLength(data) > MAX_MESSAGE_BYTES) return null;
  } else if (data !== null && typeof data === 'object') {
    try {
      if (byteLength(JSON.stringify(data)) > MAX_MESSAGE_BYTES) return null;
    } catch {
      return null;
    }
  } else {
    return null;
  }
  const result = envelopeSchema.safeParse(data);
  return result.success ? result.data : null;
}

export function makeEnvelope(type: MessageType, payload: Record<string, unknown> = {}): Envelope {
  return { v: 1, type, payload };
}

/** True only for an explicit allow-listed origin and the expected iframe window. */
export function isTrustedMessage(
  event: Pick<MessageEvent, 'origin' | 'source'>,
  allowedOrigins: readonly string[],
  expectedSource: MessageEventSource | null,
): boolean {
  return (
    expectedSource !== null &&
    event.source === expectedSource &&
    allowedOrigins.includes(event.origin)
  );
}
