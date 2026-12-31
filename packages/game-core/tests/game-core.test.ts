import { describe, expect, it } from 'vitest';

import {
  EntityStore,
  FixedStep,
  ObjectPool,
  SpatialHash,
  calendarDate,
  createMulberry32,
  createXoshiro128,
  dailySeed,
  easeInOutCubic,
  easeInQuad,
  easeOutBack,
  easeOutElastic,
  easeOutQuad,
  hashString,
  linear,
} from '../src';

describe('seeded generators', () => {
  it('xoshiro128** is deterministic and stays in [0, 1)', () => {
    const first = createXoshiro128('seed');
    const second = createXoshiro128('seed');
    for (let index = 0; index < 100; index += 1) {
      const value = first.next();
      expect(value).toBe(second.next());
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });

  it('mulberry32 differs between seeds and supports helpers', () => {
    const a = createMulberry32(1);
    const b = createMulberry32(2);
    expect(a.next()).not.toBe(b.next());
    expect(a.int(3, 3)).toBe(3);
    expect(a.range(2, 4)).toBeGreaterThanOrEqual(2);
    expect(a.pick(['x'])).toBe('x');
    expect(a.chance(1)).toBe(true);
    expect(a.chance(0)).toBe(false);
  });

  it('rejects an empty pick and handles a zero seed', () => {
    const rng = createMulberry32(0);
    expect(() => rng.pick([])).toThrow(RangeError);
    expect(createXoshiro128(0).next()).toBeGreaterThanOrEqual(0);
  });

  it('hashes strings to uint32', () => {
    expect(hashString('')).toBe(0x811c9dc5);
    expect(hashString('a')).toBe(hashString('a'));
    expect(hashString('a')).not.toBe(hashString('b'));
  });
});

describe('calendar helpers', () => {
  it('uses the Asia/Kolkata date around the UTC midnight boundary', () => {
    const instant = new Date('2026-12-31T20:00:00Z');
    expect(calendarDate(instant)).toBe('2027-01-01');
    expect(calendarDate(instant, 'UTC')).toBe('2026-12-31');
  });

  it('derives stable daily seeds', () => {
    const instant = new Date('2026-12-31T02:30:00Z');
    expect(dailySeed(instant)).toBe(dailySeed(new Date('2026-12-31T18:00:00Z')));
    expect(dailySeed(instant, 'a')).not.toBe(dailySeed(instant, 'b'));
  });
});

describe('FixedStep', () => {
  it('runs fixed ticks and keeps an interpolation alpha', () => {
    const clock = new FixedStep({ stepSeconds: 0.25, maxFrameSeconds: 0.6 });
    const results: number[] = [];
    expect(clock.tick(0.6, (dt) => results.push(dt))).toBe(2);
    expect(results).toEqual([0.25, 0.25]);
    expect(clock.alpha).toBeCloseTo(0.4);
  });

  it('clamps long frames and ignores invalid deltas', () => {
    const clock = new FixedStep({ stepSeconds: 0.1, maxFrameSeconds: 0.2, maxStepsPerTick: 2 });
    expect(clock.tick(10, () => undefined)).toBe(2);
    expect(clock.tick(Number.NaN, () => undefined)).toBe(0);
    expect(clock.tick(-1, () => undefined)).toBe(0);
    expect(clock.tick(0, () => undefined)).toBe(0);
  });

  it('drops backlog after the step cap and resets', () => {
    const clock = new FixedStep({ stepSeconds: 0.1, maxFrameSeconds: 1, maxStepsPerTick: 2 });
    expect(clock.tick(1, () => undefined)).toBe(2);
    expect(clock.alpha).toBeLessThan(0.1);
    clock.reset();
    expect(clock.alpha).toBe(0);
  });

  it('rejects invalid configuration', () => {
    expect(() => new FixedStep({ stepSeconds: 0 })).toThrow(RangeError);
    expect(() => new FixedStep({ maxFrameSeconds: 0 })).toThrow(RangeError);
  });
});

describe('ObjectPool', () => {
  it('reuses objects and resets them on release', () => {
    const pool = new ObjectPool({
      create: () => ({ value: 1 }),
      reset: (item) => {
        item.value = 1;
      },
      initialSize: 1,
    });
    const first = pool.acquire();
    first.value = 9;
    expect(pool.createdCount).toBe(1);
    expect(pool.release(first)).toBe(true);
    expect(first.value).toBe(1);
    expect(pool.acquire()).toBe(first);
    expect(pool.activeCount).toBe(1);
    expect(pool.availableCount).toBe(0);
  });

  it('handles release of nothing and respects max size', () => {
    const pool = new ObjectPool({ create: () => ({}), maxSize: 1, initialSize: 5 });
    const a = pool.acquire();
    const b = pool.acquire();
    expect(pool.release(a)).toBe(true);
    expect(pool.release(b)).toBe(true);
    expect(pool.release(b)).toBe(false);
    expect(pool.availableCount).toBe(1);
    pool.releaseAll([pool.acquire(), pool.acquire()]);
    expect(pool.activeCount).toBe(0);
  });
});

describe('SpatialHash', () => {
  it('returns unique neighbours in nearby cells', () => {
    const hash = new SpatialHash<string>(10);
    hash.insert(5, 5, 'a');
    hash.insert(6, 6, 'b');
    hash.insert(100, 100, 'far');
    expect(hash.query(5, 5, 2).sort()).toEqual(['a', 'b']);
    expect(hash.query(-50, -50, 2)).toEqual([]);
    expect(hash.cellCount).toBe(2);
    hash.clear();
    expect(hash.cellCount).toBe(0);
    expect(() => new SpatialHash(0)).toThrow(RangeError);
  });
});

describe('EntityStore', () => {
  it('adds, reads, filters, and removes entities', () => {
    const store = new EntityStore<{ id: string; hp: number }>();
    store.add({ id: 'a', hp: 1 });
    store.add({ id: 'b', hp: 3 });
    expect(store.get('a')?.hp).toBe(1);
    expect(store.has('b')).toBe(true);
    expect(store.filter((entity) => entity.hp > 2).map((entity) => entity.id)).toEqual(['b']);
    expect(store.size).toBe(2);
    expect(store.remove('a')).toBe(true);
    expect(store.remove('a')).toBe(false);
    expect([...store.entries()]).toHaveLength(1);
    store.clear();
    expect([...store.values()]).toEqual([]);
  });
});

describe('easing', () => {
  it('maps endpoints and clamps inputs', () => {
    for (const easing of [
      linear,
      easeInQuad,
      easeOutQuad,
      easeInOutCubic,
      easeOutBack,
      easeOutElastic,
    ]) {
      expect(easing(0)).toBeCloseTo(0, 5);
      expect(easing(1)).toBeCloseTo(1, 5);
      expect(Number.isFinite(easing(-1))).toBe(true);
      expect(Number.isFinite(easing(2))).toBe(true);
    }
  });
});
