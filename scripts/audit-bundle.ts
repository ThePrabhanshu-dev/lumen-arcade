import { createHash } from 'node:crypto';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { extname, join, relative } from 'node:path';
import { gzipSync } from 'node:zlib';

import { gameManifestSchema } from '@lumen/catalog';
import { format as formatWithPrettier, resolveConfig } from 'prettier';

import { ARTIFACTS_ROOT, gameFolders, option } from './lib/project';

const INITIAL_BUDGET_BYTES = 1.5 * 1024 * 1024;
const TOTAL_BUDGET_BYTES = 8 * 1024 * 1024;
const INITIAL_EXTENSIONS = new Set(['.js', '.mjs', '.css', '.html']);

interface BundleReport {
  slug: string;
  buildHash: string;
  fileCount: number;
  initialGzipBytes: number;
  totalGzipBytes: number;
  initialBudgetBytes: number;
  totalBudgetBytes: number;
  passed: boolean;
  largest: { file: string; gzipBytes: number }[];
}

async function walk(directory: string, base = directory): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...(await walk(path, base)));
    else files.push(path);
  }
  return files.sort();
}

async function main(): Promise<void> {
  const slug = option('slug');
  const folders = await gameFolders(slug).catch(() => []);
  const reports: BundleReport[] = [];
  let failed = 0;

  for (const folder of folders) {
    const dist = join(folder, 'dist');
    let files: string[];
    try {
      files = await walk(dist);
    } catch {
      continue;
    }
    if (files.length === 0) continue;
    const hash = createHash('sha256');
    const rows: { file: string; gzipBytes: number; initial: boolean }[] = [];
    for (const file of files) {
      const content = await readFile(file);
      const rel = relative(dist, file).replaceAll('\\', '/');
      hash.update(rel);
      hash.update('\0');
      hash.update(content);
      const extension = extname(file);
      rows.push({
        file: rel,
        gzipBytes: gzipSync(content, { level: 9 }).byteLength,
        initial: INITIAL_EXTENSIONS.has(extension),
      });
    }
    const buildHash = hash.digest('hex').slice(0, 12);
    const initialGzipBytes = rows
      .filter((row) => row.initial)
      .reduce((sum, row) => sum + row.gzipBytes, 0);
    const totalGzipBytes = rows.reduce((sum, row) => sum + row.gzipBytes, 0);
    const passed = initialGzipBytes <= INITIAL_BUDGET_BYTES && totalGzipBytes <= TOTAL_BUDGET_BYTES;
    const report: BundleReport = {
      slug: slug ?? folder.split('/').at(-1) ?? 'game',
      buildHash,
      fileCount: rows.length,
      initialGzipBytes,
      totalGzipBytes,
      initialBudgetBytes: INITIAL_BUDGET_BYTES,
      totalBudgetBytes: TOTAL_BUDGET_BYTES,
      passed,
      largest: rows
        .sort((a, b) => b.gzipBytes - a.gzipBytes)
        .slice(0, 5)
        .map((row) => ({ file: row.file, gzipBytes: row.gzipBytes })),
    };
    reports.push(report);
    const manifestPath = join(folder, 'game.json');
    const manifest = gameManifestSchema.parse(JSON.parse(await readFile(manifestPath, 'utf8')));

    if (process.argv.includes('--update')) {
      manifest.audit.bundleSizes = { initialGzipBytes, totalGzipBytes };
      manifest.audit.buildHash = buildHash;
      manifest.audit.testRunId = process.env.GITHUB_RUN_ID ?? 'local';
      const prettierConfig = (await resolveConfig(manifestPath)) ?? {};
      const formatted = await formatWithPrettier(JSON.stringify(manifest), {
        ...prettierConfig,
        filepath: manifestPath,
      });
      await writeFile(manifestPath, formatted, 'utf8');
    } else if (manifest.audit.buildHash !== buildHash) {
      console.error(
        `bundle: ${report.slug} manifest audit.buildHash=${manifest.audit.buildHash} does not match built bundle ${buildHash}; run audit:bundles -- --update and rebuild the portal.`,
      );
      failed += 1;
    }

    await mkdir(join(ARTIFACTS_ROOT, 'audit'), { recursive: true });
    await writeFile(
      join(ARTIFACTS_ROOT, 'audit', `${report.slug}.json`),
      `${JSON.stringify(report, null, 2)}\n`,
    );
    console.log(
      `bundle: ${report.slug} initial=${(initialGzipBytes / 1024).toFixed(1)} KiB total=${(totalGzipBytes / 1024).toFixed(1)} KiB build=${buildHash} ${passed ? 'PASS' : 'FAIL'}`,
    );
    if (!passed) failed += 1;
  }

  if (reports.length === 0) {
    console.error('Bundle audit: no built game dist/ found. Build a game first.');
    process.exitCode = 1;
    return;
  }
  if (failed > 0) {
    console.error(`Bundle audit failed for ${failed} game(s).`);
    process.exitCode = 1;
  }
}

await main();
