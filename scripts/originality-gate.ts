import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

import {
  findSimilar,
  gameManifestSchema,
  simHashSpecification,
  type GameManifest,
} from '@lumen/catalog';
import { loadManifests } from '@lumen/catalog/node';

import { GAMES_ROOT, ROOT, gameFolders, option } from './lib/project';

const SIMILARITY_LIMIT = 0.85;
const THEME_TAGS = new Set([
  'neon',
  'garden',
  'ocean',
  'space',
  'minimal',
  'retro',
  'geometry',
  'abstract',
  'color',
  'relaxing',
  'challenging',
]);

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function loadBlocklist(): Promise<string[]> {
  const raw = await readFile(join(ROOT, 'scripts/data/blocklist.txt'), 'utf8');
  return raw
    .split('\n')
    .map((line) => line.trim().toLowerCase())
    .filter((line) => line.length > 0 && !line.startsWith('#'));
}

function manifestText(manifest: GameManifest): string {
  return [
    manifest.title,
    manifest.subtitle,
    manifest.summary,
    manifest.slug,
    manifest.genre,
    ...manifest.tags,
    ...manifest.mechanics,
    manifest.controls.text,
    ...manifest.license.assetAttributions.map((asset) => `${asset.asset} ${asset.source}`),
  ].join('\n');
}

function themeTags(manifest: GameManifest): Set<string> {
  return new Set(manifest.tags.filter((tag) => THEME_TAGS.has(tag)));
}

async function main(): Promise<void> {
  const slug = option('slug');
  const blocklist = await loadBlocklist();
  const allManifests = await loadManifests(GAMES_ROOT);
  const targets = slug ? allManifests.filter((manifest) => manifest.slug === slug) : allManifests;
  if (targets.length === 0) {
    console.error(`Originality gate: no game found for ${slug ?? 'the catalog'}.`);
    process.exitCode = 1;
    return;
  }

  const failures: string[] = [];
  for (const folder of await gameFolders(slug)) {
    const folderSlug = folder.split('/').at(-1) ?? '';
    if (!targets.some((manifest) => manifest.slug === folderSlug)) continue;
    const manifest = gameManifestSchema.parse(
      JSON.parse(await readFile(join(folder, 'game.json'), 'utf8')),
    );
    const specText = await readFile(join(folder, 'spec.yaml'), 'utf8');
    const spec = simHashSpecification(specText);
    if (spec !== manifest.originalityHash) {
      failures.push(`${manifest.slug}: manifest originalityHash does not match spec.yaml.`);
    }

    const text = `${manifestText(manifest)}\n${specText}`.toLowerCase();
    for (const term of blocklist) {
      const pattern = new RegExp(`(^|[^a-z0-9])${escapeRegExp(term)}($|[^a-z0-9])`, 'i');
      if (pattern.test(text)) failures.push(`${manifest.slug}: blocklist hit "${term}".`);
    }

    const candidates = allManifests
      .filter((other) => other.slug !== manifest.slug)
      .map((other) => ({ item: other, hash: other.originalityHash }));
    const similar = findSimilar(spec, candidates, SIMILARITY_LIMIT);
    for (const match of similar) {
      failures.push(
        `${manifest.slug}: ${(match.similarity * 100).toFixed(1)}% similar to ${match.item.slug} (limit ${SIMILARITY_LIMIT * 100}%).`,
      );
    }

    for (const other of allManifests) {
      if (other.slug === manifest.slug) continue;
      const sameMechanics =
        [...manifest.mechanics].sort().join('|') === [...other.mechanics].sort().join('|');
      const sharedThemes = [...themeTags(manifest)].filter((tag) => themeTags(other).has(tag));
      if (sameMechanics && sharedThemes.length >= 2) {
        failures.push(
          `${manifest.slug}: mechanic set matches ${other.slug} with shared theme tags (${sharedThemes.join(', ')}).`,
        );
      }
    }

    const top = findSimilar(spec, candidates, 0)[0];
    console.log(
      `originality: ${manifest.slug} hash=${spec} closest=${top ? `${top.item.slug} ${(top.similarity * 100).toFixed(1)}%` : 'none'} blocklist=${blocklist.length} terms`,
    );
  }

  if (failures.length > 0) {
    for (const failure of failures) console.error(`FAIL ${failure}`);
    console.error(`Originality gate failed with ${failures.length} issue(s).`);
    process.exitCode = 1;
    return;
  }
  console.log(`Originality gate passed for ${targets.length} game(s).`);
}

await main();
