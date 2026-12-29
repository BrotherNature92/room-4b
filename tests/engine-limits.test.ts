import { describe, expect, it } from 'vitest';
import { NEED_KEYS } from '../src/game/actions';
import { ACTOR_IDS } from '../src/game/characters';
import { DAY_SUMMARY_LIMIT, LOG_LIMIT, MEMORY_EVENT_LIMIT, SHIFTS_PER_DAY } from '../src/game/constants';
import { absoluteShift, createInitialGame, gameReducer, hashSeed, performAction } from '../src/game/engine';
import { SCENARIOS } from '../src/game/scenarios';
import type { ActorId, DexNeeds, GameState, NeedKey, VeraNeeds } from '../src/game/types';

const DEX_MID: DexNeeds = { attention: 50, fun: 50 };
const VERA_MID: VeraNeeds = { order: 50, respect: 50 };

function withNeeds(state: GameState, dex: DexNeeds, vera: VeraNeeds): GameState {
  return { ...state, needs: { dex: { ...dex }, vera: { ...vera } } };
}

function withMemory(
  state: GameState,
  owner: ActorId,
  grudge: number,
  warmth: number,
  events = state.memories[owner].events,
): GameState {
  return {
    ...state,
    memories: {
      ...state.memories,
      [owner]: { ...state.memories[owner], grudge, warmth, events },
    },
  };
}

function runTicks(state: GameState, count: number): GameState {
  let next = state;
  for (let index = 0; index < count; index += 1) {
    next = gameReducer(next, { type: 'tick' });
  }
  return next;
}

function needValue(state: GameState, actor: ActorId, key: NeedKey): number {
  return (state.needs[actor] as unknown as Record<NeedKey, number>)[key];
}

describe('limits and caps hold', () => {
  it('extreme needs at 0 and at 100 stay in bounds, do not crash, and log limit lines', () => {
    const zeroState = withNeeds(
      createInitialGame({ scenarioId: 'ordinary', seed: 'limits-zero' }),
      { attention: 0, fun: 0 },
      { order: 0, respect: 0 },
    );
    const highState = withNeeds(
      createInitialGame({ scenarioId: 'ordinary', seed: 'limits-high' }),
      { attention: 100, fun: 100 },
      { order: 100, respect: 100 },
    );

    for (const [label, start] of [
      ['zero', zeroState],
      ['high', highState],
    ] as const) {
      for (const seed of ['a', 'b', 'c']) {
        let state = { ...start, seed: `${label}-${seed}`, rngState: hashSeed(`${label}-${seed}`) };
        for (let tick = 0; tick < 40; tick += 1) {
          state = gameReducer(state, { type: 'tick' });
          for (const actor of ACTOR_IDS) {
            for (const key of NEED_KEYS[actor]) {
              const value = needValue(state, actor, key);
              expect(Number.isFinite(value)).toBe(true);
              expect(Number.isInteger(value)).toBe(true);
              expect(value).toBeGreaterThanOrEqual(0);
              expect(value).toBeLessThanOrEqual(100);
            }
          }
        }
        if (label === 'zero') {
          expect(state.log.some((entry) => entry.text.includes('stays at 0 (limit)'))).toBe(true);
        } else {
          expect(state.log.some((entry) => entry.text.includes('stays at 100 (limit)'))).toBe(true);
        }
      }
    }
  });

  it('grudge and warmth stay within 0..5, logs record only real changes, and events cap at 20', () => {
    let base = withNeeds(createInitialGame({ scenarioId: 'ordinary', seed: 'caps-test' }), DEX_MID, VERA_MID);

    // Pushing grudge up and warmth down at the caps.
    let sore = base;
    for (let index = 0; index < 25; index += 1) {
      sore = performAction(sore, 'dex', 'dex-label');
    }
    expect(sore.memories.vera.grudge).toBe(5);
    expect(sore.memories.vera.warmth).toBe(0);
    const soreLast = sore.log[sore.log.length - 1];
    expect(soreLast.text).not.toContain('grudge +');
    expect(soreLast.text).not.toContain('warmth');
    expect(soreLast.memories?.every((change) => change.grudge === 0 && change.warmth === 0)).toBe(true);
    expect(sore.memories.vera.events).toHaveLength(MEMORY_EVENT_LIMIT);

    // Pushing warmth up and grudge down at the caps.
    let warm = withNeeds(base, { attention: 10, fun: 10 }, { order: 10, respect: 10 });
    for (let index = 0; index < 9; index += 1) {
      warm = performAction(warm, 'dex', 'dex-favor');
      for (const actor of ACTOR_IDS) {
        const memory = warm.memories[actor];
        expect(memory.grudge).toBeGreaterThanOrEqual(0);
        expect(memory.grudge).toBeLessThanOrEqual(5);
        expect(memory.warmth).toBeGreaterThanOrEqual(0);
        expect(memory.warmth).toBeLessThanOrEqual(5);
      }
    }
    expect(warm.memories.vera.warmth).toBe(5);
    expect(warm.memories.vera.grudge).toBe(0);
    const warmLast = warm.log[warm.log.length - 1];
    expect(warmLast.text).not.toContain('warmth +');
    expect(warmLast.text).not.toContain('grudge');
    expect(warmLast.memories?.every((change) => change.grudge === 0 && change.warmth === 0)).toBe(true);

    // A complaint vents down to 0 but never below it.
    let venting = withMemory(base, 'vera', 1, 0);
    for (let index = 0; index < 4; index += 1) {
      venting = performAction(venting, 'vera', 'vera-complaint');
      expect(venting.memories.vera.grudge).toBeGreaterThanOrEqual(0);
      expect(venting.memories.dex.grudge).toBeLessThanOrEqual(5);
    }
    expect(venting.memories.dex.grudge).toBe(4);
    expect(base.memories.dex.grudge).toBe(0);
  });

  it('a long run stays in bounds without drift, crashes, or duplicate ids', () => {
    const totalDays = 120;
    const fail = (message: string): never => {
      throw new Error(message);
    };

    for (const scenario of SCENARIOS) {
      let state = createInitialGame({ scenarioId: scenario.id, seed: 'long-run-42' });
      let ticks = 0;

      for (let day = 1; day <= totalDays; day += 1) {
        for (let step = 0; step < SHIFTS_PER_DAY; step += 1) {
          state = gameReducer(state, { type: 'tick' });
          ticks += 1;

          const expectedDay = Math.floor(ticks / SHIFTS_PER_DAY) + 1;
          const expectedShift = ticks % SHIFTS_PER_DAY;
          if (state.day !== expectedDay || state.shift !== expectedShift) {
            fail(`${scenario.id}: clock drift at tick ${ticks}: day ${state.day}, shift ${state.shift}`);
          }

          for (const actor of ACTOR_IDS) {
            for (const key of NEED_KEYS[actor]) {
              const value = needValue(state, actor, key);
              if (!Number.isInteger(value) || value < 0 || value > 100) {
                fail(`${scenario.id}: ${actor}.${key} drifted to ${value} at tick ${ticks}`);
              }
            }
            const memory = state.memories[actor];
            if (!Number.isInteger(memory.grudge) || memory.grudge < 0 || memory.grudge > 5) {
              fail(`${scenario.id}: ${actor} grudge drifted to ${memory.grudge} at tick ${ticks}`);
            }
            if (!Number.isInteger(memory.warmth) || memory.warmth < 0 || memory.warmth > 5) {
              fail(`${scenario.id}: ${actor} warmth drifted to ${memory.warmth} at tick ${ticks}`);
            }
            if (memory.events.length > MEMORY_EVENT_LIMIT) {
              fail(`${scenario.id}: ${actor} kept ${memory.events.length} memory events at tick ${ticks}`);
            }
            for (const event of memory.events) {
              if (!Number.isFinite(event.grudge) || !Number.isFinite(event.warmth) || event.at > absoluteShift(state.day, state.shift)) {
                fail(`${scenario.id}: invalid memory event at tick ${ticks}`);
              }
            }
          }

          if (!Number.isFinite(state.rngState)) fail(`${scenario.id}: RNG state is not finite at tick ${ticks}`);
          if (state.log.length === 0 || state.log.length > LOG_LIMIT) {
            fail(`${scenario.id}: log length ${state.log.length} at tick ${ticks}`);
          }
          if (state.daySummaries.length > DAY_SUMMARY_LIMIT) {
            fail(`${scenario.id}: too many day summaries at tick ${ticks}`);
          }

          if (state.shift === 0) {
            // End of a day: check the structural invariants that only apply at a boundary.
            if (state.lastHighlight === null || state.lastHighlight.day !== state.day - 1) {
              fail(`${scenario.id}: missing highlight for day ${state.day - 1} at tick ${ticks}`);
            }
            const latestSummary = state.daySummaries[state.daySummaries.length - 1];
            if (!latestSummary || latestSummary.day !== state.day - 1 || latestSummary.highlight !== state.lastHighlight?.highlight) {
              fail(`${scenario.id}: latest summary does not match the highlight at tick ${ticks}`);
            }
            if (state.dayMemoryNet.grudge !== 0 || state.dayMemoryNet.warmth !== 0) {
              fail(`${scenario.id}: day memory ledger did not reset at tick ${ticks}`);
            }
            if (Object.keys(state.lastDecisions).length !== 0 || Object.keys(state.lastActions).length !== 0) {
              fail(`${scenario.id}: decisions or actions leaked into the new day at tick ${ticks}`);
            }
            if (state.log[state.log.length - 1].kind !== 'day-end') {
              fail(`${scenario.id}: log does not end with a day highlight at tick ${ticks}`);
            }
            let previousId = 0;
            for (const entry of state.log) {
              if (entry.id <= previousId) fail(`${scenario.id}: log ids out of order at tick ${ticks}`);
              if (entry.text.length === 0) fail(`${scenario.id}: empty log text at tick ${ticks}`);
              previousId = entry.id;
            }
            if (state.nextId <= previousId) fail(`${scenario.id}: nextId did not advance at tick ${ticks}`);
            if (!/^Day \d+: /.test(state.lastHighlight?.highlight ?? '')) {
              fail(`${scenario.id}: highlight has no day lead at tick ${ticks}`);
            }
          } else {
            const dex = state.lastDecisions.dex;
            const vera = state.lastDecisions.vera;
            if (!dex || !vera) {
              throw new Error(`${scenario.id}: missing a decision at tick ${ticks}`);
            }
            if (dex.actor !== 'dex' || vera.actor !== 'vera') fail(`${scenario.id}: wrong actor on a decision at tick ${ticks}`);
            if (dex.day !== state.day || dex.shift !== state.shift - 1 || vera.shift !== state.shift - 1) {
              fail(`${scenario.id}: decision clock does not match the shift at tick ${ticks}`);
            }
            if (!Number.isFinite(dex.score) || !Number.isFinite(vera.score)) {
              fail(`${scenario.id}: non-finite decision score at tick ${ticks}`);
            }
            if (dex.actionId !== state.lastActions.dex || vera.actionId !== state.lastActions.vera) {
              fail(`${scenario.id}: last action does not match the decision at tick ${ticks}`);
            }
            if (state.dayMemoryNet.grudge < -2 * SHIFTS_PER_DAY || state.dayMemoryNet.grudge > 3 * SHIFTS_PER_DAY * 4) {
              fail(`${scenario.id}: day grudge ledger out of range at tick ${ticks}`);
            }
            if (state.dayMemoryNet.warmth < -2 * SHIFTS_PER_DAY || state.dayMemoryNet.warmth > 2 * SHIFTS_PER_DAY * 4) {
              fail(`${scenario.id}: day warmth ledger out of range at tick ${ticks}`);
            }
          }
        }
      }

      expect(state.day).toBe(totalDays + 1);
      expect(state.shift).toBe(0);
      expect(state.daySummaries).toHaveLength(DAY_SUMMARY_LIMIT);
      expect(state.log).toHaveLength(LOG_LIMIT);
      expect(state.lastHighlight?.day).toBe(totalDays);
    }
  }, 15000);

  it('is deterministic: same scenario and seed replay to the exact same 40-day state', () => {
    const a = runTicks(createInitialGame({ scenarioId: 'powder-keg', seed: 'replay-me' }), 40 * SHIFTS_PER_DAY);
    const b = runTicks(createInitialGame({ scenarioId: 'powder-keg', seed: 'replay-me' }), 40 * SHIFTS_PER_DAY);
    const c = runTicks(createInitialGame({ scenarioId: 'powder-keg', seed: 'something-else' }), 40 * SHIFTS_PER_DAY);

    expect(a).toEqual(b);
    expect(a.day).toBe(41);
    expect(JSON.stringify(a)).not.toBe(JSON.stringify(c));
  });

  it('the two loops keep producing a varied mix of actions over 30 days', () => {
    for (const scenario of SCENARIOS) {
      const state = runTicks(createInitialGame({ scenarioId: scenario.id, seed: 'room-4b' }), 30 * SHIFTS_PER_DAY);
      const actions = state.log.filter((entry) => entry.kind === 'action');
      expect(actions).toHaveLength(30 * SHIFTS_PER_DAY * 2);

      const counts = new Map<string, number>();
      for (const entry of actions) {
        if (entry.actionId) counts.set(entry.actionId, (counts.get(entry.actionId) ?? 0) + 1);
      }
      const sorted = [...counts.entries()].sort((left, right) => right[1] - left[1]);
      const topShare = (sorted[0]?.[1] ?? 0) / actions.length;

      expect(counts.size, `${scenario.id} distinct actions`).toBeGreaterThanOrEqual(5);
      expect(topShare, `${scenario.id} top action share`).toBeLessThan(0.6);

      for (const actor of ACTOR_IDS) {
        const actorActions = actions.filter((entry) => entry.actor === actor);
        const actorKinds = new Set(actorActions.map((entry) => entry.actionId));
        expect(actorKinds.size, `${scenario.id} ${actor} variety`).toBeGreaterThanOrEqual(3);
      }
    }
  });
});
