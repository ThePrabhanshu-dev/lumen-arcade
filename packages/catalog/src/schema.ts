import { z } from 'zod';

export const SCHEMA_VERSION = 1;
export const MANIFEST_FILE = 'game.json';

export const CATEGORIES = [
  'arcade',
  'puzzle',
  'action',
  'strategy',
  'racing',
  'word',
  'card',
  'idle',
  'casual',
] as const;
export type Category = (typeof CATEGORIES)[number];

/** Controlled tag vocabulary. Add values here and increment schemaVersion when a change breaks old data. */
export const TAGS = [
  'reflex',
  'timing',
  'memory',
  'spatial',
  'pattern',
  'geometry',
  'neon',
  'garden',
  'ocean',
  'space',
  'minimal',
  'retro',
  'physics',
  'strategy',
  'relaxing',
  'challenging',
  'score-chase',
  'one-button',
  'pointer',
  'keyboard',
  'single-player',
  'short-session',
  'abstract',
  'color',
  'indian',
  'traditional',
  'board',
  'street',
  'festival',
  'word',
  'quiz',
  'action',
  'casual',
] as const;
export type Tag = (typeof TAGS)[number];

export const RENDERERS = ['r3f', 'webgl2', 'canvas2d', 'webgpu-tsl'] as const;
export type Renderer = (typeof RENDERERS)[number];

export const STATUSES = ['draft', 'queued', 'published', 'unpublished'] as const;
export type GameStatus = (typeof STATUSES)[number];

export const QUEUE_STATUSES = ['draft', 'approved', 'scheduled', 'published', 'rejected'] as const;
export type QueueStatus = (typeof QUEUE_STATUSES)[number];

export const ALLOWED_LICENSES = [
  'MIT',
  'Apache-2.0',
  'BSD-3-Clause',
  'CC0-1.0',
  'CC-BY-4.0',
  'proprietary-original',
] as const;
export type AllowedLicense = (typeof ALLOWED_LICENSES)[number];

export const ORIENTATIONS = ['landscape', 'portrait', 'any'] as const;
export const AGES = [3, 7, 12, 16, 18] as const;

const isoWithOffset = z
  .string()
  .regex(
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/,
    'Use an ISO-8601 timestamp with an explicit offset.',
  );
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ulidPattern = /^[0-7][0-9A-HJKMNP-TV-Z]{25}$/;
const hexHashPattern = /^[0-9a-f]{32}$/;

export const shaderDeclarationSchema = z
  .object({
    name: z.string().regex(/^[a-z][a-z0-9_]*$/, 'Use a lower_snake_case shader name.'),
    file: z.string().min(1),
    glslVersion: z.literal('300 es'),
    uniforms: z.array(z.string().regex(/^u_[A-Za-z0-9_]+$/)).max(64),
  })
  .strict();

export const controlsSchema = z
  .object({
    keyboard: z.boolean(),
    pointer: z.boolean(),
    touch: z.boolean(),
    gamepad: z.boolean(),
    text: z.string().min(3).max(240),
  })
  .strict();

export const gameManifestSchema = z
  .object({
    schemaVersion: z.literal(SCHEMA_VERSION),
    id: z.string().regex(ulidPattern, 'Use a canonical 26-character ULID.'),
    slug: z.string().min(2).max(48).regex(slugPattern, 'Use lower kebab-case.'),
    title: z.string().min(2).max(60),
    subtitle: z.string().min(2).max(90),
    summary: z.string().min(20).max(280),
    category: z.enum(CATEGORIES),
    tags: z
      .array(z.enum(TAGS))
      .min(3)
      .max(8)
      .refine((tags) => new Set(tags).size === tags.length, 'Tags must be unique.'),
    genre: z.string().regex(slugPattern),
    mechanics: z
      .array(z.string().regex(slugPattern))
      .min(1)
      .max(8)
      .refine((items) => new Set(items).size === items.length, 'Mechanics must be unique.'),
    renderer: z.enum(RENDERERS),
    webgl2Required: z.boolean(),
    fallback: z.string().min(10).max(240),
    shaders: z.array(shaderDeclarationSchema).max(24),
    controls: controlsSchema,
    orientation: z.enum(ORIENTATIONS),
    minViewport: z
      .object({
        width: z.number().int().min(240).max(1920),
        height: z.number().int().min(240).max(1920),
      })
      .strict(),
    difficulty: z.number().int().min(1).max(5),
    estimatedSessionMinutes: z.number().min(0.5).max(60),
    gpuBudget: z
      .object({
        maxRenderScale: z.number().min(0.5).max(2),
        targetDrawCalls: z.number().int().min(1).max(1000),
        maxShaderPasses: z.number().int().min(0).max(16),
      })
      .strict(),
    entry: z.string().min(1),
    thumbnail: z
      .object({
        avif: z.string().min(1),
        webp: z.string().min(1),
        jpeg: z.string().min(1),
        width: z.number().int().min(64).max(4096),
        height: z.number().int().min(64).max(4096),
        alt: z.string().min(5).max(180),
      })
      .strict(),
    license: z
      .object({
        spdx: z.enum(ALLOWED_LICENSES),
        assetAttributions: z.array(
          z
            .object({
              asset: z.string().min(1),
              source: z.string().min(1),
              license: z.string().min(1),
            })
            .strict(),
        ),
      })
      .strict(),
    rating: z
      .object({
        scheme: z.literal('self-declared'),
        minimumAge: z.union([
          z.literal(3),
          z.literal(7),
          z.literal(12),
          z.literal(16),
          z.literal(18),
        ]),
        descriptors: z.array(z.string().max(40)).max(8),
      })
      .strict(),
    createdAt: isoWithOffset,
    publishAt: isoWithOffset,
    status: z.enum(STATUSES),
    featured: z.boolean(),
    originalityHash: z.string().regex(hexHashPattern, 'Use a 32-character lowercase hex SimHash.'),
    audit: z
      .object({
        bundleSizes: z
          .object({
            initialGzipBytes: z.number().int().nonnegative().nullable(),
            totalGzipBytes: z.number().int().nonnegative().nullable(),
          })
          .strict(),
        shaderCompileMs: z.number().nonnegative().nullable(),
        lighthouse: z
          .object({
            performance: z.number().min(0).max(100).nullable(),
            accessibility: z.number().min(0).max(100).nullable(),
            bestPractices: z.number().min(0).max(100).nullable(),
            seo: z.number().min(0).max(100).nullable(),
          })
          .strict(),
        testRunId: z.string().min(1).nullable(),
        buildHash: z.string().min(1).nullable(),
      })
      .strict(),
  })
  .strict()
  .superRefine((manifest, context) => {
    if (manifest.renderer === 'webgl2' && manifest.shaders.length === 0) {
      context.addIssue({
        code: 'custom',
        path: ['shaders'],
        message: 'Raw WebGL2 games must declare at least one shader program.',
      });
    }
    if (manifest.renderer === 'webgpu-tsl' && manifest.shaders.length > 0) {
      context.addIssue({
        code: 'custom',
        path: ['shaders'],
        message: 'WebGPURenderer does not support ShaderMaterial or RawShaderMaterial programs.',
      });
    }
    if (new Date(manifest.publishAt).getTime() < new Date(manifest.createdAt).getTime()) {
      context.addIssue({
        code: 'custom',
        path: ['publishAt'],
        message: 'publishAt must not be earlier than createdAt.',
      });
    }
  });

export type GameManifest = z.infer<typeof gameManifestSchema>;

export const queueEntrySchema = z
  .object({
    slug: z.string().regex(slugPattern),
    status: z.enum(QUEUE_STATUSES),
    publishAt: isoWithOffset,
    note: z.string().max(240).optional(),
  })
  .strict();
export type QueueEntry = z.infer<typeof queueEntrySchema>;

export const queueFileSchema = z
  .object({
    schemaVersion: z.literal(1),
    entries: z.array(queueEntrySchema),
  })
  .strict();
export type QueueFile = z.infer<typeof queueFileSchema>;

export function validateManifest(input: unknown): GameManifest {
  return gameManifestSchema.parse(input);
}

export function safeValidateManifest(input: unknown) {
  return gameManifestSchema.safeParse(input);
}
