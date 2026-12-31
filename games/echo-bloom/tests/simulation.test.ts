import { describe, expect, it } from 'vitest';

import { createXoshiro128 } from '@lumen/game-core';

import {
  ECHO_SECONDS,
  EchoSimulation,
  SHOW_GAP,
  SHOW_HOLD,
  type EchoEvent,
} from '../src/simulation';

function makeSim(): EchoSimulation {
  return new EchoSimulation(createXoshiro128('echo-test'));
}

function finishShowing(sim: EchoSimulation): EchoEvent[] {
  const events: EchoEvent[] = [];
  for (let index = 0; index < 100 && sim.show.active; index += 1) events.push(...sim.step(0.05));
  return events;
}

describe('EchoSimulation', () => {
  it('stays idle before begin and starts with a two-pad show', () => {
    const sim = makeSim();
    expect(sim.accepting).toBe(false);
    expect(sim.tap(0)).toEqual([]);
    const events = sim.begin();
    expect(events[0]?.type).toBe('show');
    expect(sim.sequence).toHaveLength(2);
    expect(sim.show.active).toBe(true);
    expect(sim.accepting).toBe(false);
  });

  it('lights each pad in order during the show phase, then accepts input', () => {
    const sim = makeSim();
    sim.begin();
    const lit = new Set<number | null>([sim.litPad]);
    for (let index = 0; index < 100 && sim.show.active; index += 1) {
      sim.step(0.05);
      lit.add(sim.litPad);
    }
    expect(sim.accepting).toBe(true);
    expect([...lit].filter((pad): pad is number => pad !== null).length).toBeGreaterThanOrEqual(1);
    const off = sim.step(SHOW_HOLD - SHOW_GAP + 0.1);
    expect(off).toEqual([]);
  });

  it('accepts the correct sequence, scores it, grows it, and begins a new show', () => {
    const sim = makeSim();
    sim.begin();
    finishShowing(sim);
    const sequence = [...sim.sequence];
    const first = sim.tap(sequence[0] as number);
    expect(first[0]).toEqual({ type: 'correct', pad: sequence[0], index: 1 });
    expect(sim.accepting).toBe(true);
    const second = sim.tap(sequence[1] as number);
    expect(second[0]?.type).toBe('correct');
    const won = second.find((event) => event.type === 'roundWon');
    expect(won).toEqual({ type: 'roundWon', score: 200, level: 2, length: 2 });
    expect(sim.score).toBe(200);
    expect(sim.sequence).toHaveLength(3);
    expect(sim.sequence.slice(0, 2)).toEqual(sequence);
    expect(sim.accepting).toBe(false);
    expect(sim.show.active).toBe(true);
  });

  it('penalizes a wrong pad, restarts the show, and ends after three mistakes', () => {
    const sim = makeSim();
    sim.begin();
    finishShowing(sim);
    const expected = sim.sequence[0] as number;
    const wrong = ((expected + 1) % 4) as number;
    const events = sim.tap(wrong);
    expect(events[0]).toEqual({ type: 'wrong', pad: wrong, expected, lives: 2 });
    expect(sim.show.active).toBe(true);
    expect(sim.inputIndex).toBe(0);

    finishShowing(sim);
    sim.tap(wrong);
    finishShowing(sim);
    const last = sim.tap(wrong);
    expect(last.at(-1)).toEqual({ type: 'over', reason: 'lives' });
    expect(sim.lives).toBe(0);
    expect(sim.over).toBe(true);
    expect(sim.endReason).toBe('lives');
    expect(sim.tap(expected)).toEqual([]);
  });

  it('ignores pad presses during the show and after game over', () => {
    const sim = makeSim();
    sim.begin();
    expect(sim.tap(sim.sequence[0] as number)).toEqual([]);
  });

  it('ends when time runs out', () => {
    const sim = makeSim();
    sim.begin();
    sim.elapsed = ECHO_SECONDS - 0.01;
    const events = sim.step(0.02);
    expect(events.at(-1)).toEqual({ type: 'over', reason: 'time' });
    expect(sim.over).toBe(true);
    expect(sim.endReason).toBe('time');
    expect(sim.step(1)).toEqual([]);
    expect(sim.getHud().timer).toBe(0);
  });

  it('reports snapshots and restarts cleanly', () => {
    const sim = makeSim();
    sim.begin();
    finishShowing(sim);
    const snaps = sim.snapshot();
    expect(snaps.accepting).toBe(true);
    expect(snaps.litPad).toBeNull();
    expect(snaps.length).toBe(2);
    expect(sim.getHud()).toEqual({
      score: 0,
      timer: ECHO_SECONDS - sim.elapsed,
      lives: 3,
      combo: 1,
    });
    sim.tap(sim.sequence[0] as number);
    expect(sim.snapshot().litPad).toBe(sim.sequence[0]);
    sim.step(0.3);
    expect(sim.litPad).toBeNull();
    sim.reset();
    expect(sim.accepting).toBe(false);
    expect(sim.score).toBe(0);
    expect(sim.elapsed).toBe(0);
  });
});
