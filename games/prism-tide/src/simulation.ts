import type { HudValues } from '@lumen/arcade-react';
import { createXoshiro128, dailySeed, type Rng } from '@lumen/game-core';

export const TIDE_SECONDS = 30;
export const TARGET_LIMIT = 5;
export const ACTIVE_TARGETS = 3;
export const TARGET_RADIUS = 0.105;
const MIN_X = 0.12;
const MAX_X = 0.88;
const MIN_Y = 0.2;
const MAX_Y = 0.8;

export interface TideTarget {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  phase: number;
}

export type TideEvent =
  | { type: 'hit'; score: number; combo: number }
  | { type: 'miss'; lives: number }
  | { type: 'over'; reason: 'time' | 'lives' };

/** Pure game logic for Prism Tide. Coordinates are normalized with y up, matching GL. */
export class PrismTideSimulation {
  readonly rng: Rng;
  targets: TideTarget[] = [];
  elapsed = 0;
  score = 0;
  lives = 3;
  combo = 0;
  comboTimer = 0;
  flash = 0;
  over = false;
  endReason: 'time' | 'lives' | null = null;

  constructor(rng: Rng = createXoshiro128(dailySeed(undefined, 'prism-tide'))) {
    this.rng = rng;
    this.reset();
  }

  reset(): void {
    this.targets = [];
    this.elapsed = 0;
    this.score = 0;
    this.lives = 3;
    this.combo = 0;
    this.comboTimer = 0;
    this.flash = 0;
    this.over = false;
    this.endReason = null;
    for (let index = 0; index < ACTIVE_TARGETS; index += 1) this.spawnTarget();
  }

  private spawnTarget(): void {
    const angle = this.rng.range(0, Math.PI * 2);
    const speed = this.rng.range(0.018, 0.045);
    const target: TideTarget = {
      x: this.rng.range(MIN_X + 0.06, MAX_X - 0.06),
      y: this.rng.range(MIN_Y + 0.06, MAX_Y - 0.06),
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed * 0.7,
      radius: TARGET_RADIUS,
      phase: this.rng.next(),
    };
    this.targets.push(target);
  }

  private finish(reason: 'time' | 'lives'): TideEvent[] {
    this.over = true;
    this.endReason = reason;
    return [{ type: 'over', reason }];
  }

  /** Tap at normalized (x, y). Returns events. A tap outside every target costs one life. */
  tap(x: number, y: number, aspect: number): TideEvent[] {
    if (this.over) return [];
    const safeAspect = Math.max(0.4, aspect);
    let bestIndex = -1;
    let bestDistance = Number.POSITIVE_INFINITY;
    for (let index = 0; index < this.targets.length; index += 1) {
      const target = this.targets[index] as TideTarget;
      const distance = Math.hypot((target.x - x) * safeAspect, target.y - y);
      if (distance <= target.radius + 0.028 && distance < bestDistance) {
        bestDistance = distance;
        bestIndex = index;
      }
    }

    if (bestIndex >= 0) {
      this.targets.splice(bestIndex, 1);
      this.combo = Math.min(9, this.combo + 1);
      this.comboTimer = 2.8;
      const score = 100 * this.combo;
      this.score += score;
      this.flash = 1;
      this.spawnTarget();
      return [{ type: 'hit', score, combo: this.combo }];
    }

    this.lives = Math.max(0, this.lives - 1);
    this.combo = 0;
    if (this.lives <= 0) return this.finish('lives');
    return [{ type: 'miss', lives: this.lives }];
  }

  step(dt: number): TideEvent[] {
    if (this.over) return [];
    this.elapsed += dt;
    this.flash = Math.max(0, this.flash - dt * 2.8);
    this.comboTimer -= dt;
    if (this.comboTimer <= 0) this.combo = 0;

    for (const target of this.targets) {
      target.x += target.vx * dt;
      target.y += target.vy * dt;
      if (target.x < MIN_X || target.x > MAX_X) {
        target.vx *= -1;
        target.x = Math.min(MAX_X, Math.max(MIN_X, target.x));
      }
      if (target.y < MIN_Y || target.y > MAX_Y) {
        target.vy *= -1;
        target.y = Math.min(MAX_Y, Math.max(MIN_Y, target.y));
      }
    }

    if (this.elapsed >= TIDE_SECONDS) return this.finish('time');
    return [];
  }

  getHud(): HudValues {
    return {
      score: this.score,
      timer: Math.max(0, TIDE_SECONDS - this.elapsed),
      lives: this.lives,
      combo: this.combo,
    };
  }

  /** Pack active targets into the std140-friendly vec4[5] uniform layout: x, y, radius, phase. */
  getTargetUniforms(): Float32Array {
    const packed = new Float32Array(TARGET_LIMIT * 4);
    const count = Math.min(this.targets.length, TARGET_LIMIT);
    for (let index = 0; index < count; index += 1) {
      const target = this.targets[index] as TideTarget;
      packed[index * 4] = target.x;
      packed[index * 4 + 1] = target.y;
      packed[index * 4 + 2] = target.radius;
      packed[index * 4 + 3] = target.phase;
    }
    return packed;
  }
}
