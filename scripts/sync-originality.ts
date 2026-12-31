import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { simHashSpecification } from '@lumen/catalog';

import { gameFolders, option, relativeToRoot } from './lib/project';

/**
 * Recompute originalityHash from spec.yaml for one game (--slug) or every game.
 * This script intentionally updates raw JSON before schema validation, so it can migrate old hashes.
 */
async function main(): Promise<void> {
  const slug = option('slug');
  let changed = 0;
  for (const folder of await gameFolders(slug)) {
    const specPath = join(folder, 'spec.yaml');
    const manifestPath = join(folder, 'game.json');
    let spec: string;
    try {
      spec = await readFile(specPath, 'utf8');
    } catch {
      continue;
    }
    const manifest = JSON.parse(await readFile(manifestPath, 'utf8')) as {
      slug?: string;
      originalityHash?: string;
      [key: string]: unknown;
    };
    const hash = simHashSpecification(spec);
    if (manifest.originalityHash === hash) continue;
    const updated = { ...manifest, originalityHash: hash };
    await writeFile(manifestPath, `${JSON.stringify(updated, null, 2)}\n`, 'utf8');
    changed += 1;
    console.log(
      `originality: ${manifest.slug ?? folder} -> ${hash} (${relativeToRoot(manifestPath)})`,
    );
  }
  console.log(`originality hashes updated: ${changed}`);
}

await main();
