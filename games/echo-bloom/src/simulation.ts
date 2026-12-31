import type { HudValues } from '@lumen/arcade-react';
import { createXoshiro128, dailySeed, type Rng } from '@lumen/game-core';

export const ECHO_SECONDS = 45;
export const START_LENGTH = 2;
export const MAX_SEQUENCE = 16;
export const SHOW_HOLD = 0.46;
export const SHOW_GAP = 0.18;
const TAP_FLASH = 0.18;

export type EchoEvent =
  | { type: 'show'; pad: number }
  | { type: 'correct'; pad: number; index: number }
  | { type: 'roundWon'; score: number; level: number; length: number }
  | { type: 'wrong'; pad: number; expected: number; lives: number }
  | { type: 'over'; reason: 'time' | 'lives' };

export interface EchoSnapshot {
  score: number;
  timer: number;
  lives: number;
  level: number;
  litPad: number | null;
  accepting: boolean;
  length: number;
}

interface ShowState {
  active: boolean;
  index: number;
  elapsed: number;
}

/** A memory-sequence ("echo") game. The shader background is purely presentational. */
export class EchoSimulation {
  readonly rng: Rng;
  sequence: number[] = [];
  show: ShowState = { active: false, index: 0, elapsed: 0 };
  inputIndex = 0;
  tapFlash = 0;
  tappedPad: number | null = null;
  elapsed = 0;
  score = 0;
  lives = 3;
  level = 1;
  over = false;
  endReason: 'time' | 'lives' | null = null;

  constructor(rng: Rng = createXoshiro128(dailySeed(undefined, 'echo-bloom'))) {
    this.rng = rng;
    this.reset();
  }

  reset(): void {
    this.sequence = [this.rng.int(0, 3), this.rng.int(0, 3)];
    this.show = { active: false, index: 0, elapsed: 0 };
    this.inputIndex = 0;
    this.tapFlash = 0;
    this.tappedPad = null;
    this.elapsed = 0;
    this.score = 0;
    this.lives = 3;
    this.level = 1;
    this.over = false;
    this.endReason = null;
  }

  /** Start a run. This begins the first show phase immediately. */
  begin(): EchoEvent[] {
    this.reset();
    return this.beginShowing();
  }

  private beginShowing(): EchoEvent[] {
    this.show = { active: true, index: 0, elapsed: 0 };
    this.inputIndex = 0;
    this.tapFlash = 0;
    const first = this.sequence[0] ?? 0;
    return [{ type: 'show', pad: first }];
  }

  private finish(reason: 'time' | 'lives'): EchoEvent[] {
    this.over = true;
    this.endReason = reason;
    this.show.active = false;
    return [{ type: 'over', reason }];
  }

  get accepting(): boolean {
    return !this.over && !this.show.active && this.elapsed > 0;
  }

  /** Pad currently highlighted by either the sequence playback or a fresh tap. */
  get litPad(): number | null {
    if (this.tapFlash > 0) return this.tappedPad;
    if (!this.show.active) return null;
    const slot = Math.floor(this.show.elapsed / (SHOW_HOLD + SHOW_GAP));
    const within = this.show.elapsed - slot * (SHOW_HOLD + SHOW_GAP);
    if (within > SHOW_HOLD) return null;
    const padIndex = this.show.index + slot;
    if (padIndex >= this.sequence.length) return null;
    return this.sequence[padIndex] ?? null;
  }

  get length(): number {
    return this.sequence.length;
  }

  getHud(): HudValues {
    return {
      score: this.score,
      timer: Math.max(0, ECHO_SECONDS - this.elapsed),
      lives: this.lives,
      combo: this.level,
    };
  }

  snapshot(): EchoSnapshot {
    return {
      score: this.score,
      timer: Math.max(0, ECHO_SECONDS - this.elapsed),
      lives: this.lives,
      level: this.level,
      litPad: this.litPad,
      accepting: this.accepting,
      length: this.sequence.length,
    };
  }

  /** Press one of the four pads. */
  tap(pad: number): EchoEvent[] {
    if (!this.accepting) return [];
    const expected = this.sequence[this.inputIndex] ?? 0;
    this.tappedPad = pad;
    this.tapFlash = TAP_FLASH;
    if (pad !== expected) {
      this.lives = Math.max(0, this.lives - 1);
      this.tapFlash = 0;
      if (this.lives <= 0) return this.finish('lives');
      const events: EchoEvent[] = [{ type: 'wrong', pad, expected, lives: this.lives }];
      return [...events, ...this.beginShowing()];
    }

    this.inputIndex += 1;
    const events: EchoEvent[] = [{ type: 'correct', pad, index: this.inputIndex }];
    if (this.inputIndex < this.sequence.length) return events;

    const gained = 100 * this.sequence.length;
    this.score += gained;
    this.level += 1;
    events.push({
      type: 'roundWon',
      score: gained,
      level: this.level,
      length: this.sequence.length,
    });
    if (this.sequence.length >= MAX_SEQUENCE)
      this.sequence = [this.rng.int(0, 3), this.rng.int(0, 3)];
    else this.sequence.push(this.rng.int(0, 3));
    return [...events, ...this.beginShowing()];
  }

  step(dt: number): EchoEvent[] {
    if (this.over) return [];
    this.elapsed += dt;
    this.tapFlash = Math.max(0, this.tapFlash - dt);

    if (this.show.active) {
      const previousSlot = Math.floor(this.show.elapsed / (SHOW_HOLD + SHOW_GAP));
      this.show.elapsed += dt;
      const slot = Math.floor(this.show.elapsed / (SHOW_HOLD + SHOW_GAP));
      if (slot > previousSlot) {
        const nextIndex = this.show.index + slot;
        if (nextIndex >= this.sequence.length) {
          this.show.active = false;
          this.inputIndex = 0;
        } else {
          return [{ type: 'show', pad: this.sequence[nextIndex] ?? 0 }];
        }
      }
    }

    if (this.elapsed >= ECHO_SECONDS) return this.finish('time');
    return [];
  }
}
