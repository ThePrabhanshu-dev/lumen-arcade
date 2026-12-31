import { access, readFile } from 'node:fs/promises';
import { join } from 'node:path';

import { parse } from 'yaml';

import { ALLOWED_LICENSES, gameManifestSchema, simHashSpecification } from '@lumen/catalog';

import { REQUIRED_SPEC_SECTIONS, gameFolders, option, relativeToRoot } from './lib/project';

interface Issue {
  game: string;
  message: string;
}

async function exists(path: string): Promise<boolean> {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

async function main(): Promise<void> {
  const slug = option('slug');
  const issues: Issue[] = [];
  let checked = 0;

  for (const folder of await gameFolders(slug)) {
    const slugName = folder.split('/').at(-1) ?? folder;
    const fail = (message: string) => issues.push({ game: slugName, message });
    const manifestPath = join(folder, 'game.json');
    const specPath = join(folder, 'spec.yaml');
    const assetsPath = join(folder, 'ASSETS-LICENSE.txt');
    const readmePath = join(folder, 'README.md');

    if (!(await exists(manifestPath))) {
      if (slug) fail('Missing game.json.');
      continue;
    }
    checked += 1;

    let manifest;
    try {
      manifest = gameManifestSchema.parse(JSON.parse(await readFile(manifestPath, 'utf8')));
    } catch (error) {
      fail(`game.json failed schema validation: ${(error as Error).message}`);
      continue;
    }
    if (manifest.slug !== slugName)
      fail(`Folder name "${slugName}" does not match slug "${manifest.slug}".`);
    if (!(ALLOWED_LICENSES as readonly string[]).includes(manifest.license.spdx)) {
      fail(`Licence ${manifest.license.spdx} is not on the allow-list.`);
    }

    if (!(await exists(specPath))) {
      fail('Missing spec.yaml.');
    } else {
      const specText = await readFile(specPath, 'utf8');
      const spec: unknown = parse(specText);
      if (spec === null || typeof spec !== 'object' || Array.isArray(spec)) {
        fail('spec.yaml must contain a mapping.');
      } else {
        const record = spec as Record<string, unknown>;
        for (const section of REQUIRED_SPEC_SECTIONS) {
          if (!(section in record) || record[section] === null || record[section] === undefined) {
            fail(`spec.yaml is missing required section "${section}".`);
          }
        }
        if (record.ads !== false)
          fail('spec.yaml must state that gameplay has no ads (ads: false).');
        if (!Array.isArray(record.difficultyCurve) || record.difficultyCurve.length !== 10) {
          fail('spec.yaml difficultyCurve must have ten levels.');
        }
        if (!Array.isArray(record.accessibility) || record.accessibility.length < 3) {
          fail('spec.yaml needs at least three accessibility notes.');
        }
        if (manifest.originalityHash !== simHashSpecification(specText)) {
          fail('originalityHash does not match spec.yaml. Run scripts/sync-originality.ts.');
        }
      }
    }

    if (!(await exists(assetsPath))) fail('Missing ASSETS-LICENSE.txt.');
    else if ((await readFile(assetsPath, 'utf8')).trim().length < 40)
      fail('ASSETS-LICENSE.txt is too short to be useful.');
    if (!(await exists(readmePath))) fail('Missing README.md.');

    for (const shader of manifest.shaders) {
      const path = join(folder, shader.file);
      if (!shader.file.startsWith('src/') || shader.file.includes('..')) {
        fail(`Shader ${shader.name} must live under src/ inside the game folder.`);
      } else if (!(await exists(path))) {
        fail(`Shader ${shader.name} file is missing: ${shader.file}`);
      }
      if (shader.glslVersion !== '300 es') fail(`Shader ${shader.name} must use GLSL ES 3.00.`);
    }

    await access(manifestPath);
    console.log(
      `validate: ${relativeToRoot(folder)} ok (${manifest.shaders.length} declared shaders)`,
    );
  }

  if (checked === 0) issues.push({ game: slug ?? 'all', message: 'No games found to validate.' });

  if (issues.length > 0) {
    for (const issue of issues) console.error(`FAIL [${issue.game}] ${issue.message}`);
    console.error(`Validation failed with ${issues.length} issue(s).`);
    process.exitCode = 1;
    return;
  }
  console.log(`Validation passed for ${checked} game(s).`);
}

await main();
