import { z } from 'zod';

import { gameManifestSchema, queueFileSchema, SCHEMA_VERSION } from './schema';

/** JSON Schema (draft 2020-12) generated from the same Zod source used at runtime. */
export function manifestJsonSchema(): Record<string, unknown> {
  return {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    $id: `https://lumenarcade.example/schemas/game-${SCHEMA_VERSION}.schema.json`,
    ...(z.toJSONSchema(gameManifestSchema, { target: 'draft-2020-12' }) as Record<string, unknown>),
  };
}

export function queueJsonSchema(): Record<string, unknown> {
  return {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    $id: 'https://lumenarcade.example/schemas/queue-1.schema.json',
    ...(z.toJSONSchema(queueFileSchema, { target: 'draft-2020-12' }) as Record<string, unknown>),
  };
}
