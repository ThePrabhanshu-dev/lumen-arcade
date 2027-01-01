import { expect, type Locator, type Page } from '@playwright/test';

import type { DesiEngine, DesiGame } from '../scripts/lib/desi-catalog';
import { DESI_CONTENT } from '../scripts/lib/desi-content';

const RANDOM_SEED = 20270101;

function playBase() {
  return (
    process.env.LUMEN_E2E_PLAY_BASE ??
    `http://127.0.0.1:${process.env.LUMEN_E2E_PLAY_PORT ?? '4173'}`
  );
}

export const gameUrl = (slug: string) =>
  `${playBase()}/${slug}/0.1.0/${process.env.LUMEN_E2E_BUILD_HASH ?? '000000000000'}/index.html`;

export function installRandomSeed() {
  let state = 20270101;
  Math.random = () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seededSequence(seed: number) {
  let state = seed >>> 0;
  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const touchPages = new WeakSet<Page>();

type CdpSession = {
  send(method: string, params?: Record<string, unknown>): Promise<unknown>;
};

const touchSessions = new WeakMap<Page, CdpSession>();

async function touchSession(page: Page): Promise<CdpSession> {
  let session = touchSessions.get(page);
  if (!session) {
    session = (await page.context().newCDPSession(page)) as CdpSession;
    touchSessions.set(page, session);
  }
  return session;
}

function delay(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

async function tap(page: Page, locator: Locator) {
  if (touchPages.has(page)) await locator.tap();
  else await locator.click();
}

type TouchPoint = { x: number; y: number };

function touchPoint(point: TouchPoint) {
  return { x: point.x, y: point.y, id: 1, radiusX: 2, radiusY: 2, force: 1 };
}

async function touchStart(page: Page, point: TouchPoint) {
  const session = await touchSession(page);
  await session.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [touchPoint(point)],
  });
  await delay(20);
}

async function touchMove(page: Page, point: TouchPoint) {
  const session = await touchSession(page);
  await session.send('Input.dispatchTouchEvent', {
    type: 'touchMove',
    touchPoints: [touchPoint(point)],
  });
  await delay(10);
}

async function touchEnd(page: Page) {
  const session = await touchSession(page);
  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await delay(20);
}

async function touchDrag(page: Page, start: TouchPoint, end: TouchPoint) {
  await touchStart(page, start);
  for (let step = 1; step <= 6; step += 1) {
    await touchMove(page, {
      x: start.x + ((end.x - start.x) * step) / 6,
      y: start.y + ((end.y - start.y) * step) / 6,
    });
  }
  await touchEnd(page);
}

async function touchHoldCanvas(
  page: Page,
  width: number,
  height: number,
  x: number,
  y: number,
  ms: number,
) {
  const point = await canvasPoint(page, width, height, x, y);
  await touchStart(page, point);
  await advance(page, ms);
  await touchEnd(page);
}

async function tapCanvasPoint(page: Page, width: number, height: number, x: number, y: number) {
  const point = await canvasPoint(page, width, height, x, y);
  if (touchPages.has(page)) await page.touchscreen.tap(point.x, point.y);
  else await page.mouse.click(point.x, point.y);
}

async function start(page: Page, slug: string, touch: boolean) {
  if (touch) touchPages.add(page);
  await page.goto(gameUrl(slug));
  const startButton = page.getByRole('button', { name: 'Start game' });
  await expect(startButton).toBeVisible();
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 5000);
  await tap(page, startButton);
  await expect(page.locator('#overlay')).toHaveClass(/hidden/);
}

export async function startGame(page: Page, slug: string) {
  await start(page, slug, false);
}

export async function startTouchGame(page: Page, slug: string) {
  await start(page, slug, true);
}

export async function isFinished(page: Page) {
  return page.evaluate(() => {
    const overlay = document.querySelector('#overlay');
    if (!overlay || overlay.classList.contains('hidden')) return false;
    const kicker = overlay.querySelector('.kicker')?.textContent?.trim();
    return kicker === 'Game over' || kicker === 'Round complete';
  });
}

export async function expectFinish(page: Page) {
  await expect(page.locator('#overlay:not(.hidden) .kicker')).toHaveText(
    /^(Game over|Round complete)$/,
  );
  await expect(page.locator('#overlay:not(.hidden) .overlay-card h2')).not.toBeEmpty();
}

export async function readScore(page: Page) {
  const raw = (await page.locator('#score').textContent()) ?? '0';
  return Number(raw.replace(/[^0-9]/g, '') || '0');
}

async function advance(page: Page, ms: number) {
  await page.clock.runFor(ms);
}

async function canvasPoint(page: Page, width: number, height: number, x: number, y: number) {
  const canvas = page.locator('#gameCanvas');
  await canvas.evaluate((node) => node.scrollIntoView({ block: 'start' }));
  const box = await canvas.boundingBox();
  if (!box) throw new Error('Game canvas is not visible.');
  return { x: box.x + (x / width) * box.width, y: box.y + (y / height) * box.height };
}

async function dragCanvas(
  page: Page,
  width: number,
  height: number,
  from: { x: number; y: number },
  to: { x: number; y: number },
) {
  const start = await canvasPoint(page, width, height, from.x, from.y);
  const end = await canvasPoint(page, width, height, to.x, to.y);
  if (touchPages.has(page)) {
    await touchDrag(page, start, end);
    return;
  }
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(end.x, end.y, { steps: 4 });
  await page.mouse.up();
}

async function moveCanvasPointer(page: Page, width: number, height: number, x: number, y: number) {
  const point = await canvasPoint(page, width, height, x, y);
  if (touchPages.has(page)) {
    await page.touchscreen.tap(point.x, point.y);
    return;
  }
  await page.mouse.move(point.x + 2, point.y + 2);
  await page.mouse.move(point.x, point.y, { steps: 3 });
}

type Play = (page: Page, game: DesiGame) => Promise<void>;

// ---------- tiger-goats ----------

type TigerPoint = 'tiger' | 'goat' | 'empty';

async function readTigerBoard(page: Page): Promise<TigerPoint[]> {
  const labels = await page
    .locator('[data-point]')
    .evaluateAll((nodes) => nodes.map((node) => node.getAttribute('aria-label') ?? ''));
  return labels.map((label) => {
    if (label.endsWith(': tiger')) return 'tiger';
    if (label.endsWith(': goat')) return 'goat';
    return 'empty';
  });
}

function findTigerCaptureSpot(board: TigerPoint[]) {
  for (let tiger = 0; tiger < 25; tiger += 1) {
    if (board[tiger] !== 'tiger') continue;
    const tr = Math.floor(tiger / 5);
    const tc = tiger % 5;
    for (const dr of [-1, 0, 1]) {
      for (const dc of [-1, 0, 1]) {
        if (dr === 0 && dc === 0) continue;
        const mr = tr + dr;
        const mc = tc + dc;
        const lr = tr + dr * 2;
        const lc = tc + dc * 2;
        if (mr < 0 || mr > 4 || mc < 0 || mc > 4) continue;
        if (lr < 0 || lr > 4 || lc < 0 || lc > 4) continue;
        const mid = mr * 5 + mc;
        const land = lr * 5 + lc;
        if (board[mid] === 'empty' && board[land] === 'empty') return mid;
      }
    }
  }
  return null;
}

async function playTigerGoats(page: Page) {
  for (let round = 0; round < 12; round += 1) {
    if (await isFinished(page)) break;
    const board = await readTigerBoard(page);
    const spot = findTigerCaptureSpot(board) ?? board.findIndex((value) => value === 'empty');
    if (spot < 0) throw new Error('No empty point is available for a goat.');
    await tap(page, page.locator(`[data-point="${spot}"]`));
    await advance(page, 600);
  }
  await expectFinish(page);
  expect(await readScore(page)).toBeGreaterThan(0);
}

// ---------- mancala ----------

async function playMancala(page: Page) {
  let moves = 0;
  for (let turn = 0; turn < 300; turn += 1) {
    if (await isFinished(page)) break;
    const pit = page.locator('[data-pit]:not([disabled])').first();
    if ((await pit.count()) === 0) {
      await advance(page, 500);
      continue;
    }
    await tap(page, pit);
    moves += 1;
    if (moves === 1) expect(await readScore(page)).toBeGreaterThan(0);
    await advance(page, 650);
  }
  expect(moves).toBeGreaterThan(0);
  await expectFinish(page);
  expect(await readScore(page)).toBeGreaterThan(0);
}

// ---------- snakes and race ----------

async function playRollRace(page: Page) {
  let checkedMainAction = false;
  for (let turn = 0; turn < 500; turn += 1) {
    if (await isFinished(page)) break;
    if (turn === 0) {
      await expect(page.locator('#rollBtn')).toBeEnabled();
      await tap(page, page.locator('#rollBtn'));
    } else if (touchPages.has(page)) {
      if (await page.locator('#rollBtn').isEnabled()) await tap(page, page.locator('#rollBtn'));
    } else {
      await page.keyboard.press('Space');
    }
    if (!checkedMainAction) {
      await advance(page, 120);
      checkedMainAction = true;
      expect(await readScore(page)).toBeGreaterThan(0);
      await advance(page, 620);
    } else {
      await advance(page, 740);
    }
  }
  expect(checkedMainAction).toBe(true);
  await expectFinish(page);
  expect(await readScore(page)).toBeGreaterThan(0);
}

// ---------- morris ----------

const MORRIS_ADJ: number[][] = Array.from({ length: 24 }, () => []);
const MORRIS_LINES: number[][] = [];
for (let ring = 0; ring < 3; ring += 1) {
  const start = ring * 8;
  for (let i = 0; i < 8; i += 1) {
    const a = start + i;
    const b = start + ((i + 1) % 8);
    MORRIS_ADJ[a]?.push(b);
    MORRIS_ADJ[b]?.push(a);
  }
  const s = ring * 8;
  MORRIS_LINES.push(
    [s, s + 1, s + 2],
    [s + 2, s + 3, s + 4],
    [s + 4, s + 5, s + 6],
    [s + 6, s + 7, s],
  );
}
for (const [a, b] of [
  [1, 9],
  [9, 17],
  [3, 11],
  [11, 19],
  [5, 13],
  [13, 21],
  [7, 15],
  [15, 23],
] as const) {
  MORRIS_ADJ[a]?.push(b);
  MORRIS_ADJ[b]?.push(a);
}
MORRIS_LINES.push([1, 9, 17], [3, 11, 19], [5, 13, 21], [7, 15, 23]);

function morrisInMill(board: number[], index: number, who: number) {
  return MORRIS_LINES.some(
    (line) => line.includes(index) && line.every((point) => board[point] === who),
  );
}

function morrisFormsMill(board: number[], index: number, who: number) {
  board[index] = who;
  const result = morrisInMill(board, index, who);
  board[index] = 0;
  return result;
}

function morrisCanRemove(board: number[], index: number, who: number) {
  if (board[index] !== who) return false;
  if (!morrisInMill(board, index, who)) return true;
  for (let i = 0; i < 24; i += 1) {
    if (board[i] === who && !morrisInMill(board, i, who)) return false;
  }
  return true;
}

async function readMorrisBoard(page: Page): Promise<number[]> {
  const labels = await page
    .locator('[data-mpoint]')
    .evaluateAll((nodes) => nodes.map((node) => node.getAttribute('aria-label') ?? ''));
  return labels.map((label) => {
    if (label.endsWith('your piece')) return 1;
    if (label.endsWith('computer piece')) return 2;
    return 0;
  });
}

async function playMorris(page: Page) {
  let placed = false;
  for (let step = 0; step < 500; step += 1) {
    if (await isFinished(page)) break;
    const hint = (await page.locator('.side-panel .hint').textContent()) ?? '';
    if (hint.includes('Computer is thinking')) {
      await advance(page, 600);
      continue;
    }
    const board = await readMorrisBoard(page);
    if (hint.includes('Mill!')) {
      const target = board.findIndex((value, index) => morrisCanRemove(board, index, 2));
      if (target < 0) throw new Error('No computer piece can be removed.');
      await tap(page, page.locator(`[data-mpoint="${target}"]`));
      await advance(page, 600);
      continue;
    }
    if (hint.includes('left to place')) {
      const empties = board
        .map((value, index) => (value === 0 ? index : -1))
        .filter((index) => index >= 0);
      if (empties.length === 0) throw new Error('No empty point to place a piece.');
      const choice = empties.find((index) => !morrisFormsMill(board, index, 1)) ?? empties[0]!;
      await tap(page, page.locator(`[data-mpoint="${choice}"]`));
      if (!placed) {
        placed = true;
        expect(await readScore(page)).toBeGreaterThan(0);
      }
      await advance(page, 600);
      continue;
    }
    if (hint.includes('Tap one of your pieces')) {
      const moves: Array<[number, number]> = [];
      const flying = board.filter((value) => value === 1).length === 3;
      for (let from = 0; from < 24; from += 1) {
        if (board[from] !== 1) continue;
        if (flying) {
          for (let to = 0; to < 24; to += 1) if (board[to] === 0) moves.push([from, to]);
        } else {
          for (const to of MORRIS_ADJ[from] ?? []) if (board[to] === 0) moves.push([from, to]);
        }
      }
      if (moves.length === 0) {
        await advance(page, 600);
        continue;
      }
      const [from, to] = moves[0]!;
      await tap(page, page.locator(`[data-mpoint="${from}"]`));
      await tap(page, page.locator(`[data-mpoint="${to}"]`));
      await advance(page, 600);
      continue;
    }
    await advance(page, 600);
  }
  expect(placed).toBe(true);
  await expectFinish(page);
  expect(await readScore(page)).toBeGreaterThan(0);
}

// ---------- flick ----------

async function playFlick(page: Page, game: DesiGame) {
  const mode = String(game.params.mode ?? 'carrom');
  const shots = Number(game.params.shots ?? 5);
  if (mode === 'carrom') {
    const targets = [
      { x: 320, y: 300 },
      { x: 240, y: 330 },
      { x: 400, y: 330 },
      { x: 260, y: 390 },
      { x: 380, y: 390 },
      { x: 320, y: 220 },
      { x: 300, y: 450 },
    ];
    for (let shot = 0; shot < shots; shot += 1) {
      if (await isFinished(page)) break;
      await dragCanvas(page, 640, 640, { x: 320, y: 548 }, targets[shot % targets.length]!);
      if (shot === 0) {
        await expect(page.locator('#flickHint')).toContainText(`Shots left: ${shots - 1}.`);
      }
      await advance(page, 6000);
    }
    await expectFinish(page);
    return;
  }
  if (mode === 'marbles') {
    const targets = [
      { x: 320, y: 300 },
      { x: 380, y: 260 },
      { x: 260, y: 260 },
      { x: 420, y: 320 },
      { x: 220, y: 320 },
      { x: 320, y: 220 },
      { x: 380, y: 360 },
    ];
    for (let shot = 0; shot < shots; shot += 1) {
      if (await isFinished(page)) break;
      await dragCanvas(page, 640, 640, { x: 320, y: 560 }, targets[shot % targets.length]!);
      if (shot === 0) {
        await expect(page.locator('#flickHint')).toContainText(`Shots left: ${shots - 1}.`);
      }
      await advance(page, 5500);
    }
    await expectFinish(page);
    return;
  }
  const style = String(game.params.style ?? 'ring');
  if (style === 'ring') {
    const pegs = [
      { x: 300, y: 250 },
      { x: 190, y: 290 },
      { x: 410, y: 250 },
      { x: 255, y: 360 },
      { x: 385, y: 360 },
    ];
    if (touchPages.has(page)) {
      await dragCanvas(page, 640, 640, { x: 320, y: 560 }, pegs[0]!);
    } else {
      await page.keyboard.press('ArrowLeft');
      await page.keyboard.press('Space');
    }
    expect(await readScore(page)).toBeGreaterThan(0);
    await expect(page.locator('#flickHint')).toContainText(
      `Throws left: ${Number(game.params.shots ?? 5) - 1}.`,
    );
    for (let shot = 1; shot < Number(game.params.targets ?? 5); shot += 1) {
      await dragCanvas(page, 640, 640, { x: 320, y: 560 }, pegs[shot % pegs.length]!);
    }
    await expectFinish(page);
    return;
  }
  const targets = [
    { x: 320, y: 410 },
    { x: 272, y: 364 },
    { x: 368, y: 364 },
    { x: 224, y: 318 },
    { x: 320, y: 318 },
    { x: 416, y: 318 },
  ];
  let scored = false;
  for (let shot = 0; shot < shots; shot += 1) {
    if (await isFinished(page)) break;
    await dragCanvas(page, 640, 640, { x: 320, y: 560 }, targets[shot % targets.length]!);
    await advance(page, 1600);
    if (!scored && (await readScore(page)) > 0) scored = true;
  }
  expect(scored).toBe(true);
  await expectFinish(page);
}

// ---------- street ----------

async function playRaid(page: Page) {
  await advance(page, 50);
  if (touchPages.has(page)) {
    await touchHoldCanvas(page, 640, 560, 320, 500, 1000);
  } else {
    await page.keyboard.down('Space');
    await advance(page, 1000);
    await page.keyboard.up('Space');
  }
  await advance(page, 2200);
  expect(await readScore(page)).toBeGreaterThan(0);
  await advance(page, 44000);
  await expectFinish(page);
}

async function playChase(page: Page) {
  await advance(page, 50);
  if (touchPages.has(page)) {
    await tapCanvasPoint(page, 640, 520, 480, 260);
  } else {
    await page.keyboard.press('ArrowRight');
  }
  await advance(page, 60);
  await expect(page.locator('#hint')).toContainText('Switched lane');
  await advance(page, 41000);
  await expectFinish(page);
}

async function playLagori(page: Page) {
  await advance(page, 350);
  await tap(page, page.locator('#lagoriBtn'));
  await expect(page.locator('.stone-btn')).toHaveCount(7);
  for (let i = 0; i < 7; i += 1) {
    await tap(page, page.locator(`[data-stone="${i}"]`));
  }
  expect(await readScore(page)).toBeGreaterThan(0);
  for (let miss = 0; miss < 3; miss += 1) {
    if (await isFinished(page)) break;
    await tap(page, page.locator('#lagoriBtn'));
  }
  await expectFinish(page);
}

async function playGilli(page: Page) {
  for (let hit = 0; hit < 5; hit += 1) {
    if (await isFinished(page)) break;
    await tap(page, page.locator('#gilliBtn'));
  }
  await expectFinish(page);
  expect(await readScore(page)).toBeGreaterThan(0);
}

async function playHop(page: Page) {
  await tap(page, page.locator('.hop-sq.is-target'));
  expect(await readScore(page)).toBeGreaterThan(0);
  for (let wrong = 0; wrong < 3; wrong += 1) {
    if (await isFinished(page)) break;
    await tap(page, page.locator('.hop-sq:not(.is-target)').first());
  }
  await expectFinish(page);
}

async function playSpin(page: Page) {
  await tap(page, page.locator('#whipBtn'));
  expect(await readScore(page)).toBeGreaterThan(0);
  await advance(page, 12000);
  await expectFinish(page);
}

async function playTug(page: Page) {
  for (let pull = 0; pull < 8; pull += 1) {
    if (await isFinished(page)) break;
    const side = pull % 2 === 0 ? '#pullLeft' : '#pullRight';
    await tap(page, page.locator(side));
  }
  expect(await readScore(page)).toBeGreaterThan(0);
  await advance(page, 41000);
  await expectFinish(page);
}

async function playKite(page: Page) {
  if (touchPages.has(page)) {
    await touchHoldCanvas(page, 640, 560, 320, 280, 300);
  } else {
    await page.keyboard.down('ArrowRight');
    await advance(page, 300);
    await page.keyboard.up('ArrowRight');
  }
  await advance(page, 300);
  expect(await readScore(page)).toBeGreaterThan(0);
  await advance(page, 45000);
  await expectFinish(page);
}

async function playChairs(page: Page) {
  for (let step = 0; step < 80; step += 1) {
    const ring = (await page.locator('.music-ring').textContent()) ?? '';
    if (ring.includes('FREEZE')) break;
    await advance(page, 50);
  }
  await expect(page.locator('.music-ring')).toContainText('FREEZE');
  await tap(page, page.locator('#freezeBtn'));
  expect(await readScore(page)).toBeGreaterThan(0);
  for (let early = 0; early < 3; early += 1) {
    if (await isFinished(page)) break;
    await tap(page, page.locator('#freezeBtn'));
  }
  await expectFinish(page);
}

async function playSprint(page: Page) {
  for (let step = 0; step < 30; step += 1) {
    if (await isFinished(page)) break;
    await tap(page, page.locator(step % 2 === 0 ? '#sprintLeft' : '#sprintRight'));
  }
  expect(await readScore(page)).toBeGreaterThan(0);
  await advance(page, 24000);
  await expectFinish(page);
}

async function playStreet(page: Page, game: DesiGame) {
  const variant = game.variant;
  if (variant === 'raid') return playRaid(page);
  if (variant === 'chase') return playChase(page);
  if (variant === 'lagori') return playLagori(page);
  if (variant === 'gilli') return playGilli(page);
  if (variant === 'hop') return playHop(page);
  if (variant === 'spin') return playSpin(page);
  if (variant === 'tug') return playTug(page);
  if (variant === 'kite') return playKite(page);
  if (variant === 'chairs') return playChairs(page);
  return playSprint(page);
}

// ---------- word ----------

function lastAsciiLetter(value: string) {
  const letters = value.toLowerCase().replace(/[^a-z]/g, '');
  return letters ? letters[letters.length - 1]! : 'a';
}

async function wordCorrectAnswer(page: Page, game: DesiGame) {
  const prompt = ((await page.locator('.word-prompt').textContent()) ?? '').trim();
  const options = (await page.locator('.choice-btn').allTextContents()).map((text) => text.trim());
  if (game.variant === 'language') {
    return options.find((option) => option.startsWith(prompt)) ?? prompt;
  }
  if (game.variant === 'chain') {
    const letter = lastAsciiLetter(prompt);
    return options.find((option) => option.toLowerCase().startsWith(letter)) ?? prompt;
  }
  const language = DESI_CONTENT.languages[String(game.params.lang ?? 'hi')];
  if (!language) throw new Error(`Missing language content for ${game.slug}.`);
  const target =
    game.variant === 'meaning'
      ? language.words.find((word) => word.word === prompt)
      : language.words.find((word) => word.roman === prompt);
  if (!target) throw new Error(`Could not find ${prompt} in language ${game.slug}.`);
  return game.variant === 'meaning' ? target.meaning : target.word;
}

async function playWord(page: Page, game: DesiGame) {
  const answer = await wordCorrectAnswer(page, game);
  const texts = (await page.locator('.choice-btn').allTextContents()).map((text) => text.trim());
  const index = texts.indexOf(answer);
  if (index < 0) throw new Error(`Correct option ${answer} is not shown for ${game.slug}.`);
  await tap(page, page.locator(`[data-choice="${index}"]`));
  expect(await readScore(page)).toBeGreaterThan(0);
  for (let wrong = 0; wrong < 3; wrong += 1) {
    if (await isFinished(page)) break;
    const currentAnswer = await wordCorrectAnswer(page, game);
    const choices = (await page.locator('.choice-btn').allTextContents()).map((text) =>
      text.trim(),
    );
    const wrongIndex = choices.findIndex((choice) => choice !== currentAnswer);
    if (wrongIndex < 0) throw new Error(`No wrong option found for ${game.slug}.`);
    await tap(page, page.locator(`[data-choice="${wrongIndex}"]`));
  }
  await expectFinish(page);
}

// ---------- quiz ----------

async function playQuiz(page: Page, game: DesiGame) {
  const questions = DESI_CONTENT.quizzes[game.variant] ?? [];
  const answerFor = async (slug: string) => {
    const text = ((await page.locator('.quiz-q').textContent()) ?? '').trim();
    const question = questions.find((entry) => entry.q === text);
    if (!question) throw new Error(`Question not found in content for ${slug}: ${text}`);
    return question.answer;
  };
  await tap(page, page.locator(`[data-quiz="${await answerFor(game.slug)}"]`));
  expect(await readScore(page)).toBeGreaterThan(0);
  await tap(page, page.locator('#nextQuestion'));
  for (let wrong = 0; wrong < 3; wrong += 1) {
    if (await isFinished(page)) break;
    const answer = await answerFor(game.slug);
    const choice = answer === 0 ? 1 : 0;
    await tap(page, page.locator(`[data-quiz="${choice}"]`));
    await tap(page, page.locator('#nextQuestion'));
  }
  await expectFinish(page);
}

// ---------- festival ----------

async function playFestival(page: Page, game: DesiGame) {
  if (game.variant === 'catch') {
    const rng = seededSequence(RANDOM_SEED);
    rng();
    rng();
    const firstX = 70 + rng() * 500;
    await moveCanvasPointer(page, 640, 560, firstX, 280);
    await advance(page, 4600);
    expect(await readScore(page)).toBeGreaterThan(0);
    await advance(page, 41000);
    await expectFinish(page);
    return;
  }
  if (game.variant === 'pattern') {
    const previewColors = () =>
      page
        .locator('.pattern-preview span')
        .evaluateAll((nodes) => nodes.map((node) => getComputedStyle(node).backgroundColor));
    for (let round = 0; round < 3; round += 1) {
      if (await isFinished(page)) break;
      const targets = await previewColors();
      let nextRound = false;
      for (let cell = 0; cell < targets.length && !nextRound; cell += 1) {
        for (let tries = 0; tries < 5; tries += 1) {
          if (await isFinished(page)) {
            nextRound = true;
            break;
          }
          const current = await page
            .locator(`[data-pattern="${cell}"] span`)
            .evaluate((node) => getComputedStyle(node).backgroundColor);
          if (current === targets[cell]) break;
          await tap(page, page.locator(`[data-pattern="${cell}"]`));
          const preview = await previewColors();
          if (
            preview.length !== targets.length ||
            preview.some((color, i) => color !== targets[i])
          ) {
            nextRound = true;
            break;
          }
        }
      }
    }
    await expectFinish(page);
    expect(await readScore(page)).toBeGreaterThan(0);
    return;
  }
  if (game.variant === 'rhythm') {
    for (let step = 0; step < 40; step += 1) {
      const left = Number.parseFloat(
        (await page.locator('.needle').getAttribute('style'))?.replace(/[^0-9.]/g, '') ?? '0',
      );
      if (left >= 82) break;
      await advance(page, 50);
    }
    await tap(page, page.locator('#beatBtn'));
    expect(await readScore(page)).toBeGreaterThan(0);
    for (let early = 0; early < 3; early += 1) {
      if (await isFinished(page)) break;
      await tap(page, page.locator('#beatBtn'));
    }
    await expectFinish(page);
    return;
  }
  for (let step = 0; step < 80; step += 1) {
    const left = Number.parseFloat(
      (await page.locator('.needle').getAttribute('style'))?.replace(/[^0-9.]/g, '') ?? '0',
    );
    if (left >= 45 && left <= 55) break;
    await advance(page, 30);
  }
  await tap(page, page.locator('#potBtn'));
  expect(await readScore(page)).toBeGreaterThan(0);
  for (let miss = 0; miss < 4; miss += 1) {
    if (await isFinished(page)) break;
    await tap(page, page.locator('#potBtn'));
  }
  await expectFinish(page);
}

// ---------- memory ----------

async function cardLabel(page: Page, index: number) {
  return (await page.locator(`[data-card="${index}"]`).getAttribute('aria-label')) ?? '';
}

async function playMemory(page: Page) {
  const total = await page.locator('.memory-card').count();
  const known = new Map<number, string>();
  const matched = new Set<number>();
  for (let guard = 0; guard < 200; guard += 1) {
    if (await isFinished(page)) break;
    const remaining = Array.from({ length: total }, (_, i) => i).filter((i) => !matched.has(i));
    if (remaining.length === 0) break;
    const first = remaining[0]!;
    await tap(page, page.locator(`[data-card="${first}"]`));
    const firstLabel = await cardLabel(page, first);
    known.set(first, firstLabel);
    let second = remaining.slice(1).find((index) => known.get(index) === firstLabel);
    if (second === undefined) {
      second =
        remaining.find((index) => index !== first && !known.has(index)) ??
        remaining.find((index) => index !== first);
    }
    if (second === undefined) throw new Error('No second card is available.');
    await tap(page, page.locator(`[data-card="${second}"]`));
    const secondLabel = await cardLabel(page, second);
    known.set(second, secondLabel);
    if (firstLabel === secondLabel) {
      matched.add(first);
      matched.add(second);
    } else {
      await advance(page, 800);
    }
  }
  await expectFinish(page);
  expect(await readScore(page)).toBeGreaterThan(0);
}

// ---------- numbers ----------

function solveNumbers(prompt: string) {
  let match = /You buy (\d+) mangoes at ₹(\d+) each and pay ₹(\d+) for a cloth bag/.exec(prompt);
  if (match) return Number(match[1]) * Number(match[2]) + Number(match[3]);
  match = /Three plates hold (\d+), (\d+), and (\d+) laddoos/.exec(prompt);
  if (match) return Number(match[1]) + Number(match[2]) + Number(match[3]);
  match = /A batter hits (\d+) fours and (\d+) sixes/.exec(prompt);
  if (match) return Number(match[1]) * 4 + Number(match[2]) * 6;
  match = /You pay ₹(\d+) for a snack that costs ₹(\d+)/.exec(prompt);
  if (match) return Number(match[1]) - Number(match[2]);
  match = /An auto charges ₹(\d+) plus ₹(\d+) per km for a (\d+) km ride/.exec(prompt);
  if (match) return Number(match[1]) + Number(match[2]) * Number(match[3]);
  match = /Add the three numbers: (\d+) \+ (\d+) \+ (\d+)/.exec(prompt);
  if (match) return Number(match[1]) + Number(match[2]) + Number(match[3]);
  match = /Find the next number: (\d+), (\d+), (\d+), (\d+), \?/.exec(prompt);
  if (match) {
    const a = Number(match[1]);
    const b = Number(match[2]);
    return Number(match[4]) + (b - a);
  }
  match = /Share (\d+) sweets equally among (\d+) plates/.exec(prompt);
  if (match) return Number(match[1]) / Number(match[2]);
  match = /You carry ₹(\d+) and pay a toll of ₹(\d+)/.exec(prompt);
  if (match) return Number(match[1]) - Number(match[2]);
  throw new Error(`Unrecognised maths prompt: ${prompt}`);
}

async function playNumbers(page: Page) {
  for (let question = 0; question < 8; question += 1) {
    if (await isFinished(page)) break;
    const prompt = ((await page.locator('.quiz-q').textContent()) ?? '').trim();
    const answer = solveNumbers(prompt);
    const options = (await page.locator('.choice-btn').allTextContents()).map((text) =>
      text.trim(),
    );
    const index = options.indexOf(String(answer));
    if (index < 0) throw new Error(`Answer ${answer} is not an option for: ${prompt}`);
    await tap(page, page.locator(`[data-num="${index}"]`));
    expect(await readScore(page)).toBeGreaterThanOrEqual((question + 1) * 100);
    await tap(page, page.locator('#nextNum'));
  }
  await expectFinish(page);
  expect(await readScore(page)).toBeGreaterThan(0);
}

export const DESI_PLAYERS: Record<DesiEngine, Play> = {
  'tiger-goats': (page) => playTigerGoats(page),
  mancala: (page) => playMancala(page),
  snakes: (page) => playRollRace(page),
  morris: (page) => playMorris(page),
  race: (page) => playRollRace(page),
  flick: playFlick,
  street: playStreet,
  word: playWord,
  quiz: playQuiz,
  festival: playFestival,
  memory: (page) => playMemory(page),
  numbers: (page) => playNumbers(page),
};
