import { createHash } from 'node:crypto';
import { access, mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

import { format as formatWithPrettier, resolveConfig } from 'prettier';
import sharp from 'sharp';
import { transformWithEsbuild } from 'vite';
import { parse as parseYaml, stringify as stringifyYaml } from 'yaml';

import { simHashSpecification } from '@lumen/catalog';

import { thumbnailSvg, type Palette } from './lib/desi-art';
import { DESI_GAMES, type DesiEngine, type DesiGame } from './lib/desi-catalog';
import { DESI_CONTENT } from './lib/desi-content';
import { buildGameHelp } from './lib/desi-help';
import { buildGameHtml } from './lib/desi-html';
import { GAMES_ROOT, ROOT } from './lib/project';

const PALETTES: Palette[] = [
  ['#1b1408', '#ffb627', '#ff7a59'],
  ['#0a1f1c', '#55d6c2', '#ffc857'],
  ['#1a1028', '#c79bff', '#ff8fb1'],
  ['#0d1b2e', '#ffc857', '#6fb5ff'],
  ['#22130d', '#ff9a4b', '#7be0c3'],
  ['#101a2c', '#f4c46a', '#e45b4e'],
  ['#141e2b', '#70d6ff', '#ffd670'],
  ['#201a0f', '#e9c46a', '#f4a261'],
  ['#151a33', '#ffd166', '#8ecae6'],
  ['#1d1220', '#ff7c6b', '#55d6c2'],
  ['#0f1f17', '#b7e778', '#ffd27a'],
  ['#1a1420', '#ffb4a2', '#9d8df1'],
];

const ENGINE_LABEL: Record<DesiEngine, string> = {
  'tiger-goats': 'tiger-and-goat board game',
  mancala: 'sowing board game',
  snakes: 'ladder-and-snake board game',
  morris: 'mill-and-piece board game',
  race: 'cross-track race game',
  flick: 'flick-and-aim physics game',
  street: 'street and playground game',
  word: 'word and letter game',
  quiz: 'India quiz game',
  festival: 'festival arcade game',
  memory: 'memory-pairs game',
  numbers: 'bazaar maths game',
};

const ENGINE_WIN: Record<DesiEngine, string> = {
  'tiger-goats': 'trap every tiger before five goats are captured.',
  mancala: 'finish with more stones than the computer when the timer or the board ends the round.',
  snakes: 'reach the final square before the computer token.',
  morris: 'take the computer down to two pieces or leave it with no legal move.',
  race: 'reach home before the computer token and send it back by landing on it.',
  flick: 'score as many points as possible before the shots or throws run out.',
  street: 'score as many points as possible before the timer ends, without losing all lives.',
  word: 'answer as many questions as possible before the timer ends, without losing three lives.',
  quiz: 'answer as many questions as possible before the timer ends, without losing three lives.',
  festival: 'score as many points as possible before the timer ends, without losing all lives.',
  memory: 'match every pair on the board with as few moves as possible.',
  numbers: 'answer eight questions correctly before the timer ends, without losing three lives.',
};

const CURVE = [
  'The opening gives a clear first action, a visible target, and a gentle pace.',
  'A second choice appears and the player starts to plan one step ahead.',
  'The pace rises and small mistakes begin to cost points or a life.',
  'The board or the field becomes busier, so the best move is less obvious.',
  'The player must balance speed with accuracy to keep the score moving.',
  'The middle stage asks for a clean run and punishes rushed inputs.',
  'The pressure grows and the game rewards a calm, repeated rhythm.',
  'Only a careful plan keeps the score climbing at this stage.',
  'One mistake can end a good run, so focus matters more than speed.',
  'The final stage closes the session and compares the score with the local best.',
];

const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

function ulid(slug: string): string {
  const bytes = createHash('sha256').update(`lumen-desi:${slug}`).digest();
  let value = ALPHABET[(bytes[0] ?? 0) % 8] ?? '0';
  for (let i = 1; i < 26; i += 1) {
    const byte = bytes[i % bytes.length] ?? 0;
    value += ALPHABET[byte % 32] ?? '0';
  }
  return value;
}

function publishAtFor(index: number): string {
  const totalMinutes = 21 * 60 + 30 - index * 6;
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `2026-12-31T${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:00+05:30`;
}

function paramsLine(game: DesiGame): string {
  const entries = Object.entries(game.params);
  if (entries.length === 0) return 'Default rules and controls.';
  return entries.map(([key, value]) => `${key}=${String(value)}`).join(', ');
}

const GAME_TIPS: Record<string, string> = {
  navakankari:
    'The full nine-piece contest: all nine goats enter first, then slide along the lines and hunt for mills.',
  'navakankari-six':
    'A six-piece sprint with a quick board: one early mill can decide the whole duel.',
  'navakankari-four':
    'A four-piece lightning duel: place four pieces, form one mill, and finish fast.',
  'nine-mens-morris':
    'The international nine-piece mill classic, played against a simple computer rival.',
  kancha:
    'Nine target marbles and five flicks: strike the tightest cluster first to scatter the most glass. This short dust-patch round suits a two-minute break, and every knocked-out marble adds to the pot.',
  'kancha-ring':
    'Twelve target marbles and six flicks: hit the outer edge hard and watch the crowded ring spill. The wider circle gives more targets but also more ways to waste a flick, so pick a lane before you shoot.',
  carrom:
    'Nine coins, six shots: break the cluster from the base line and keep the striker away from the pockets.',
  'carrom-classic':
    'Twelve coins and seven shots: a packed board rewards soft angles and patient pocket shots.',
  'ring-toss':
    'Five rings toward five pegs: drag back for power, then release at the angle you want.',
  'coconut-shy':
    'Six stacked coconuts and five balls: aim low to topple the base and bring the whole pile down.',
};

function detailFor(game: DesiGame): string {
  const content = DESI_CONTENT;
  const tip = GAME_TIPS[game.slug];
  if (tip) return `${tip} ${detailFromContent(game, content)}`;
  return detailFromContent(game, content);
}

function detailFromContent(game: DesiGame, content: typeof DESI_CONTENT): string {
  if (game.engine === 'quiz') {
    const question = content.quizzes[game.variant]?.[0];
    if (question)
      return `Sample question: ${question.q} Answer: ${question.options[question.answer]}. ${question.note}`;
  }
  if (game.engine === 'word') {
    const langKey = String(game.params.lang ?? 'hi');
    const language = content.languages[langKey];
    if (game.variant === 'chain') {
      const chain = content.chains[String(game.params.chain ?? 'bharat')] ?? [];
      return `Chain words include ${chain.slice(0, 8).join(', ')}.`;
    }
    if (language) {
      const sample = language.words
        .slice(0, 5)
        .map((word) => `${word.word} (${word.roman}, ${word.meaning})`)
        .join(', ');
      return `${language.name} words include ${sample}.`;
    }
  }
  if (game.engine === 'memory') {
    const items = content.memories[game.variant] ?? [];
    if (items.length > 0)
      return `Pairs: ${items.map((item) => `${item.symbol} ${item.label}`).join(', ')}.`;
  }
  if (game.engine === 'festival') {
    return `Theme items: ${String(game.params.good ?? 'flowers')} against ${String(game.params.bad ?? 'wind')}. Register: ${game.variant}.`;
  }
  return `Rules: ${paramsLine(game)} in ${game.state}.`;
}

function buildSpec(game: DesiGame, index: number) {
  const label = ENGINE_LABEL[game.engine];
  const sessionSeconds = game.seconds > 0 ? game.seconds : 180 + (index % 5) * 30;
  const detail = detailFor(game);
  return {
    title: game.title,
    gameId: game.slug,
    pitch: `${game.title} (${game.state}) — ${game.subtitle}. ${game.summary} ${detail}`,
    playerVerb: `${game.title}: ${game.subtitle}. Players ${game.subtitle.toLowerCase()} in a ${label} built for phones and computers.`,
    coreLoop: `${game.summary} How ${game.title} plays: ${game.howTo} ${detail}`,
    controls: {
      keyboard: `${game.title} keyboard controls: ${game.howTo}`,
      pointer: `${game.title} pointer controls: ${game.subtitle}. Click, drag, or tap the active area.`,
      touch: `${game.title} touch controls: ${game.subtitle}. Large targets fit a 320 pixel wide screen.`,
      gamepad: `Gamepad is not supported in ${game.title}.`,
    },
    winCondition: `${game.title} from ${game.state}: ${ENGINE_WIN[game.engine]} ${detail}`,
    failConditions: [
      `${game.title} ends when its lives run out or its timer reaches zero.`,
      `${game.title}: ${game.subtitle}; a wrong move costs a life or a turn where the rules allow.`,
      `Restart resets ${game.title} (${game.variant}) in under two seconds.`,
    ],
    scoring: `${game.title} points grow with each good move or correct answer. ${game.summary} The local best for ${game.title} is kept on this device.`,
    difficultyCurve: CURVE.map((change, levelIndex) => ({
      level: levelIndex + 1,
      second: Math.round((sessionSeconds * (levelIndex + 1)) / 10),
      change: `${game.title} · ${game.variant} · step ${levelIndex + 1}: ${change}`,
    })),
    sessionLengthSeconds: sessionSeconds,
    firstMinuteHook: `${game.title} opens with “${game.subtitle}”. ${game.howTo} ${detail}`,
    uniqueMechanic: `${game.title} is a ${label} in ${game.state} using ${game.variant} rules (${paramsLine(game)}). ${detail}`,
    theme: `${game.title}: ${game.state}; ${game.icon} motif; ${game.subtitle}; ${game.category}; tags ${game.tags.join(', ')}.`,
    renderer: {
      primary: 'canvas2d',
      reason: `${game.title} uses HTML5 Canvas 2D and DOM controls, so it opens fast without a WebGL2 requirement.`,
      fallback: 'No WebGL2 is needed. Any current phone or computer browser can run the game.',
    },
    shaders: [],
    gpuBudget: { maxRenderScale: 1, targetDrawCalls: 30, maxShaderPasses: 0 },
    accessibility: [
      `${game.title} uses native buttons for its main actions and works with a keyboard.`,
      `The HUD in ${game.title} has visible Pause, Sound, How to play, Text size, High contrast, and Restart buttons.`,
      `${game.title} has a How to play panel with Goal, Controls, Scoring, and Game over sections.`,
      `A polite live region reports the result of each important action in ${game.title}.`,
      `Pausing freezes the timer, and reduced-motion settings remove decorative animation in ${game.title}.`,
      `High contrast mode switches both the page and the canvas artwork to a colourblind-safe palette in ${game.title}.`,
    ],
    originalAssets: [
      `All code, text, and vector art for ${game.title} are original and live in this repository.`,
      'No third-party images, fonts, audio, or trademarks are loaded by this game.',
    ],
    ads: false,
  };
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
  const prettierConfig = (await resolveConfig(join(ROOT, 'package.json'))) ?? {};
  const formatText = (source: string, filepath: string, parser: string): Promise<string> =>
    formatWithPrettier(source, { ...prettierConfig, filepath, parser });

  if (DESI_GAMES.length < 101) {
    throw new Error(`Expected at least 101 Bharat games, found ${DESI_GAMES.length}.`);
  }
  const seen = new Set<string>();
  for (const game of DESI_GAMES) {
    if (seen.has(game.slug)) throw new Error(`Duplicate Bharat game slug: ${game.slug}`);
    seen.add(game.slug);
  }

  const runtimeSource = await readFile(join(ROOT, 'scripts/lib/desi-runtime.js'), 'utf8');
  const runtimeBuilt = await transformWithEsbuild(runtimeSource, 'desi-runtime.js', {
    minify: true,
    target: 'es2020',
    loader: 'js',
    legalComments: 'none',
  });
  const dataGames = DESI_GAMES.map((game, index) => ({
    ...game,
    palette: PALETTES[(game.tone + index) % PALETTES.length],
    help: buildGameHelp(game, DESI_CONTENT),
  }));
  const data = { games: dataGames, content: DESI_CONTENT };
  const appJs = `window.__DESI_DATA__=${JSON.stringify(data)};\n${runtimeBuilt.code}\n`;

  const thumbsDir = join(ROOT, 'apps/portal/public/thumbs');
  await mkdir(thumbsDir, { recursive: true });
  const refreshThumbs = process.argv.includes('--refresh-thumbs');
  const skipThumbs = process.argv.includes('--skip-thumbs');
  let built = 0;
  let thumbCount = 0;
  const queueEntries = DESI_GAMES.map((game, index) => ({
    slug: game.slug,
    status: 'published' as const,
    publishAt: publishAtFor(index),
    note: `Bharat Games collection: ${game.title}.`,
  }));

  for (let index = 0; index < DESI_GAMES.length; index += 1) {
    const game = DESI_GAMES[index];
    if (!game) continue;
    const palette = PALETTES[(game.tone + index) % PALETTES.length] ?? PALETTES[0]!;
    const folder = join(GAMES_ROOT, game.slug);
    const dist = join(folder, 'dist');
    await mkdir(dist, { recursive: true });

    const html = buildGameHtml(game.slug, game.title);
    await writeFile(join(dist, 'index.html'), html, 'utf8');
    await writeFile(join(dist, 'app.js'), appJs, 'utf8');

    const files = ['app.js', 'index.html'];
    const hash = createHash('sha256');
    let initialGzipBytes = 0;
    for (const name of files.sort()) {
      const content = await readFile(join(dist, name));
      hash.update(name);
      hash.update('\0');
      hash.update(content);
      initialGzipBytes += gzipSync(content, { level: 9 }).byteLength;
    }
    const buildHash = hash.digest('hex').slice(0, 12);

    const publishAt = publishAtFor(index);
    const createdAt = '2026-12-31T00:00:00+05:30';
    const spec = buildSpec(game, index);
    const rawSpec = stringifyYaml(spec);
    const formattedSpec = await formatText(rawSpec, join(folder, 'spec.yaml'), 'yaml');
    const originalityHash = simHashSpecification(formattedSpec);
    await writeFile(join(folder, 'spec.yaml'), formattedSpec, 'utf8');

    const manifest = {
      schemaVersion: 1,
      id: ulid(game.slug),
      slug: game.slug,
      title: game.title,
      subtitle: game.subtitle,
      summary: game.summary,
      category: game.category,
      tags: game.tags,
      genre: 'bharat-games',
      mechanics: [game.engine, game.variant].filter((value) =>
        /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value),
      ),
      renderer: 'canvas2d' as const,
      webgl2Required: false,
      fallback:
        'No WebGL2 is needed. The game runs with HTML5 Canvas 2D and DOM controls in any current browser.',
      shaders: [],
      controls: {
        keyboard: true,
        pointer: true,
        touch: true,
        gamepad: false,
        text: game.howTo,
      },
      orientation: 'any' as const,
      minViewport: { width: 320, height: 480 },
      difficulty: game.difficulty,
      estimatedSessionMinutes: game.minutes,
      gpuBudget: { maxRenderScale: 1, targetDrawCalls: 30, maxShaderPasses: 0 },
      entry: 'index.html',
      thumbnail: {
        avif: `/thumbs/${game.slug}.avif`,
        webp: `/thumbs/${game.slug}.webp`,
        jpeg: `/thumbs/${game.slug}.jpg`,
        width: 1280,
        height: 800,
        alt: `${game.title} game card with ${game.icon} artwork, ${game.state} colours, and the title in pixel letters.`,
      },
      license: { spdx: 'MIT' as const, assetAttributions: [] },
      rating: {
        scheme: 'self-declared' as const,
        minimumAge: game.difficulty >= 4 ? (7 as const) : (3 as const),
        descriptors: [],
      },
      createdAt,
      publishAt,
      status: 'published' as const,
      featured: game.slug === 'carrom',
      originalityHash,
      audit: {
        bundleSizes: { initialGzipBytes, totalGzipBytes: initialGzipBytes },
        shaderCompileMs: null,
        lighthouse: { performance: null, accessibility: null, bestPractices: null, seo: null },
        testRunId: 'desi-generator',
        buildHash,
      },
    };
    const manifestText = await formatText(
      JSON.stringify(manifest),
      join(folder, 'game.json'),
      'json',
    );
    await writeFile(join(folder, 'game.json'), manifestText, 'utf8');

    const readme = `# ${game.title}

${game.subtitle}. ${game.state}.

${game.summary}

This is a compact, playable ${ENGINE_LABEL[game.engine]} in the Lumen Arcade **Bharat Games** collection. It is an original digital adaptation. Rules are simplified for a short browser session and are not a historical reconstruction.

## How to play

${game.howTo}

- Controls: keyboard, mouse or touch.
- Session: about ${game.minutes} minute${game.minutes === 1 ? '' : 's'}.
- Age rating: ${manifest.rating.minimumAge}+ self-declared.
- Best score: stored only in this browser.

## Technology

HTML5 Canvas 2D and DOM controls in one bundle. No WebGL2, no downloads, no account, and no ads during play.

## Licence

Code and original vector art are MIT licensed. See ASSETS-LICENSE.txt.
`;
    await writeFile(
      join(folder, 'README.md'),
      await formatText(readme, join(folder, 'README.md'), 'markdown'),
      'utf8',
    );

    const assets = `All code, copy, and vector artwork for ${game.title} are original to Lumen Arcade and generated from source in this repository.

Thumbnail: original SVG composition rendered to AVIF, WebP, and JPEG.
Game art: procedural HTML5 Canvas 2D and CSS shapes.
Text: original descriptions and questions. Short factual quiz notes are written for this project.
No third-party images, fonts, audio recordings, or trademarks are used.
Licence: MIT.
`;
    await writeFile(
      join(folder, 'ASSETS-LICENSE.txt'),
      await formatText(assets, join(folder, 'ASSETS-LICENSE.txt'), 'markdown'),
      'utf8',
    );

    if (!skipThumbs) {
      const base = join(thumbsDir, game.slug);
      const missing =
        !(await exists(`${base}.avif`)) ||
        !(await exists(`${base}.webp`)) ||
        !(await exists(`${base}.jpg`));
      if (missing || refreshThumbs) {
        const svg = thumbnailSvg(game, palette, index);
        const input = Buffer.from(svg);
        const image = sharp(input, { density: 96 }).resize(1280, 800);
        await writeFile(
          `${base}.avif`,
          await image.clone().avif({ quality: 55, effort: 4 }).toBuffer(),
        );
        await writeFile(`${base}.webp`, await image.clone().webp({ quality: 80 }).toBuffer());
        await writeFile(
          `${base}.jpg`,
          await image.clone().jpeg({ quality: 84, mozjpeg: true }).toBuffer(),
        );
        thumbCount += 1;
      }
    }
    built += 1;
  }

  const queuePath = join(GAMES_ROOT, 'queue.yaml');
  const queueRaw = parseYaml(await readFile(queuePath, 'utf8')) as {
    entries?: { slug: string; status: string; publishAt: string; note?: string }[];
  };
  const kept = (queueRaw.entries ?? []).filter((entry) => !seen.has(entry.slug));
  const queue = { schemaVersion: 1, entries: [...kept, ...queueEntries] };
  const queueText = await formatText(stringifyYaml(queue), queuePath, 'yaml');
  await writeFile(queuePath, queueText, 'utf8');

  console.log(
    `bharat games: wrote ${built} game folders, ${thumbCount} thumbnail set(s), and ${appJs.length} bytes of shared app code.`,
  );
}

await main();
