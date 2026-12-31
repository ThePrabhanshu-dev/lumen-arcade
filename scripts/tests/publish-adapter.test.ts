import { existsSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import {
  PUBLISH_FAULT_POINTS,
  PublishRolledBackError,
  PublishStageError,
  stagePublish,
  validatePortalPage,
  type LatestManifest,
  type PublishFaultPoint,
  type PublishHistoryEntry,
} from '../lib/publish-adapter';

const SLUG = 'prism-tide';
const VERSION = '0.1.0';
const SITE = 'https://lumenarcade.example';
const HASH_A = 'aaaaaaaaaaaa';
const HASH_B = 'bbbbbbbbbbbb';

const temporaryDirectories: string[] = [];
const servers: Server[] = [];

afterEach(async () => {
  for (const server of servers.splice(0)) {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
  for (const directory of temporaryDirectories.splice(0)) {
    await rm(directory, { recursive: true, force: true });
  }
});

async function temporaryDirectory(prefix: string): Promise<string> {
  const directory = await mkdtemp(join(tmpdir(), prefix));
  temporaryDirectories.push(directory);
  return directory;
}

async function writeGameDist(directory: string, buildHash: string): Promise<void> {
  await mkdir(join(directory, 'assets'), { recursive: true });
  await writeFile(
    join(directory, 'index.html'),
    `<!doctype html><html data-build="${buildHash}"><body>game ${buildHash}</body></html>`,
  );
  await writeFile(join(directory, 'assets', 'game.js'), `console.log("${buildHash}");`);
}

async function writePortal(
  directory: string,
  slug: string,
  marker: string,
  options: { aggregateRating?: boolean } = {},
): Promise<void> {
  await mkdir(join(directory, 'games', slug), { recursive: true });
  const rating = options.aggregateRating ? ',"aggregateRating":{"ratingValue":5}' : '';
  await writeFile(
    join(directory, 'games', slug, 'index.html'),
    `<!doctype html><html><head><link rel="canonical" href="${SITE}/games/${slug}/"/>` +
      `<script type="application/ld+json">{"@context":"https://schema.org","@type":"VideoGame",` +
      `"name":"${slug}","gamePlatform":"Web browser"${rating}}</script></head><body>${marker}</body></html>`,
  );
  await writeFile(
    join(directory, 'sitemap.xml'),
    `<urlset data-release="${marker}"><url><loc>${SITE}/games/${slug}/</loc></url></urlset>`,
  );
  await writeFile(
    join(directory, 'feed.xml'),
    `<feed data-release="${marker}"><title>${slug} ${marker}</title></feed>`,
  );
  await writeFile(
    join(directory, 'index.html'),
    `<!doctype html><html><body>${marker}</body></html>`,
  );
}

async function readLatestManifest(path: string): Promise<LatestManifest> {
  return JSON.parse(await readFile(path, 'utf8')) as LatestManifest;
}

async function readHistory(path: string): Promise<PublishHistoryEntry[]> {
  return JSON.parse(await readFile(path, 'utf8')) as PublishHistoryEntry[];
}

interface Fixture {
  root: string;
  portalOut: string;
  distA: string;
  distB: string;
}

async function createFixture(): Promise<Fixture> {
  const base = await temporaryDirectory('lumen-stage-test-');
  const root = join(base, 'staging');
  const portalOut = join(base, 'portal-out');
  const distA = join(base, 'dist-a');
  const distB = join(base, 'dist-b');
  await writePortal(portalOut, SLUG, 'portal-A');
  await writeGameDist(distA, HASH_A);
  await writeGameDist(distB, HASH_B);
  return { root, portalOut, distA, distB };
}

async function startStaticStagingServer(
  fixture: Fixture,
): Promise<{ baseUrl: string; state: { failPlayIndex: boolean } }> {
  const siteRoot = join(fixture.root, 'site');
  const state = { failPlayIndex: false };
  const server = createServer(async (request, response) => {
    try {
      const url = new URL(request.url ?? '/', 'http://127.0.0.1');
      const pathname = url.pathname.endsWith('/') ? `${url.pathname}index.html` : url.pathname;
      const isPortal = pathname.startsWith('/games/');
      if (!isPortal && state.failPlayIndex && pathname.endsWith('index.html')) {
        response.writeHead(404, { 'content-type': 'text/plain' });
        response.end('injected missing play asset');
        return;
      }
      const file = join(siteRoot, isPortal ? 'portal' : 'play', pathname);
      const body = await readFile(file);
      const contentType = pathname.endsWith('.json')
        ? 'application/json'
        : pathname.endsWith('.xml')
          ? 'application/xml'
          : pathname.endsWith('.html')
            ? 'text/html; charset=utf-8'
            : 'application/octet-stream';
      response.writeHead(200, { 'content-type': contentType });
      response.end(body);
    } catch {
      response.writeHead(404, { 'content-type': 'text/plain' });
      response.end('not found');
    }
  });
  servers.push(server);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  if (!address || typeof address === 'string')
    throw new Error('Server did not bind to a TCP port.');
  return { baseUrl: `http://127.0.0.1:${address.port}`, state };
}

describe('staging publish adapter', () => {
  it('validates portal canonical links, JSON-LD, and rejects fabricated ratings', () => {
    const good =
      `<link rel="canonical" href="${SITE}/games/${SLUG}/"/>` +
      '<script type="application/ld+json">{"@type":"VideoGame","gamePlatform":"Web browser"}</script>';
    expect(validatePortalPage(good, SLUG, SITE).canonical).toBe(`${SITE}/games/${SLUG}/`);

    const noCanonical =
      '<script type="application/ld+json">{"@type":"VideoGame","gamePlatform":"Web browser"}</script>';
    expect(() => validatePortalPage(noCanonical, SLUG, SITE)).toThrow(PublishStageError);

    const rated = `${good}<script type="application/ld+json">{"@type":"VideoGame","aggregateRating":{"ratingValue":5}}</script>`;
    expect(() => validatePortalPage(rated, SLUG, SITE)).toThrow(/aggregateRating/);
  });

  it('publishes an immutable game build, portal export, manifest, and history record', async () => {
    const fixture = await createFixture();
    const result = await stagePublish({
      root: fixture.root,
      slug: SLUG,
      engineVersion: VERSION,
      buildHash: HASH_A,
      gameDist: fixture.distA,
      portalOut: fixture.portalOut,
      siteUrl: SITE,
      releaseId: `${SLUG}-a`,
      now: new Date('2026-12-31T02:30:00.000Z'),
      runId: 'test-run-1',
    });

    expect(result.environment).toBe('staging');
    expect(result.verification).toBe('filesystem');
    expect(result.previousBuildHash).toBeNull();
    expect(existsSync(join(result.gameDirectory, 'index.html'))).toBe(true);
    expect(
      await readFile(join(result.portalDirectory, 'games', SLUG, 'index.html'), 'utf8'),
    ).toContain('portal-A');

    const latest = await readLatestManifest(result.latestManifest);
    expect(latest.schemaVersion).toBe(1);
    expect(latest.current.buildHash).toBe(HASH_A);
    expect(latest.current.releaseId).toBe(`${SLUG}-a`);
    expect(latest.previous).toBeNull();

    const history = await readHistory(join(fixture.root, 'publish-history.json'));
    expect(history).toHaveLength(1);
    expect(history[0]).toMatchObject({
      releaseId: `${SLUG}-a`,
      status: 'published',
      environment: 'staging',
      buildHash: HASH_A,
      previousBuildHash: null,
      runId: 'test-run-1',
    });
  });

  it.each(PUBLISH_FAULT_POINTS)(
    'rolls back a failed second release injected at %s',
    async (fault: PublishFaultPoint) => {
      const fixture = await createFixture();
      const nowA = new Date('2026-12-31T02:30:00.000Z');
      await stagePublish({
        root: fixture.root,
        slug: SLUG,
        engineVersion: VERSION,
        buildHash: HASH_A,
        gameDist: fixture.distA,
        portalOut: fixture.portalOut,
        siteUrl: SITE,
        releaseId: `${SLUG}-a`,
        now: nowA,
        runId: 'run-a',
      });

      await writePortal(fixture.portalOut, SLUG, 'portal-B');

      let failure: unknown;
      try {
        await stagePublish({
          root: fixture.root,
          slug: SLUG,
          engineVersion: VERSION,
          buildHash: HASH_B,
          gameDist: fixture.distB,
          portalOut: fixture.portalOut,
          siteUrl: SITE,
          faults: [fault],
          releaseId: `release-b-${fault}`,
          now: new Date('2027-01-01T02:30:00.000Z'),
          runId: 'run-b',
        });
      } catch (error) {
        failure = error;
      }
      expect(failure).toBeInstanceOf(PublishRolledBackError);
      const rolledBack = failure as PublishRolledBackError;
      expect(rolledBack.rollbackSucceeded).toBe(true);
      expect(rolledBack.rolledBackTo).toBe(HASH_A);
      expect(rolledBack.message).toContain('Injected staging failure');
      expect(rolledBack.message).toContain(`Rollback restored build ${HASH_A}`);
      expect(rolledBack.incidentPath).not.toBeNull();
      expect(existsSync(rolledBack.incidentPath as string)).toBe(true);

      // The live staging pointers and portal export are back on release A.
      const latest = await readLatestManifest(
        join(fixture.root, 'site', 'play', SLUG, 'latest.json'),
      );
      expect(latest.current.buildHash).toBe(HASH_A);
      expect(latest.current.releaseId).toBe(`${SLUG}-a`);
      const portalPage = await readFile(
        join(fixture.root, 'site', 'portal', 'games', SLUG, 'index.html'),
        'utf8',
      );
      expect(portalPage).toContain('portal-A');
      expect(portalPage).not.toContain('portal-B');
      expect(await readFile(join(fixture.root, 'site', 'portal', 'sitemap.xml'), 'utf8')).toContain(
        'portal-A',
      );
      expect(await readFile(join(fixture.root, 'site', 'portal', 'feed.xml'), 'utf8')).toContain(
        'portal-A',
      );

      // The failed immutable build may remain, but nothing points at it.
      expect(
        existsSync(join(fixture.root, 'site', 'play', SLUG, VERSION, HASH_B, 'index.html')),
      ).toBe(true);

      const history = await readHistory(join(fixture.root, 'publish-history.json'));
      expect(history.map((entry) => entry.status)).toEqual(['published', 'rolled_back']);
      expect(history[1]).toMatchObject({
        releaseId: `release-b-${fault}`,
        status: 'rolled_back',
        buildHash: HASH_B,
        previousBuildHash: HASH_A,
        runId: 'run-b',
      });

      const incident = JSON.parse(await readFile(rolledBack.incidentPath as string, 'utf8')) as {
        rolledBackTo: string;
        rollbackSucceeded: boolean;
        buildHash: string;
        failedStage: string;
        environment: string;
      };
      expect(incident).toMatchObject({
        environment: 'staging',
        buildHash: HASH_B,
        rolledBackTo: HASH_A,
        rollbackSucceeded: true,
      });
      expect(incident.failedStage.length).toBeGreaterThan(0);
    },
  );

  it('restores the empty staging state when the first release fails after the portal swap', async () => {
    const fixture = await createFixture();
    await writePortal(fixture.portalOut, SLUG, 'portal-first');

    await expect(
      stagePublish({
        root: fixture.root,
        slug: SLUG,
        engineVersion: VERSION,
        buildHash: HASH_A,
        gameDist: fixture.distA,
        portalOut: fixture.portalOut,
        siteUrl: SITE,
        faults: ['after-portal-swap'],
        releaseId: 'first-release-fail',
        runId: 'run-first',
      }),
    ).rejects.toMatchObject({
      name: 'PublishRolledBackError',
      rollbackSucceeded: true,
      rolledBackTo: null,
      failedStage: 'swap-portal',
    });

    expect(existsSync(join(fixture.root, 'site', 'portal'))).toBe(false);
    expect(existsSync(join(fixture.root, 'site', 'play', SLUG, 'latest.json'))).toBe(false);

    const incident = JSON.parse(
      await readFile(join(fixture.root, 'incidents', 'first-release-fail.json'), 'utf8'),
    ) as { rolledBackTo: string | null; rollbackSucceeded: boolean };
    expect(incident.rolledBackTo).toBeNull();
    expect(incident.rollbackSucceeded).toBe(true);

    const history = await readHistory(join(fixture.root, 'publish-history.json'));
    expect(history).toHaveLength(1);
    expect(history[0]).toMatchObject({
      status: 'rolled_back',
      previousBuildHash: null,
      incidentId: 'first-release-fail',
    });
  });

  it('verifies HTTP 200 for portal, game index, and latest.json, then rolls back on a real 404', async () => {
    const fixture = await createFixture();
    const server = await startStaticStagingServer(fixture);

    const first = await stagePublish({
      root: fixture.root,
      slug: SLUG,
      engineVersion: VERSION,
      buildHash: HASH_A,
      gameDist: fixture.distA,
      portalOut: fixture.portalOut,
      siteUrl: SITE,
      portalBaseUrl: server.baseUrl,
      playBaseUrl: server.baseUrl,
      releaseId: `${SLUG}-http-a`,
      runId: 'run-http-a',
    });
    expect(first.verification).toBe('filesystem+http');

    await writePortal(fixture.portalOut, SLUG, 'portal-B-http');
    server.state.failPlayIndex = true;

    let failure: unknown;
    try {
      await stagePublish({
        root: fixture.root,
        slug: SLUG,
        engineVersion: VERSION,
        buildHash: HASH_B,
        gameDist: fixture.distB,
        portalOut: fixture.portalOut,
        siteUrl: SITE,
        portalBaseUrl: server.baseUrl,
        playBaseUrl: server.baseUrl,
        releaseId: `${SLUG}-http-b`,
        runId: 'run-http-b',
      });
    } catch (error) {
      failure = error;
    }
    expect(failure).toBeInstanceOf(PublishRolledBackError);
    const rolledBack = failure as PublishRolledBackError;
    expect(rolledBack.failedStage).toBe('verify-http');
    expect(rolledBack.rollbackSucceeded).toBe(true);
    expect(rolledBack.rolledBackTo).toBe(HASH_A);

    const latest = await readLatestManifest(
      join(fixture.root, 'site', 'play', SLUG, 'latest.json'),
    );
    expect(latest.current.buildHash).toBe(HASH_A);
    const portalPage = await readFile(
      join(fixture.root, 'site', 'portal', 'games', SLUG, 'index.html'),
      'utf8',
    );
    expect(portalPage).toContain('portal-A');
    expect(portalPage).not.toContain('portal-B-http');
  });

  it('rejects unsafe inputs before creating or changing the staging root', async () => {
    const fixture = await createFixture();
    await expect(
      stagePublish({
        root: fixture.root,
        slug: '../escape',
        engineVersion: VERSION,
        buildHash: HASH_A,
        gameDist: fixture.distA,
        portalOut: fixture.portalOut,
      }),
    ).rejects.toMatchObject({ name: 'PublishStageError', stage: 'validate' });
    expect(existsSync(fixture.root)).toBe(false);
  });
});
