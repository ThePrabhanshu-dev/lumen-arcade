import { existsSync } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { parse } from 'yaml';

import { queueFileSchema, type GameManifest, type QueueFile } from '@lumen/catalog';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
export const GAMES_ROOT = join(ROOT, 'games');
export const ARTIFACTS_ROOT = join(ROOT, 'artifacts');

export function flag(name: string): boolean {
  return process.argv.includes(`--${name}`);
}

export function option(name: string): string | undefined {
  const prefix = `--${name}=`;
  const found = process.argv.find((argument) => argument.startsWith(prefix));
  return found?.slice(prefix.length);
}

export async function readJson<T>(path: string): Promise<T> {
  return JSON.parse(await readFile(path, 'utf8')) as T;
}

export async function gameFolders(slug?: string): Promise<string[]> {
  if (slug) return [join(GAMES_ROOT, slug)];
  const entries = await readdir(GAMES_ROOT, { withFileTypes: true });
  return entries
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort()
    .map((name) => join(GAMES_ROOT, name));
}

export async function gameManifestFromFolder(folder: string): Promise<GameManifest> {
  return readJson<GameManifest>(join(folder, 'game.json'));
}

export async function readQueueYaml(): Promise<QueueFile> {
  const path = join(GAMES_ROOT, 'queue.yaml');
  const raw: unknown = parse(await readFile(path, 'utf8'));
  return queueFileSchema.parse(raw);
}

export function hasFile(path: string): boolean {
  return existsSync(path);
}

export function relativeToRoot(path: string): string {
  return path.startsWith(ROOT) ? path.slice(ROOT.length + 1) : path;
}

export const REQUIRED_SPEC_SECTIONS = [
  'title',
  'pitch',
  'playerVerb',
  'coreLoop',
  'controls',
  'winCondition',
  'failConditions',
  'scoring',
  'difficultyCurve',
  'sessionLengthSeconds',
  'uniqueMechanic',
  'theme',
  'renderer',
  'shaders',
  'gpuBudget',
  'accessibility',
  'originalAssets',
  'ads',
] as const;
