import { describe, expect, it } from 'vitest';

import { createXoshiro128 } from '@lumen/game-core';

import { ARENA_RADIUS, OrbitSimulation, RUN_SECONDS, type StepInput } from '../src/simulation';

const idle: StepInput = { dirX: 0, dirZ: 0, pointerActive: false, pointerX: 0, pointerZ: 0 };

function makeSim(): OrbitSimulation {
  return new OrbitSimulation(createXoshiro128('orbit-test'));
}

describe('OrbitSimulation', () => {
  it('starts with two reachable seeds and three lives', () => {
    const sim = makeSim();
    expect(sim.seeds).toHaveLength(2);
    expect(sim.thorns).toHaveLength(2);
    expect(sim.lives).toBe(3);
    expect(
      Math.hypot((sim.seeds[0]?.x ?? 9) - sim.player.x, (sim.seeds[0]?.z ?? 9) - sim.player.z),
    ).toBeLessThan(2);
  });

  it('moves with keys, normalizes diagonals, and stays in the arena', () => {
    const sim = makeSim();
    sim.seeds = [];
    sim.thorns = [];
    sim.step(0.5, { ...idle, dirX: 1 });
    expect(sim.player.x).toBeCloseTo(2.3);
    const sim2 = makeSim();
    sim2.seeds = [];
    sim2.thorns = [];
    sim2.step(0.5, { ...idle, dirX: 1, dirZ: 1 });
    expect(Math.hypot(sim2.player.x, sim2.player.z)).toBeCloseTo(2.3);
    sim.step(10, { ...idle, dirX: 1 });
    expect(Math.hypot(sim.player.x, sim.player.z)).toBeLessThanOrEqual(ARENA_RADIUS);
  });

  it('steers toward an active pointer target', () => {
    const sim = makeSim();
    sim.seeds = [];
    sim.thorns = [];
    sim.step(0.1, { ...idle, pointerActive: true, pointerX: 1, pointerZ: 0 });
    expect(sim.player.x).toBeGreaterThan(0.6);
    const before = sim.player.x;
    sim.step(0.1, { ...idle, pointerActive: true, pointerX: sim.player.x + 0.01, pointerZ: 0 });
    expect(sim.player.x).toBeGreaterThanOrEqual(before);
  });

  it('collects a seed, scores with a combo, and replaces the seed', () => {
    const sim = makeSim();
    sim.seeds = [{ x: 0.05, z: 0 }];
    sim.thorns = [];
    const events = sim.step(1 / 60, idle);
    expect(events[0]).toEqual({ type: 'seed', score: 100, combo: 1 });
    expect(sim.score).toBe(100);
    expect(sim.combo).toBe(1);
    expect(sim.seeds).toHaveLength(1);
    sim.seeds = [{ x: 0.02, z: 0 }];
    const second = sim.step(1 / 60, idle);
    expect(second[0]).toEqual({ type: 'seed', score: 200, combo: 2 });
    expect(sim.score).toBe(300);
  });

  it('drops the combo when the combo timer expires', () => {
    const sim = makeSim();
    sim.seeds = [{ x: 0, z: 0 }];
    sim.thorns = [];
    sim.step(1 / 60, idle);
    expect(sim.combo).toBe(1);
    sim.seeds = [];
    sim.step(3.5, idle);
    expect(sim.combo).toBe(0);
  });

  it('loses one life per thorn contact and respects invulnerability', () => {
    const sim = makeSim();
    sim.seeds = [];
    sim.thorns = [{ x: 0, z: 0 }];
    const events = sim.step(1 / 60, idle);
    expect(events[0]).toEqual({ type: 'hurt', lives: 2 });
    sim.step(1 / 60, idle);
    expect(sim.lives).toBe(2);
    sim.invulnerable = 0;
    sim.step(1 / 60, idle);
    expect(sim.lives).toBe(1);
    sim.invulnerable = 0;
    const last = sim.step(1 / 60, idle);
    expect(sim.lives).toBe(0);
    expect(sim.over).toBe(true);
    expect(sim.endReason).toBe('lives');
    expect(last.at(-1)).toEqual({ type: 'over', reason: 'lives' });
    expect(sim.step(1, idle)).toEqual([]);
  });

  it('ends when the run timer reaches zero', () => {
    const sim = makeSim();
    sim.thorns = [];
    sim.elapsed = RUN_SECONDS - 0.01;
    const events = sim.step(0.02, idle);
    expect(sim.over).toBe(true);
    expect(sim.endReason).toBe('time');
    expect(events.at(-1)).toEqual({ type: 'over', reason: 'time' });
    expect(sim.getHud().timer).toBe(0);
  });

  it('resets to a clean run and reports HUD values', () => {
    const sim = makeSim();
    sim.score = 700;
    sim.lives = 1;
    sim.reset();
    expect(sim.getHud()).toEqual({ score: 0, timer: RUN_SECONDS, lives: 3, combo: 0 });
    expect(sim.over).toBe(false);
  });
});
