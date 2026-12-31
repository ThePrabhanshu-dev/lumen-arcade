import { spawnSync } from 'node:child_process';
import { access, readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';

import { gameManifestSchema } from '@lumen/catalog';
import { loadManifests } from '@lumen/catalog/node';

import { GAMES_ROOT, ROOT, gameFolders, option, relativeToRoot } from './lib/project';

const UNIFORM_PATTERN =
  /\buniform\s+(?:(?:highp|mediump|lowp)\s+)?(?:layout\s*\([^)]*\)\s*)?[A-Za-z_]\w*\s+([A-Za-z_]\w*)(?:\s*\[[^\]]*\])?\s*;/g;

interface ShaderJob {
  label: string;
  file: string;
  declared: string[] | null;
}

function commandWorks(command: string): boolean {
  const result = spawnSync(command, ['--version'], { encoding: 'utf8' });
  return result.status === 0;
}

async function findValidator(): Promise<string | null> {
  const candidates = [
    process.env.GLSLANG_VALIDATOR,
    join(ROOT, '.tools', 'glslangValidator'),
    'glslangValidator',
  ].filter((value): value is string => typeof value === 'string' && value.length > 0);
  for (const candidate of candidates) {
    if (commandWorks(candidate)) return candidate;
  }
  return null;
}

async function exists(path: string): Promise<boolean> {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

function extractUniforms(source: string): string[] {
  const names = new Set<string>();
  for (const match of source.matchAll(UNIFORM_PATTERN)) {
    const name = match[1];
    if (name) names.add(name);
  }
  return [...names].sort();
}

function lintSource(source: string, stage: 'vert' | 'frag'): string[] {
  const issues: string[] = [];
  const code = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  if (!/^\s*#version 300 es\b/.test(source)) issues.push('must start with #version 300 es');
  if (!/\bprecision\s+(highp|mediump)\s+float\s*;/.test(code))
    issues.push('needs a float precision qualifier');
  if (/\btexture2D\s*\(/.test(code)) issues.push('uses texture2D instead of texture');
  if (/\b(attribute|varying)\b/.test(code)) issues.push('uses attribute/varying instead of in/out');
  if (stage === 'frag' && !/\bout\s+vec4\s+fragColor\s*;/.test(code))
    issues.push('must declare out vec4 fragColor');
  if (stage === 'frag' && !/\bhighp\b/.test(code))
    issues.push('fragment shaders must use highp by default');
  const uniforms = extractUniforms(code);
  for (const uniform of uniforms) {
    if (!uniform.startsWith('u_')) issues.push(`uniform "${uniform}" does not use the u_ prefix`);
  }
  return issues;
}

async function main(): Promise<void> {
  const slug = option('slug');
  const validator = await findValidator();
  const jobs: ShaderJob[] = [];
  const manifests = await loadManifests(GAMES_ROOT);
  const selected = slug ? manifests.filter((manifest) => manifest.slug === slug) : manifests;
  if (selected.length === 0) {
    console.error(`Shader check: no manifest found for ${slug ?? 'games'}.`);
    process.exitCode = 1;
    return;
  }

  for (const folder of await gameFolders(slug)) {
    const manifest = gameManifestSchema.parse(
      JSON.parse(await readFile(join(folder, 'game.json'), 'utf8')),
    );
    if (!selected.some((item) => item.slug === manifest.slug)) continue;
    for (const shader of manifest.shaders) {
      if (!shader.file.startsWith('src/') || shader.file.includes('..')) {
        jobs.push({
          label: `${manifest.slug}:${shader.name}`,
          file: join(folder, shader.file),
          declared: [...shader.uniforms].sort(),
        });
      } else {
        jobs.push({
          label: `${manifest.slug}:${shader.name}`,
          file: join(folder, shader.file),
          declared: [...shader.uniforms].sort(),
        });
      }
    }
  }

  if (!slug) {
    const libraryDirectory = join(ROOT, 'packages/shader-kit/src/glsl');
    for (const name of await readdir(libraryDirectory)) {
      if (name.endsWith('.vert') || name.endsWith('.frag')) {
        jobs.push({
          label: `shader-kit:${name}`,
          file: join(libraryDirectory, name),
          declared: null,
        });
      }
    }
  }

  let failed = 0;
  let compiled = 0;
  let compileMs = 0;
  for (const job of jobs) {
    if (!(await exists(job.file))) {
      console.error(`FAIL ${job.label}: missing shader file ${relativeToRoot(job.file)}`);
      failed += 1;
      continue;
    }
    const source = await readFile(job.file, 'utf8');
    const stage: 'vert' | 'frag' = job.file.endsWith('.vert') ? 'vert' : 'frag';
    const issues = lintSource(source, stage);
    if (job.declared) {
      const actual = extractUniforms(source);
      const missing = job.declared.filter((name) => !actual.includes(name));
      const undeclared = actual.filter((name) => !job.declared?.includes(name));
      if (missing.length > 0)
        issues.push(`declared uniforms missing from source: ${missing.join(', ')}`);
      if (undeclared.length > 0)
        issues.push(`source uniforms missing from game.json: ${undeclared.join(', ')}`);
    }
    for (const issue of issues) console.error(`FAIL ${job.label}: ${issue}`);

    if (validator) {
      const startedAt = performance.now();
      const result = spawnSync(validator, ['-S', stage, job.file], { encoding: 'utf8' });
      compileMs += performance.now() - startedAt;
      if (result.status !== 0) {
        console.error(`FAIL ${job.label}: glslangValidator rejected the shader`);
        console.error(`${result.stdout ?? ''}${result.stderr ?? ''}`.trim());
        issues.push('glslangValidator failed');
      }
    }
    if (issues.length > 0) {
      failed += 1;
    } else {
      compiled += 1;
      console.log(`shader ok: ${job.label}`);
    }
  }

  if (!validator) {
    console.error(
      'glslangValidator was not found. Install glslang-tools (CI uses apt-get) or set GLSLANG_VALIDATOR to the binary path.',
    );
    process.exitCode = 1;
    return;
  }
  if (failed > 0) {
    console.error(`Shader check failed: ${failed} of ${jobs.length} shader(s).`);
    process.exitCode = 1;
    return;
  }
  console.log(
    `Shader check passed for ${compiled} shader file(s). Host validation time ${compileMs.toFixed(0)} ms (compilation budget is measured in the browser).`,
  );
}

await main();
