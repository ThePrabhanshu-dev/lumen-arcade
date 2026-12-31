import type { HudValues } from '@lumen/arcade-react';
import { createXoshiro128, dailySeed, type Rng } from '@lumen/game-core';

export const ARENA_RADIUS = 5;
export const RUN_SECONDS = 45;
export const SEED_LIMIT = 5;
export const THORN_LIMIT = 4;
export const PLAYER_RADIUS = 0.34;
export const SEED_RADIUS = 0.28;
export const THORN_RADIUS = 0.34;
const PLAYER_SPEED = 4.6;
const POINTER_SPEED = 7.2;

export interface Point {
  x: number;
  z: number;
}

export interface StepInput {
  dirX: number;
  dirZ: number;
  pointerActive: boolean;
  pointerX: number;
  pointerZ: number;
}

export type SimEvent =
  | { type: 'seed'; score: number; combo: number }
  | { type: 'hurt'; lives: number }
  | { type: 'over'; reason: 'time' | 'lives' };

/** Pure simulation state. It never imports React and never calls setState. */
export class OrbitSimulation {
  readonly rng: Rng;
  player: Point = { x: 0, z: 0 };
  seeds: Point[] = [];
  thorns: Point[] = [];
  elapsed = 0;
  score = 0;
  lives = 3;
  combo = 0;
  comboTimer = 0;
  invulnerable = 0;
  over = false;
  endReason: 'time' | 'lives' | null = null;
  private seedTimer = 1.2;
  private thornTimer = 2.6;

  constructor(rng: Rng = createXoshiro128(dailySeed())) {
    this.rng = rng;
    this.reset();
  }

  reset(): void {
    this.player = { x: 0, z: 0 };
    this.seeds = [];
    this.thorns = [];
    this.elapsed = 0;
    this.score = 0;
    this.lives = 3;
    this.combo = 0;
    this.comboTimer = 0;
    this.invulnerable = 0;
    this.over = false;
    this.endReason = null;
    this.seedTimer = 1.2;
    this.thornTimer = 2.6;

    // Two easy seeds near the start make the core verb reachable within a few seconds.
    this.seeds.push({ x: 1.25, z: 0.1 }, { x: -0.9, z: 1.0 });
    this.thorns.push(this.randomPoint(2.8, 4.6), this.randomPoint(2.8, 4.6));
  }

  private randomPoint(minRadius: number, maxRadius: number): Point {
    const angle = this.rng.range(0, Math.PI * 2);
    const radius = Math.sqrt(
      this.rng.next() * (maxRadius * maxRadius - minRadius * minRadius) + minRadius * minRadius,
    );
    return { x: Math.cos(angle) * radius, z: Math.sin(angle) * radius };
  }

  private spawnSeed(): void {
    const point = this.randomPoint(1.8, ARENA_RADIUS - 0.45);
    // Keep new seeds away from the player so they are not collected on the spawn frame.
    const dx = point.x - this.player.x;
    const dz = point.z - this.player.z;
    if (dx * dx + dz * dz < 1.2 * 1.2) {
      point.x = -point.x;
      point.z = -point.z;
    }
    this.seeds.push(point);
  }

  private spawnThorn(): void {
    this.thorns.push(this.randomPoint(2.4, ARENA_RADIUS - 0.45));
  }

  private finish(reason: 'time' | 'lives'): SimEvent[] {
    this.over = true;
    this.endReason = reason;
    return [{ type: 'over', reason }];
  }

  getHud(): HudValues {
    return {
      score: this.score,
      timer: Math.max(0, RUN_SECONDS - this.elapsed),
      lives: this.lives,
      combo: this.combo,
    };
  }

  /** Advance one fixed tick. Returns discrete events for HUD, audio, and announcements. */
  step(dt: number, input: StepInput): SimEvent[] {
    if (this.over) return [];
    const events: SimEvent[] = [];
    this.elapsed += dt;
    this.invulnerable = Math.max(0, this.invulnerable - dt);
    this.comboTimer -= dt;
    if (this.comboTimer <= 0) this.combo = 0;

    let moveX = input.dirX;
    let moveZ = input.dirZ;
    const length = Math.hypot(moveX, moveZ);
    if (length > 0) {
      moveX /= length;
      moveZ /= length;
      this.player.x += moveX * PLAYER_SPEED * dt;
      this.player.z += moveZ * PLAYER_SPEED * dt;
    } else if (input.pointerActive) {
      const dx = input.pointerX - this.player.x;
      const dz = input.pointerZ - this.player.z;
      const distance = Math.hypot(dx, dz);
      if (distance > 0.08) {
        const travel = Math.min(distance, POINTER_SPEED * dt);
        this.player.x += (dx / distance) * travel;
        this.player.z += (dz / distance) * travel;
      }
    }

    const playerDistance = Math.hypot(this.player.x, this.player.z);
    const maxDistance = ARENA_RADIUS - PLAYER_RADIUS;
    if (playerDistance > maxDistance) {
      this.player.x *= maxDistance / playerDistance;
      this.player.z *= maxDistance / playerDistance;
    }

    for (let index = this.seeds.length - 1; index >= 0; index -= 1) {
      const seed = this.seeds[index] as Point;
      if (Math.hypot(seed.x - this.player.x, seed.z - this.player.z) > PLAYER_RADIUS + SEED_RADIUS)
        continue;
      this.seeds.splice(index, 1);
      this.combo = Math.min(9, this.combo + 1);
      this.comboTimer = 3.4;
      this.score += 100 * this.combo;
      events.push({ type: 'seed', score: 100 * this.combo, combo: this.combo });
      this.spawnSeed();
    }

    if (this.invulnerable <= 0) {
      const hitIndex = this.thorns.findIndex(
        (thorn) =>
          Math.hypot(thorn.x - this.player.x, thorn.z - this.player.z) <
          PLAYER_RADIUS + THORN_RADIUS,
      );
      if (hitIndex >= 0) {
        this.lives = Math.max(0, this.lives - 1);
        this.combo = 0;
        this.invulnerable = 1.4;
        events.push({ type: 'hurt', lives: this.lives });
        if (this.lives <= 0) return [...events, ...this.finish('lives')];
      }
    }

    this.seedTimer -= dt;
    this.thornTimer -= dt;
    if (this.seeds.length < SEED_LIMIT && this.seedTimer <= 0) {
      this.spawnSeed();
      this.seedTimer = 1.5;
    }
    if (this.thorns.length < THORN_LIMIT && this.thornTimer <= 0) {
      this.spawnThorn();
      this.thornTimer = 3.2;
    }

    if (this.elapsed >= RUN_SECONDS) return [...events, ...this.finish('time')];
    return events;
  }
}
