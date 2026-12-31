import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

import { ROOT } from './lib/project';

/**
 * Page-level JavaScript audit from the static export HTML.
 *
 * Product targets are 120 KiB gzip for catalog pages and 150 KiB gzip for game pages before Play.
 * Next.js 16 App Router with React 19 ships a larger framework baseline; see ADR-0005 and
 * KNOWN_GAPS.md (PERF-1). CI enforces the measured interim ceiling below so the budget cannot
 * regress silently until the framework baseline or target changes.
 */
const INTERIM_CEILING_BYTES = Number(process.env.LUMEN_PORTAL_JS_CEILING ?? 200 * 1024);
const OUT_DIR = join(ROOT, 'apps/portal/out');

const ROUTES = {
  catalog: [
    'index.html',
    'games/index.html',
    'category/arcade/index.html',
    'new/index.html',
    'about/index.html',
  ],
  gameBeforePlay: [
    'games/orbit-garden/index.html',
    'games/prism-tide/index.html',
    'games/echo-bloom/index.html',
  ],
};

async function gzipFile(path: string, cache: Map<string, number>): Promise<number> {
  const cached = cache.get(path);
  if (cached !== undefined) return cached;
  const bytes = gzipSync(await readFile(path), { level: 9 }).byteLength;
  cache.set(path, bytes);
  return bytes;
}

async function routeBytes(
  htmlRelativePath: string,
  cache: Map<string, number>,
): Promise<{ route: string; bytes: number; chunks: number }> {
  const htmlPath = join(OUT_DIR, htmlRelativePath);
  if (!existsSync(htmlPath)) throw new Error(`Missing exported page: ${htmlRelativePath}`);
  const html = await readFile(htmlPath, 'utf8');
  const sources = new Set<string>();
  for (const match of html.matchAll(/src="(\/_next\/static\/chunks\/[^"]+\.js)"/g)) {
    const source = match[1];
    if (source) sources.add(source);
  }
  let bytes = 0;
  for (const source of sources) {
    bytes += await gzipFile(join(OUT_DIR, source), cache);
  }
  return { route: htmlRelativePath, bytes, chunks: sources.size };
}

async function main(): Promise<void> {
  const cache = new Map<string, number>();
  let failed = false;
  for (const [group, routes] of Object.entries(ROUTES)) {
    let max = 0;
    for (const route of routes) {
      const result = await routeBytes(route, cache);
      max = Math.max(max, result.bytes);
      const status = result.bytes <= INTERIM_CEILING_BYTES ? 'PASS' : 'FAIL';
      console.log(
        `portal-js [${group}] ${result.route}: ${(result.bytes / 1024).toFixed(1)} KiB gzip across ${result.chunks} chunks (${status})`,
      );
      if (result.bytes > INTERIM_CEILING_BYTES) failed = true;
    }
    console.log(
      `portal-js [${group}] max ${(max / 1024).toFixed(1)} KiB / interim ceiling ${(INTERIM_CEILING_BYTES / 1024).toFixed(0)} KiB (product target 120/150 KiB is tracked in PERF-1).`,
    );
  }
  if (failed) {
    console.error('Portal JavaScript audit failed.');
    process.exitCode = 1;
    return;
  }
  console.log('Portal JavaScript audit passed under the documented interim ceiling.');
}

await main();
