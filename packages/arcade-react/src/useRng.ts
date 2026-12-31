'use client';

import { useState } from 'react';

import { createXoshiro128, type Rng } from '@lumen/game-core';

/**
 * A stable seeded generator for the lifetime of the component. Pass a number or a daily seed.
 * The generator is created lazily, so StrictMode double mounts do not advance it twice.
 */
export function useRng(seed: number | string): Rng {
  const [rng] = useState<Rng>(() => createXoshiro128(seed));
  return rng;
}
