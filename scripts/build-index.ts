import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { manifestJsonSchema, queueJsonSchema } from '@lumen/catalog/json-schema';
import { writeCatalogIndex } from '@lumen/catalog/node';

import { ARTIFACTS_ROOT, GAMES_ROOT } from './lib/project';

/** Build the catalog index and versioned JSON Schemas as CI artifacts. */
async function main(): Promise<void> {
  const generatedAt = process.env.SOURCE_DATE_EPOCH
    ? new Date(Number(process.env.SOURCE_DATE_EPOCH) * 1000).toISOString()
    : new Date().toISOString();
  const outFile = join(ARTIFACTS_ROOT, 'catalog-index.json');
  const index = await writeCatalogIndex(GAMES_ROOT, outFile, generatedAt);
  const schemaDirectory = join(ARTIFACTS_ROOT, 'schema');
  await mkdir(schemaDirectory, { recursive: true });
  await writeFile(
    join(schemaDirectory, 'game-1.schema.json'),
    `${JSON.stringify(manifestJsonSchema(), null, 2)}\n`,
  );
  await writeFile(
    join(schemaDirectory, 'queue-1.schema.json'),
    `${JSON.stringify(queueJsonSchema(), null, 2)}\n`,
  );
  console.log(
    `catalog index: ${index.games.length} game(s) written to artifacts/catalog-index.json`,
  );
  console.log('schemas: artifacts/schema/game-1.schema.json, artifacts/schema/queue-1.schema.json');
}

await main();
