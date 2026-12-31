export interface Rng {
  /** Uniform float in [0, 1). */
  next(): number;
  /** Uniform integer in [min, max], inclusive. */
  int(min: number, max: number): number;
  /** Uniform float in [min, max). */
  range(min: number, max: number): number;
  /** Pick one item from a non-empty list. */
  pick<T>(items: readonly T[]): T;
  /** True with probability p. */
  chance(p: number): boolean;
}

/** FNV-1a 32-bit string hash. */
export function hashString(value: string): number {
  let hash = 0x811c9dc5;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function rotateLeft(value: number, bits: number): number {
  return ((value << bits) | (value >>> (32 - bits))) >>> 0;
}

function createRng(nextUint32: () => number): Rng {
  const next = (): number => nextUint32() / 4294967296;

  return {
    next,
    int(min, max) {
      const low = Math.ceil(Math.min(min, max));
      const high = Math.floor(Math.max(min, max));
      return low + Math.floor(next() * (high - low + 1));
    },
    range(min, max) {
      return min + next() * (max - min);
    },
    pick(items) {
      if (items.length === 0) throw new RangeError('Cannot pick from an empty list.');
      return items[Math.floor(next() * items.length)] as (typeof items)[number];
    },
    chance(probability) {
      return next() < probability;
    },
  };
}

/** xoshiro128** seeded through SplitMix32. Returns deterministic floats in [0, 1). */
export function createXoshiro128(seed: number | string): Rng {
  const seedValue = typeof seed === 'string' ? hashString(seed) : seed >>> 0;
  let split = seedValue || 0x9e3779b9;
  const nextSplit = (): number => {
    split = (split + 0x9e3779b9) >>> 0;
    let value = split;
    value = Math.imul(value ^ (value >>> 16), 0x85ebca6b) >>> 0;
    value = Math.imul(value ^ (value >>> 13), 0xc2b2ae35) >>> 0;
    return (value ^ (value >>> 16)) >>> 0;
  };

  const state = new Uint32Array([nextSplit(), nextSplit(), nextSplit(), nextSplit()]);
  if ((state[0]! | state[1]! | state[2]! | state[3]!) === 0) state[0] = 1;

  return createRng(() => {
    const result = Math.imul(rotateLeft(Math.imul(state[1]!, 5) >>> 0, 7), 9) >>> 0;
    const shifted = (state[1]! << 9) >>> 0;
    state[2] = (state[2]! ^ state[0]!) >>> 0;
    state[3] = (state[3]! ^ state[1]!) >>> 0;
    state[1] = (state[1]! ^ state[2]!) >>> 0;
    state[0] = (state[0]! ^ state[3]!) >>> 0;
    state[2] = (state[2]! ^ shifted) >>> 0;
    state[3] = rotateLeft(state[3]!, 11);
    return result;
  });
}

/** Mulberry32, useful for small fast streams. */
export function createMulberry32(seed: number | string): Rng {
  let state = (typeof seed === 'string' ? hashString(seed) : seed) >>> 0;
  return createRng(() => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1) >>> 0;
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) as number;
  });
}

/** Calendar date as YYYY-MM-DD in a given IANA time zone. */
export function calendarDate(date: Date = new Date(), timeZone = 'Asia/Kolkata'): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const value = (type: Intl.DateTimeFormatPartTypes): string =>
    parts.find((part) => part.type === type)?.value ?? '';
  return `${value('year')}-${value('month')}-${value('day')}`;
}

/** Stable uint32 seed for a daily challenge, keyed by the Asia/Kolkata calendar date. */
export function dailySeed(date: Date = new Date(), salt = 'lumen-daily'): number {
  return hashString(`${salt}:${calendarDate(date, 'Asia/Kolkata')}`);
}
