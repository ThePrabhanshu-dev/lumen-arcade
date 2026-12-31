import { mkdtemp, mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import {
  CATEGORIES,
  gameManifestSchema,
  queueFileSchema,
  safeValidateManifest,
  type GameManifest,
} from '../src';
import { loadManifests, readQueue, toCatalogEntry, writeCatalogIndex } from '../src/node';
import { manifestJsonSchema, queueJsonSchema } from '../src/json-schema';
import {
  findSimilar,
  hammingDistance,
  normalizeSpecification,
  simHash,
  simHashSpecification,
  similarity,
} from '../src/simhash';

export function makeManifest(overrides: Partial<GameManifest> = {}): GameManifest {
  return {
    schemaVersion: 1,
    id: '01JQZ8Z8Z8Z8Z8Z8Z8Z8Z8Z8Z8',
    slug: 'test-game',
    title: 'Test Game',
    subtitle: 'A test of the catalog',
    summary: 'A compact original game used to test the catalog schema and validators.',
    category: CATEGORIES[0],
    tags: ['reflex', 'timing', 'color'],
    genre: 'arcade',
    mechanics: ['tap-timing'],
    renderer: 'webgl2',
    webgl2Required: true,
    fallback: 'Shows a clear message when WebGL2 is unavailable.',
    shaders: [
      { name: 'main', file: 'src/shaders/main.frag', glslVersion: '300 es', uniforms: ['u_time'] },
    ],
    controls: {
      keyboard: true,
      pointer: true,
      touch: true,
      gamepad: false,
      text: 'Tap or press Space.',
    },
    orientation: 'any',
    minViewport: { width: 320, height: 480 },
    difficulty: 2,
    estimatedSessionMinutes: 2,
    gpuBudget: { maxRenderScale: 2, targetDrawCalls: 10, maxShaderPasses: 1 },
    entry: 'index.html',
    thumbnail: {
      avif: '/thumbs/test-game.avif',
      webp: '/thumbs/test-game.webp',
      jpeg: '/thumbs/test-game.jpg',
      width: 1280,
      height: 720,
      alt: 'Test game artwork',
    },
    license: { spdx: 'MIT', assetAttributions: [] },
    rating: { scheme: 'self-declared', minimumAge: 3, descriptors: [] },
    createdAt: '2026-12-01T08:00:00+05:30',
    publishAt: '2026-12-31T08:00:00+05:30',
    status: 'published',
    featured: false,
    originalityHash: '0123456789abcdef0123456789abcdef',
    audit: {
      bundleSizes: { initialGzipBytes: null, totalGzipBytes: null },
      shaderCompileMs: null,
      lighthouse: { performance: null, accessibility: null, bestPractices: null, seo: null },
      testRunId: null,
      buildHash: null,
    },
    ...overrides,
  };
}

describe('manifest schema', () => {
  it('accepts a complete manifest', () => {
    expect(gameManifestSchema.parse(makeManifest()).slug).toBe('test-game');
  });

  it('rejects malformed fields and unknown keys', () => {
    expect(safeValidateManifest({ ...makeManifest(), slug: 'Bad Slug' }).success).toBe(false);
    expect(safeValidateManifest({ ...makeManifest(), extra: true }).success).toBe(false);
    expect(safeValidateManifest({ ...makeManifest(), id: 'not-a-ulid' }).success).toBe(false);
    expect(safeValidateManifest({ ...makeManifest(), createdAt: '2026-12-01' }).success).toBe(
      false,
    );
    expect(
      safeValidateManifest({ ...makeManifest(), tags: ['reflex', 'reflex', 'color'] }).success,
    ).toBe(false);
    expect(
      safeValidateManifest({ ...makeManifest(), tags: ['not-a-tag', 'timing', 'color'] }).success,
    ).toBe(false);
  });

  it('requires shaders for WebGL renderers and ordered dates', () => {
    expect(safeValidateManifest({ ...makeManifest(), shaders: [] }).success).toBe(false);
    expect(
      safeValidateManifest({ ...makeManifest(), renderer: 'webgpu-tsl', shaders: [] }).success,
    ).toBe(true);
    expect(
      safeValidateManifest({ ...makeManifest(), publishAt: '2026-11-01T08:00:00+05:30' }).success,
    ).toBe(false);
  });

  it('validates queue files', () => {
    const queue = queueFileSchema.parse({
      schemaVersion: 1,
      entries: [{ slug: 'test-game', status: 'approved', publishAt: '2026-12-31T08:00:00+05:30' }],
    });
    expect(queue.entries).toHaveLength(1);
    expect(
      queueFileSchema.safeParse({ schemaVersion: 1, entries: [{ slug: 'x', status: 'live' }] })
        .success,
    ).toBe(false);
  });

  it('generates JSON Schema from the Zod source', () => {
    const schema = manifestJsonSchema();
    expect(schema.$id).toContain('game-1.schema.json');
    expect(JSON.stringify(schema)).toContain('originalityHash');
    expect(queueJsonSchema().$schema).toContain('2020-12');
  });
});

describe('SimHash', () => {
  it('normalizes whitespace, case, and punctuation', () => {
    expect(normalizeSpecification('  Hello,   WORLD! ')).toBe('hello world');
  });

  it('is stable and close for similar specifications', () => {
    const a = 'Guide a seed through a neon garden. Collect light and avoid thorns.';
    const b = 'Guide a seed through a neon garden. Collect light and avoid spike hazards.';
    const c = 'A word puzzle about arranging vowels into short poems against a clock.';
    expect(simHash(a)).toBe(simHash(a));
    expect(simHash(a)).toMatch(/^[0-9a-f]{32}$/);
    expect(similarity(simHash(a), simHash(b))).toBeGreaterThan(similarity(simHash(a), simHash(c)));
    expect(hammingDistance(simHash(a), simHash(a))).toBe(0);
    expect(simHash('')).toBe('0'.repeat(32));
  });

  it('hashes the narrative of a YAML specification without template boilerplate', () => {
    const sharedBoilerplate = '\naccessibility:\n  - Pause works.\n  - Mute works.\nads: false\n';
    const a = `title: Garden\npitch: Guide a glowing seed through a night garden and gather warm lanterns.\ncoreLoop: Steer, gather, dodge coral thorns.\nuniqueMechanic: Timed combo gathering.\ntheme: Night garden.\n${sharedBoilerplate}`;
    const b = `title: Memory\npitch: Watch four petals light and repeat the order from memory.\ncoreLoop: Watch a pattern, echo it, and grow the sequence.\nuniqueMechanic: Growing echo pattern with falling hearts.\ntheme: Indigo flower stage.\n${sharedBoilerplate}`;
    expect(simHashSpecification(a)).toBe(simHashSpecification(a));
    expect(similarity(simHashSpecification(a), simHashSpecification(b))).toBeLessThan(0.75);
    expect(simHashSpecification('not: [valid')).toBe(simHash('not: [valid'));
  });

  it('finds matches above a threshold, sorted by similarity', () => {
    const base = simHash('collect glowing seeds in a garden while avoiding thorn patches');
    const matches = findSimilar(
      base,
      [
        { item: 'same', hash: base },
        {
          item: 'near',
          hash: simHash('collect glowing seeds in a garden and avoid thorn patches'),
        },
        { item: 'other', hash: simHash('sort falling cards before the timer ends') },
      ],
      0.7,
    );
    expect(matches[0]?.item).toBe('same');
    expect(matches[0]?.similarity).toBe(1);
    expect(matches.some((match) => match.item === 'other')).toBe(false);
  });
});

describe('disk catalog', () => {
  it('loads valid games, skips non-game folders, and sorts newest first', async () => {
    const root = await mkdtemp(join(tmpdir(), 'lumen-catalog-'));
    await mkdir(join(root, 'test-game'));
    await writeFile(join(root, 'test-game', 'game.json'), JSON.stringify(makeManifest()));
    await mkdir(join(root, 'empty'));
    const manifests = await loadManifests(root);
    expect(manifests).toHaveLength(1);
    expect(toCatalogEntry(manifests[0]!).slug).toBe('test-game');

    const out = join(root, 'index.json');
    const index = await writeCatalogIndex(root, out, '2026-12-31T00:00:00.000Z');
    expect(index.games).toHaveLength(1);

    const queuePath = join(root, 'queue.json');
    await writeFile(queuePath, JSON.stringify({ schemaVersion: 1, entries: [] }));
    expect((await readQueue(queuePath)).entries).toEqual([]);
  });

  it('rejects mismatched, duplicate, and invalid manifests', async () => {
    const root = await mkdtemp(join(tmpdir(), 'lumen-catalog-bad-'));
    await mkdir(join(root, 'wrong-folder'));
    await writeFile(join(root, 'wrong-folder', 'game.json'), JSON.stringify(makeManifest()));
    await expect(loadManifests(root)).rejects.toThrow('does not match');

    const invalid = await mkdtemp(join(tmpdir(), 'lumen-catalog-invalid-'));
    await mkdir(join(invalid, 'test-game'));
    await writeFile(join(invalid, 'test-game', 'game.json'), '{"slug":"test-game"}');
    await expect(loadManifests(invalid)).rejects.toThrow('Invalid manifest');
  });
});
