import { existsSync } from 'node:fs';
import { cp, mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';

export const PUBLISH_FAULT_POINTS = [
  'after-upload',
  'after-manifest',
  'during-portal-swap',
  'after-portal-swap',
  'portal-verification',
  'game-verification',
] as const;

export type PublishFaultPoint = (typeof PUBLISH_FAULT_POINTS)[number];

export type PublishStage =
  | 'validate'
  | 'upload-game'
  | 'write-manifest'
  | 'swap-portal'
  | 'verify-portal'
  | 'verify-game'
  | 'verify-http'
  | 'record';

export class InjectedFailureError extends Error {
  constructor(public readonly point: PublishFaultPoint) {
    super(`Injected staging failure at ${point}.`);
    this.name = 'InjectedFailureError';
  }
}

export class PublishStageError extends Error {
  constructor(
    public readonly stage: PublishStage,
    message: string,
  ) {
    super(message);
    this.name = 'PublishStageError';
  }
}

export interface ReleasePointer {
  releaseId: string;
  engineVersion: string;
  buildHash: string;
  publishedAt: string;
}

export interface LatestManifest {
  schemaVersion: 1;
  slug: string;
  current: ReleasePointer;
  previous: ReleasePointer | null;
  updatedAt: string;
}

export interface PublishHistoryEntry {
  releaseId: string;
  slug: string;
  environment: 'staging';
  engineVersion: string;
  buildHash: string;
  previousBuildHash: string | null;
  status: 'published' | 'rolled_back';
  startedAt: string;
  finishedAt: string;
  runId: string;
  incidentId?: string;
}

export interface IncidentRecord {
  id: string;
  releaseId: string;
  environment: 'staging';
  slug: string;
  buildHash: string;
  failedStage: PublishStage;
  message: string;
  rolledBackTo: string | null;
  rollbackSucceeded: boolean;
  rollbackError?: string;
  createdAt: string;
  runId: string;
}

export interface StagePublishOptions {
  /** Root of the staging publish area. The host serves `<root>/site/portal` and `<root>/site/play`. */
  root: string;
  slug: string;
  engineVersion: string;
  buildHash: string;
  gameDist: string;
  portalOut: string;
  siteUrl?: string;
  /** When set with playBaseUrl, the adapter also checks real HTTP 200 responses. */
  portalBaseUrl?: string;
  playBaseUrl?: string;
  faults?: readonly PublishFaultPoint[];
  releaseId?: string;
  now?: Date;
  runId?: string;
}

export interface StagePublishResult {
  environment: 'staging';
  releaseId: string;
  slug: string;
  engineVersion: string;
  buildHash: string;
  previousBuildHash: string | null;
  publishedAt: string;
  portalDirectory: string;
  gameDirectory: string;
  latestManifest: string;
  verification: 'filesystem' | 'filesystem+http';
  historyEntry: PublishHistoryEntry;
}

export class PublishRolledBackError extends Error {
  constructor(
    message: string,
    public readonly failedStage: PublishStage,
    public readonly rolledBackTo: string | null,
    public readonly incidentPath: string | null,
    public readonly rollbackSucceeded: boolean,
    options?: { cause?: unknown },
  ) {
    super(message, options);
    this.name = 'PublishRolledBackError';
  }
}

const SLUG_PATTERN = /^[a-z0-9-]+$/;
const VERSION_PATTERN = /^[0-9A-Za-z.-]+$/;
const HASH_PATTERN = /^[a-f0-9]{12}$/;
const RELEASE_ID_PATTERN = /^[a-z0-9-]+$/;

function assertSafeInputs(options: StagePublishOptions): void {
  if (!SLUG_PATTERN.test(options.slug))
    throw new PublishStageError('validate', `Invalid slug: ${options.slug}`);
  if (!VERSION_PATTERN.test(options.engineVersion)) {
    throw new PublishStageError('validate', `Invalid engine version: ${options.engineVersion}`);
  }
  if (!HASH_PATTERN.test(options.buildHash)) {
    throw new PublishStageError('validate', `Invalid build hash: ${options.buildHash}`);
  }
  if (options.releaseId && !RELEASE_ID_PATTERN.test(options.releaseId)) {
    throw new PublishStageError('validate', `Invalid release id: ${options.releaseId}`);
  }
  for (const fault of options.faults ?? []) {
    if (!PUBLISH_FAULT_POINTS.includes(fault)) {
      throw new PublishStageError('validate', `Unknown injected failure point: ${fault}`);
    }
  }
  if (!existsSync(join(options.gameDist, 'index.html'))) {
    throw new PublishStageError(
      'validate',
      `Game build is missing index.html: ${options.gameDist}`,
    );
  }
  if (!existsSync(join(options.portalOut, 'index.html'))) {
    throw new PublishStageError(
      'validate',
      `Portal export is missing index.html: ${options.portalOut}`,
    );
  }
  for (const file of ['sitemap.xml', 'feed.xml']) {
    if (!existsSync(join(options.portalOut, file))) {
      throw new PublishStageError(
        'validate',
        `Portal export is missing ${file}: ${options.portalOut}`,
      );
    }
  }
  if (Boolean(options.portalBaseUrl) !== Boolean(options.playBaseUrl)) {
    throw new PublishStageError(
      'validate',
      'portalBaseUrl and playBaseUrl must be set together for HTTP verification.',
    );
  }
}

function failIfInjected(options: StagePublishOptions, point: PublishFaultPoint): void {
  if (options.faults?.includes(point)) throw new InjectedFailureError(point);
}

async function writeJsonAtomic(path: string, value: unknown): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  const temporary = `${path}.${process.pid}.${Date.now()}.tmp`;
  await writeFile(temporary, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
  await rename(temporary, path);
}

async function readHistory(path: string): Promise<PublishHistoryEntry[]> {
  try {
    const parsed: unknown = JSON.parse(await readFile(path, 'utf8'));
    return Array.isArray(parsed) ? (parsed as PublishHistoryEntry[]) : [];
  } catch {
    return [];
  }
}

async function appendHistory(path: string, entry: PublishHistoryEntry): Promise<void> {
  const history = await readHistory(path);
  history.push(entry);
  await writeJsonAtomic(path, history);
}

async function readLatest(
  path: string,
): Promise<{ raw: string | null; value: LatestManifest | null }> {
  try {
    const raw = await readFile(path, 'utf8');
    const parsed: unknown = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed === 'object' &&
      'current' in parsed &&
      parsed.current &&
      typeof parsed.current === 'object' &&
      'buildHash' in parsed.current
    ) {
      return { raw, value: parsed as LatestManifest };
    }
    return { raw, value: null };
  } catch {
    return { raw: null, value: null };
  }
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function validatePortalPage(
  html: string,
  slug: string,
  siteUrl: string,
): { canonical: string } {
  const canonical = `${siteUrl.replace(/\/$/, '')}/games/${slug}/`;
  const canonicalPattern = new RegExp(
    `<link[^>]+rel=["']canonical["'][^>]+href=["']${escapeRegExp(canonical)}["']`,
    'i',
  );
  const canonicalReversePattern = new RegExp(
    `<link[^>]+href=["']${escapeRegExp(canonical)}["'][^>]+rel=["']canonical["']`,
    'i',
  );
  if (!canonicalPattern.test(html) && !canonicalReversePattern.test(html)) {
    throw new PublishStageError(
      'verify-portal',
      `Portal page is missing canonical link to ${canonical}.`,
    );
  }
  const jsonLdBlocks = [
    ...html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi),
  ];
  const jsonLd = jsonLdBlocks.map((match) => match[1] ?? '').join('\n');
  if (!jsonLd.includes('"@type":"VideoGame"') && !jsonLd.includes('"@type": "VideoGame"')) {
    throw new PublishStageError(
      'verify-portal',
      'Portal page JSON-LD is missing the VideoGame type.',
    );
  }
  if (
    !jsonLd.includes('"gamePlatform":"Web browser"') &&
    !jsonLd.includes('"gamePlatform": "Web browser"')
  ) {
    throw new PublishStageError(
      'verify-portal',
      'Portal page JSON-LD is missing gamePlatform Web browser.',
    );
  }
  if (/"aggregateRating"\s*:/.test(jsonLd)) {
    throw new PublishStageError(
      'verify-portal',
      'Portal page JSON-LD has an aggregateRating without real ratings.',
    );
  }
  return { canonical };
}

async function fetchText(url: string, stage: PublishStage): Promise<string> {
  let response: Response;
  try {
    response = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(10_000) });
  } catch (error) {
    throw new PublishStageError(stage, `HTTP check failed for ${url}: ${String(error)}`);
  }
  if (response.status !== 200) {
    throw new PublishStageError(stage, `Expected HTTP 200 from ${url}, got ${response.status}.`);
  }
  return response.text();
}

async function verifyHttp(options: StagePublishOptions, latest: LatestManifest): Promise<void> {
  if (!options.portalBaseUrl || !options.playBaseUrl) return;
  const siteUrl = options.siteUrl ?? 'https://lumenarcade.example';
  const portalUrl = `${options.portalBaseUrl.replace(/\/$/, '')}/games/${options.slug}/`;
  const portalHtml = await fetchText(portalUrl, 'verify-http');
  validatePortalPage(portalHtml, options.slug, siteUrl);

  const gameUrl = `${options.playBaseUrl.replace(/\/$/, '')}/${options.slug}/${options.engineVersion}/${options.buildHash}/index.html`;
  await fetchText(gameUrl, 'verify-http');

  const manifestUrl = `${options.playBaseUrl.replace(/\/$/, '')}/${options.slug}/latest.json`;
  const manifestRaw = await fetchText(manifestUrl, 'verify-http');
  let remoteLatest: unknown;
  try {
    remoteLatest = JSON.parse(manifestRaw);
  } catch {
    throw new PublishStageError(
      'verify-http',
      `latest.json from ${manifestUrl} is not valid JSON.`,
    );
  }
  if (
    !remoteLatest ||
    typeof remoteLatest !== 'object' ||
    !('current' in remoteLatest) ||
    (remoteLatest as LatestManifest).current.buildHash !== latest.current.buildHash
  ) {
    throw new PublishStageError(
      'verify-http',
      `latest.json from ${manifestUrl} does not point to ${options.buildHash}.`,
    );
  }
}

/**
 * Publish one immutable game build and the matching static portal export into a staging area.
 * The release is verified on disk (and over HTTP when base URLs are given). Any failure after
 * mutation restores the previous latest.json and portal export, writes an incident record, and
 * throws PublishRolledBackError. Manifests, queue.yaml, and changelog are not mutated in staging.
 */
export async function stagePublish(options: StagePublishOptions): Promise<StagePublishResult> {
  assertSafeInputs(options);
  const now = options.now ?? new Date();
  const nowIso = now.toISOString();
  const runId = options.runId ?? process.env.GITHUB_RUN_ID ?? 'local';
  const releaseId =
    options.releaseId ??
    `${options.slug}-${options.buildHash}-${nowIso.replace(/[^0-9]/g, '').slice(0, 14)}`;
  const siteUrl = options.siteUrl ?? 'https://lumenarcade.example';

  const root = resolve(options.root);
  const siteRoot = join(root, 'site');
  const portalDir = join(siteRoot, 'portal');
  const playRoot = join(siteRoot, 'play');
  const slugPlayRoot = join(playRoot, options.slug);
  const gameDir = join(slugPlayRoot, options.engineVersion, options.buildHash);
  const latestPath = join(slugPlayRoot, 'latest.json');
  const historyPath = join(root, 'publish-history.json');
  const incidentsDir = join(root, 'incidents');
  const workDir = join(root, '.work', releaseId);
  const portalNew = join(workDir, 'portal-new');
  const portalBackup = join(workDir, 'portal-backup');
  const gameNew = join(workDir, 'game-new');

  const before = await readLatest(latestPath);
  const previous = before.value;
  let portalSwapped = false;
  let portalBackedUp = false;
  let latestChanged = false;
  let gameDirectoryCreated = false;

  const startedAt = nowIso;
  let stage: PublishStage = 'validate';

  try {
    // Upload immutable game build first. A retry of the same content-addressed build is a no-op.
    stage = 'upload-game';
    await mkdir(workDir, { recursive: true });
    await mkdir(slugPlayRoot, { recursive: true });
    await mkdir(dirname(gameDir), { recursive: true });
    if (existsSync(gameDir)) {
      if (!existsSync(join(gameDir, 'index.html'))) {
        await rm(gameDir, { recursive: true, force: true });
        await cp(options.gameDist, gameNew, { recursive: true });
        await rename(gameNew, gameDir);
        gameDirectoryCreated = true;
      }
    } else {
      await cp(options.gameDist, gameNew, { recursive: true });
      await rename(gameNew, gameDir);
      gameDirectoryCreated = true;
    }
    failIfInjected(options, 'after-upload');

    // Repoint the play manifest atomically to the new build.
    stage = 'write-manifest';
    const current: ReleasePointer = {
      releaseId,
      engineVersion: options.engineVersion,
      buildHash: options.buildHash,
      publishedAt: nowIso,
    };
    const latest: LatestManifest = {
      schemaVersion: 1,
      slug: options.slug,
      current,
      previous: previous?.current ?? null,
      updatedAt: nowIso,
    };
    await writeJsonAtomic(latestPath, latest);
    latestChanged = true;
    failIfInjected(options, 'after-manifest');

    // Stage and swap the portal export, keeping the previous directory as a rollback backup.
    stage = 'swap-portal';
    await cp(options.portalOut, portalNew, { recursive: true });
    failIfInjected(options, 'during-portal-swap');
    if (existsSync(portalDir)) {
      await rename(portalDir, portalBackup);
      portalBackedUp = true;
    }
    await rename(portalNew, portalDir);
    portalSwapped = true;
    failIfInjected(options, 'after-portal-swap');

    // Verify the staged portal and play files.
    stage = 'verify-portal';
    failIfInjected(options, 'portal-verification');
    const portalPage = await readFile(join(portalDir, 'games', options.slug, 'index.html'), 'utf8');
    validatePortalPage(portalPage, options.slug, siteUrl);
    for (const file of ['sitemap.xml', 'feed.xml']) {
      if (!existsSync(join(portalDir, file))) {
        throw new PublishStageError('verify-portal', `Staged portal is missing ${file}.`);
      }
    }

    stage = 'verify-game';
    failIfInjected(options, 'game-verification');
    if (!existsSync(join(gameDir, 'index.html'))) {
      throw new PublishStageError(
        'verify-game',
        `Staged game is missing index.html at ${gameDir}.`,
      );
    }
    const stagedLatest = await readLatest(latestPath);
    if (stagedLatest.value?.current.buildHash !== options.buildHash) {
      throw new PublishStageError(
        'verify-game',
        'latest.json does not point to the staged build hash.',
      );
    }

    stage = 'verify-http';
    await verifyHttp(options, latest);

    stage = 'record';
    const historyEntry: PublishHistoryEntry = {
      releaseId,
      slug: options.slug,
      environment: 'staging',
      engineVersion: options.engineVersion,
      buildHash: options.buildHash,
      previousBuildHash: previous?.current.buildHash ?? null,
      status: 'published',
      startedAt,
      finishedAt: (options.now ?? new Date()).toISOString(),
      runId,
    };
    await appendHistory(historyPath, historyEntry);

    // The new portal is verified. Drop the rollback backup and work files.
    portalBackedUp = false;
    await rm(workDir, { recursive: true, force: true });

    return {
      environment: 'staging',
      releaseId,
      slug: options.slug,
      engineVersion: options.engineVersion,
      buildHash: options.buildHash,
      previousBuildHash: previous?.current.buildHash ?? null,
      publishedAt: nowIso,
      portalDirectory: portalDir,
      gameDirectory: gameDir,
      latestManifest: latestPath,
      verification: options.portalBaseUrl && options.playBaseUrl ? 'filesystem+http' : 'filesystem',
      historyEntry,
    };
  } catch (error) {
    // Roll back every mutation. Restore the portal directory first so the public page matches
    // the restored manifest even if a later rollback step fails.
    const rollbackErrors: string[] = [];
    let rollbackSucceeded = true;
    try {
      if (portalSwapped) {
        await rm(portalDir, { recursive: true, force: true });
        if (portalBackedUp && existsSync(portalBackup)) {
          await rename(portalBackup, portalDir);
        }
      } else if (existsSync(portalNew)) {
        await rm(portalNew, { recursive: true, force: true });
      }
    } catch (rollbackError) {
      rollbackSucceeded = false;
      rollbackErrors.push(`portal restore failed: ${String(rollbackError)}`);
    }
    try {
      if (latestChanged) {
        if (before.raw !== null)
          await writeJsonAtomic(latestPath, before.value ?? JSON.parse(before.raw));
        else await rm(latestPath, { force: true });
      }
    } catch (rollbackError) {
      rollbackSucceeded = false;
      rollbackErrors.push(`latest.json restore failed: ${String(rollbackError)}`);
    }
    if (gameDirectoryCreated && rollbackSucceeded === false) {
      rollbackErrors.push(
        'immutable game files and the portal backup were left in place for manual recovery',
      );
    }

    const failedStage = stage;
    const incidentId = releaseId;
    let incidentPath: string | null = join(incidentsDir, `${releaseId}.json`);
    try {
      const incident: IncidentRecord = {
        id: incidentId,
        releaseId,
        environment: 'staging',
        slug: options.slug,
        buildHash: options.buildHash,
        failedStage,
        message: error instanceof Error ? error.message : String(error),
        rolledBackTo: previous?.current.buildHash ?? null,
        rollbackSucceeded,
        ...(rollbackErrors.length > 0 ? { rollbackError: rollbackErrors.join('; ') } : {}),
        createdAt: (options.now ?? new Date()).toISOString(),
        runId,
      };
      await mkdir(incidentsDir, { recursive: true });
      await writeJsonAtomic(incidentPath, incident);
      await appendHistory(historyPath, {
        releaseId,
        slug: options.slug,
        environment: 'staging',
        engineVersion: options.engineVersion,
        buildHash: options.buildHash,
        previousBuildHash: previous?.current.buildHash ?? null,
        status: 'rolled_back',
        startedAt,
        finishedAt: (options.now ?? new Date()).toISOString(),
        runId,
        incidentId,
      });
    } catch (incidentError) {
      rollbackErrors.push(`incident record failed: ${String(incidentError)}`);
      rollbackSucceeded = false;
      incidentPath = null;
    }

    if (rollbackSucceeded && existsSync(workDir)) {
      await rm(workDir, { recursive: true, force: true }).catch(() => undefined);
    }

    const rolledBackTo = previous?.current.buildHash ?? null;
    const message = `Staging publish for ${options.slug}@${options.buildHash} failed at ${failedStage}: ${
      error instanceof Error ? error.message : String(error)
    } Rollback ${rollbackSucceeded ? 'restored' : 'FAILED to restore'} ${
      rolledBackTo ? `build ${rolledBackTo}` : 'the empty staging state'
    }.${incidentPath ? ` Incident: ${incidentPath}.` : ''}${
      rollbackErrors.length > 0 ? ` ${rollbackErrors.join('; ')}` : ''
    }`;
    throw new PublishRolledBackError(
      message,
      failedStage,
      rolledBackTo,
      incidentPath,
      rollbackSucceeded,
      {
        cause: error,
      },
    );
  }
}
