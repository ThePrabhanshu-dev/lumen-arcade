import { readdir, readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

import { ROOT } from './lib/project';

/**
 * Pages deploy guard: every game entry page in the exported portal must exist on the play host,
 * and every local script or stylesheet it references must exist too. Runs before the Pages
 * artifact is uploaded so a portal that points at missing bundles never goes live.
 */
const OUT_DIR = resolve(process.env.LUMEN_PORTAL_OUT_DIR ?? join(ROOT, 'apps/portal/out'));
const ENTRY_PATTERN = /https?:\/\/[^"'\\\s<>]+?\/0\.1\.0\/[a-f0-9]{12}\/index\.html/g;
const ASSET_PATTERN = /(?:src|href)="([^"]+)"/g;
const CONCURRENCY = 6;
const RETRIES = 4;
const FETCH_TIMEOUT_MS = 20_000;

interface GameEntry {
  slug: string;
  url: string;
}

interface FetchResult {
  ok: boolean;
  status: number;
  text: string;
  error?: string;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolveSleep) => setTimeout(resolveSleep, ms));
}

async function collectGameEntries(): Promise<GameEntry[]> {
  const gamesDir = join(OUT_DIR, 'games');
  const folders = await readdir(gamesDir, { withFileTypes: true });
  const slugs = folders
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
  if (slugs.length === 0) throw new Error(`No exported game pages found in ${gamesDir}`);

  const entries: GameEntry[] = [];
  for (const slug of slugs) {
    const html = await readFile(join(gamesDir, slug, 'index.html'), 'utf8');
    const urls = [...new Set(html.match(ENTRY_PATTERN) ?? [])];
    if (urls.length !== 1) {
      throw new Error(
        `Expected one play entry URL in games/${slug}/index.html, found ${urls.length}`,
      );
    }
    const url = urls[0]!;
    if (!url.includes(`/${slug}/0.1.0/`)) {
      throw new Error(`Play entry URL for ${slug} does not point at the ${slug} bundle: ${url}`);
    }
    entries.push({ slug, url });
  }
  return entries;
}

async function fetchText(url: string): Promise<FetchResult> {
  let lastStatus = 0;
  let lastError = '';
  for (let attempt = 1; attempt <= RETRIES; attempt += 1) {
    try {
      const response = await fetch(url, {
        redirect: 'follow',
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
        headers: { 'cache-control': 'no-cache' },
      });
      if (response.status === 200) {
        return { ok: true, status: 200, text: await response.text() };
      }
      lastStatus = response.status;
      await response.body?.cancel().catch(() => undefined);
      const retryable =
        response.status === 404 || response.status === 429 || response.status >= 500;
      if (!retryable) break;
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error);
    }
    if (attempt < RETRIES) await sleep(attempt * 1_500);
  }
  return {
    ok: false,
    status: lastStatus,
    text: '',
    error: lastError || (lastStatus ? `HTTP ${lastStatus}` : 'request failed'),
  };
}

async function mapPool<T>(
  items: T[],
  limit: number,
  worker: (item: T) => Promise<void>,
): Promise<void> {
  let next = 0;
  async function run(): Promise<void> {
    while (next < items.length) {
      const item = items[next]!;
      next += 1;
      await worker(item);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => run()));
}

function localAssets(entryUrl: string, html: string): string[] {
  const base = new URL(entryUrl);
  const assets = new Set<string>();
  for (const match of html.matchAll(ASSET_PATTERN)) {
    const reference = match[1]?.trim();
    if (!reference || reference.startsWith('#')) continue;
    if (/^(?:data|blob|javascript|mailto):/i.test(reference)) continue;
    let resolved: URL;
    try {
      resolved = new URL(reference, entryUrl);
    } catch {
      continue;
    }
    if (resolved.origin !== base.origin) continue;
    resolved.hash = '';
    assets.add(resolved.href);
  }
  return [...assets];
}

async function main(): Promise<void> {
  const entries = await collectGameEntries();
  const failures: string[] = [];
  const assetsByUrl = new Map<string, string[]>();

  await mapPool(entries, CONCURRENCY, async ({ slug, url }) => {
    const page = await fetchText(url);
    if (!page.ok) {
      failures.push(`${slug} entry missing: ${url} (${page.error})`);
      return;
    }
    const assets = localAssets(url, page.text);
    if (assets.length === 0) {
      failures.push(`${slug} entry has no local script or stylesheet references: ${url}`);
      return;
    }
    for (const asset of assets) {
      const owners = assetsByUrl.get(asset) ?? [];
      owners.push(slug);
      assetsByUrl.set(asset, owners);
    }
  });

  const assetUrls = [...assetsByUrl.keys()].sort();
  await mapPool(assetUrls, CONCURRENCY, async (url) => {
    const result = await fetchText(url);
    if (!result.ok) {
      const owners = assetsByUrl.get(url)?.join(', ') ?? 'unknown game';
      failures.push(`${owners} linked file missing: ${url} (${result.error})`);
    }
  });

  if (failures.length > 0) {
    console.error(
      `Play host check failed: ${failures.length} problem(s). The portal will not deploy.`,
    );
    for (const failure of failures) console.error(`- ${failure}`);
    console.error(
      'Run build-play.yml in ThePrabhanshu-dev/lumen-arcade-play and wait for it to succeed, then re-run this workflow. See docs/runbooks/release.md.',
    );
    process.exitCode = 1;
    return;
  }
  console.log(
    `Play host check passed: all ${entries.length} game entry pages and ${assetUrls.length} linked files exist on the play host.`,
  );
}

try {
  await main();
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
