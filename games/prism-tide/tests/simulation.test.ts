import { describe, expect, it } from 'vitest';

import { createXoshiro128 } from '@lumen/game-core';

import {
  ACTIVE_TARGETS,
  PrismTideSimulation,
  TARGET_LIMIT,
  TIDE_SECONDS,
  type TideTarget,
} from '../src/simulation';

function makeSim(): PrismTideSimulation {
  return new PrismTideSimulation(createXoshiro128('tide-test'));
}

describe('PrismTideSimulation', () => {
  it('starts with three moving targets and full lives', () => {
    const sim = makeSim();
    expect(sim.targets).toHaveLength(ACTIVE_TARGETS);
    expect(sim.lives).toBe(3);
    expect(sim.getHud()).toEqual({ score: 0, timer: TIDE_SECONDS, lives: 3, combo: 0 });
  });

  it('scores a tap on a target and immediately spawns a replacement', () => {
    const sim = makeSim();
    const target = sim.targets[0] as TideTarget;
    const events = sim.tap(target.x, target.y, 1);
    expect(events).toEqual([{ type: 'hit', score: 100, combo: 1 }]);
    expect(sim.score).toBe(100);
    expect(sim.targets).toHaveLength(ACTIVE_TARGETS);
    expect(sim.flash).toBe(1);
  });

  it('accounts for aspect ratio when checking a hit', () => {
    const sim = makeSim();
    sim.targets = [{ x: 0.5, y: 0.5, vx: 0, vy: 0, radius: 0.105, phase: 0.2 }];
    expect(sim.tap(0.6, 0.5, 1.5).at(0)?.type).toBe('miss');
    expect(sim.tap(0.6, 0.5, 0.5).at(0)?.type).toBe('hit');
  });

  it('costs a life on an empty tap and ends at zero lives', () => {
    const sim = makeSim();
    sim.targets = [{ x: 0.1, y: 0.1, vx: 0, vy: 0, radius: 0.105, phase: 0 }];
    expect(sim.tap(0.9, 0.9, 1)).toEqual([{ type: 'miss', lives: 2 }]);
    sim.tap(0.9, 0.9, 1);
    expect(sim.tap(0.9, 0.9, 1)).toEqual([{ type: 'over', reason: 'lives' }]);
    expect(sim.over).toBe(true);
    expect(sim.endReason).toBe('lives');
    expect(sim.tap(0.9, 0.9, 1)).toEqual([]);
  });

  it('bounces targets at the playfield edges', () => {
    const sim = makeSim();
    sim.targets = [{ x: 0.87, y: 0.79, vx: 0.2, vy: 0.2, radius: 0.105, phase: 0 }];
    sim.step(0.2);
    const target = sim.targets[0] as TideTarget;
    expect(target.x).toBeLessThanOrEqual(0.88);
    expect(target.y).toBeLessThanOrEqual(0.8);
    expect(target.vx).toBeLessThan(0);
    expect(target.vy).toBeLessThan(0);
  });

  it('expires the combo and ends when time runs out', () => {
    const sim = makeSim();
    const target = sim.targets[0] as TideTarget;
    sim.tap(target.x, target.y, 1);
    expect(sim.combo).toBe(1);
    sim.step(2.9);
    expect(sim.combo).toBe(0);
    sim.elapsed = TIDE_SECONDS - 0.01;
    expect(sim.step(0.02)).toEqual([{ type: 'over', reason: 'time' }]);
    expect(sim.over).toBe(true);
    expect(sim.step(1)).toEqual([]);
  });

  it('packs uniforms with inactive slots set to zero', () => {
    const sim = makeSim();
    const packed = sim.getTargetUniforms();
    expect(packed).toBeInstanceOf(Float32Array);
    expect(packed).toHaveLength(TARGET_LIMIT * 4);
    expect(packed[2]).toBeGreaterThan(0);
    expect(packed[ACTIVE_TARGETS * 4 + 2]).toBe(0);
  });

  it('resets every field and never exceeds three targets', () => {
    const sim = makeSim();
    for (let index = 0; index < 20; index += 1) {
      const target = sim.targets[0] as TideTarget;
      sim.tap(target.x, target.y, 1);
    }
    expect(sim.targets).toHaveLength(ACTIVE_TARGETS);
    expect(sim.score).toBeGreaterThan(0);
    sim.reset();
    expect(sim.score).toBe(0);
    expect(sim.targets).toHaveLength(ACTIVE_TARGETS);
    expect(sim.flash).toBe(0);
  });
});
