'use client';

import { useEffect, useRef } from 'react';

import { FixedStep } from '@lumen/game-core';

export interface UseFixedStepOptions {
  /** Called once per fixed simulation tick. Never call setState here for simulation data. */
  step: (stepSeconds: number) => void;
  /** Called at display refresh rate with the interpolation alpha. */
  render?: (alpha: number, frameSeconds: number) => void;
  stepHz?: number;
  paused?: boolean;
  maxFrameSeconds?: number;
  maxStepsPerTick?: number;
}

/** requestAnimationFrame driven fixed-timestep loop. Cleans up with cancelAnimationFrame. */
export function useFixedStep({
  step,
  render,
  stepHz = 60,
  paused = false,
  maxFrameSeconds = 0.1,
  maxStepsPerTick = 8,
}: UseFixedStepOptions): void {
  const stepRef = useRef(step);
  const renderRef = useRef(render);

  useEffect(() => {
    stepRef.current = step;
    renderRef.current = render;
  }, [render, step]);

  useEffect(() => {
    if (paused) return;
    const clock = new FixedStep({ stepSeconds: 1 / stepHz, maxFrameSeconds, maxStepsPerTick });
    let frameId = 0;
    let last = performance.now();

    const frame = (now: number) => {
      const frameSeconds = Math.max(0, (now - last) / 1000);
      last = now;
      clock.tick(frameSeconds, (fixedSeconds) => stepRef.current(fixedSeconds));
      renderRef.current?.(clock.alpha, frameSeconds);
      frameId = requestAnimationFrame(frame);
    };

    frameId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(frameId);
  }, [maxFrameSeconds, maxStepsPerTick, paused, stepHz]);
}
