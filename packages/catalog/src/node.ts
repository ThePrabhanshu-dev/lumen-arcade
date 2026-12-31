import { readdir, readFile, writeFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';

import { gameManifestSchema, queueFileSchema, type GameManifest, type QueueFile } from './schema';

export interface CatalogEntry {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  summary: string;
  category: GameManifest['category'];
  tags: string[];
  genre: string;
  mechanics: string[];
  renderer: GameManifest['renderer'];
  controls: GameManifest['controls'];
  orientation: GameManifest['orientation'];
  difficulty: number;
  estimatedSessionMinutes: number;
  thumbnail: GameManifest['thumbnail'];
  publishAt: string;
  featured: boolean;
  rating: GameManifest['rating'];
  license: GameManifest['license'];
  originalityHash: string;
  webgl2Required: boolean;
}

export interface CatalogIndex {
  schemaVersion: 1;
  generatedAt: string;
  games: CatalogEntry[];
}

export function toCatalogEntry(manifest: GameManifest): CatalogEntry {
  return {
    id: manifest.id,
    slug: manifest.slug,
    title: manifest.title,
    subtitle: manifest.subtitle,
    summary: manifest.summary,
    category: manifest.category,
    tags: [...manifest.tags],
    genre: manifest.genre,
    mechanics: [...manifest.mechanics],
    renderer: manifest.renderer,
    controls: { ...manifest.controls },
    orientation: manifest.orientation,
    difficulty: manifest.difficulty,
    estimatedSessionMinutes: manifest.estimatedSessionMinutes,
    thumbnail: { ...manifest.thumbnail },
    publishAt: manifest.publishAt,
    featured: manifest.featured,
    rating: { ...manifest.rating, descriptors: [...manifest.rating.descriptors] },
    license: {
      ...manifest.license,
      assetAttributions: manifest.license.assetAttributions.map((item) => ({ ...item })),
    },
    originalityHash: manifest.originalityHash,
    webgl2Required: manifest.webgl2Required,
  };
}

export async function readManifest(path: string): Promise<GameManifest> {
  const raw: unknown = JSON.parse(await readFile(path, 'utf8'));
  return gameManifestSchema.parse(raw);
}

/** Load and validate every games/<dir>/game.json folder. Throws on any invalid manifest. */
export async function loadManifests(gamesRoot: string): Promise<GameManifest[]> {
  const entries = await readdir(gamesRoot, { withFileTypes: true });
  const manifests: GameManifest[] = [];
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const path = join(gamesRoot, entry.name, 'game.json');
    try {
      const manifest = await readManifest(path);
      if (manifest.slug !== entry.name) {
        throw new Error(`Folder "${entry.name}" does not match manifest slug "${manifest.slug}".`);
      }
      manifests.push(manifest);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') continue;
      throw new Error(`Invalid manifest at ${path}: ${(error as Error).message}`);
    }
  }
  const ids = new Set<string>();
  const slugs = new Set<string>();
  for (const manifest of manifests) {
    if (ids.has(manifest.id)) throw new Error(`Duplicate game id: ${manifest.id}`);
    if (slugs.has(manifest.slug)) throw new Error(`Duplicate game slug: ${manifest.slug}`);
    ids.add(manifest.id);
    slugs.add(manifest.slug);
  }
  return manifests.sort((a, b) => {
    const delta = new Date(b.publishAt).getTime() - new Date(a.publishAt).getTime();
    return delta !== 0 ? delta : a.slug.localeCompare(b.slug);
  });
}

export async function readQueue(queuePath: string): Promise<QueueFile> {
  const raw: unknown = JSON.parse(await readFile(queuePath, 'utf8'));
  return queueFileSchema.parse(raw);
}

/** Write a deterministic index. generatedAt is supplied so tests and repeat builds are stable. */
export async function writeCatalogIndex(
  gamesRoot: string,
  outFile: string,
  generatedAt: string,
): Promise<CatalogIndex> {
  const manifests = await loadManifests(gamesRoot);
  const index: CatalogIndex = {
    schemaVersion: 1,
    generatedAt,
    games: manifests.map(toCatalogEntry),
  };
  await mkdir(join(outFile, '..'), { recursive: true });
  await writeFile(outFile, `${JSON.stringify(index, null, 2)}\n`, 'utf8');
  return index;
}

export function isPublished(manifest: GameManifest): boolean {
  return manifest.status === 'published' && new Date(manifest.publishAt).getTime() <= Date.now();
}
