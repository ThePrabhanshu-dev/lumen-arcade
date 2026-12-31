export interface FixedStepOptions {
  /** Simulation step in seconds. Defaults to 1/60. */
  stepSeconds?: number;
  /** Largest accepted frame delta in seconds. Defaults to 0.1. */
  maxFrameSeconds?: number;
  /** Maximum simulation steps in one tick, to avoid a spiral of death. */
  maxStepsPerTick?: number;
}

/**
 * Fixed-timestep accumulator. It is engine agnostic and holds no React state.
 * Rendering interpolates between the previous and current state using alpha.
 */
export class FixedStep {
  readonly stepSeconds: number;
  readonly maxFrameSeconds: number;
  readonly maxStepsPerTick: number;
  private accumulator = 0;

  constructor(options: FixedStepOptions = {}) {
    this.stepSeconds = options.stepSeconds ?? 1 / 60;
    this.maxFrameSeconds = options.maxFrameSeconds ?? 0.1;
    this.maxStepsPerTick = options.maxStepsPerTick ?? 8;
    if (this.stepSeconds <= 0) throw new RangeError('stepSeconds must be positive.');
    if (this.maxFrameSeconds <= 0) throw new RangeError('maxFrameSeconds must be positive.');
  }

  /** Advance the accumulator and call step once for each fixed tick. Returns tick count. */
  tick(frameSeconds: number, step: (stepSeconds: number) => void): number {
    if (!Number.isFinite(frameSeconds) || frameSeconds <= 0) return 0;
    this.accumulator += Math.min(frameSeconds, this.maxFrameSeconds);
    let steps = 0;
    while (this.accumulator >= this.stepSeconds && steps < this.maxStepsPerTick) {
      step(this.stepSeconds);
      this.accumulator -= this.stepSeconds;
      steps += 1;
    }
    if (steps === this.maxStepsPerTick && this.accumulator > this.stepSeconds) {
      this.accumulator = this.accumulator % this.stepSeconds;
    }
    return steps;
  }

  /** Interpolation factor in [0, 1) between the previous and current simulation state. */
  get alpha(): number {
    return this.accumulator / this.stepSeconds;
  }

  reset(): void {
    this.accumulator = 0;
  }
}
