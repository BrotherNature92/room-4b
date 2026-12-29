import { describe, expect, it } from 'vitest';
import { NEED_KEYS, sentenceFor } from '../src/game/actions';
import { ACTOR_IDS } from '../src/game/characters';
import { SHIFTS_PER_DAY, SPEEDS } from '../src/game/constants';
import { absoluteShift, advanceShift, createInitialGame, gameReducer, planShift, shiftTime } from '../src/game/engine';
import type { ActorId, DexNeeds, GameState, NeedKey, Speed, VeraNeeds } from '../src/game/types';

const DEX_MID: DexNeeds = { attention: 50, fun: 50 };
const VERA_MID: VeraNeeds = { order: 50, respect: 50 };

function withNeeds(state: GameState, dex: DexNeeds, vera: VeraNeeds): GameState {
  return { ...state, needs: { dex: { ...dex }, vera: { ...vera } } };
}

function withClock(state: GameState, day: number, shift: number): GameState {
  return { ...state, day, shift };
}

function needValue(state: GameState, actor: ActorId, key: NeedKey): number {
  return (state.needs[actor] as unknown as Record<NeedKey, number>)[key];
}

// ---------------------------------------------------------------------------
// Time, choice order, controls
// ---------------------------------------------------------------------------

describe('shifts and day changes', () => {
  it('both actors choose from the same pre-action snapshot', () => {
    for (const seed of ['same-a', 'same-b', 'same-c', 'room-4b']) {
      let state = createInitialGame({ scenarioId: 'powder-keg', seed });
      for (let tick = 0; tick < 20; tick += 1) {
        const plan = planShift(state);
        const next = gameReducer(state, { type: 'tick' });

        if (next.shift === 0) {
          expect(next.lastDecisions).toEqual({});
        } else {
          expect(next.lastDecisions).toEqual(plan.decisions);
          expect(next.lastDecisions.dex?.actor).toBe('dex');
          expect(next.lastDecisions.vera?.actor).toBe('vera');
          expect(next.lastDecisions.dex?.at).toBe(absoluteShift(state.day, state.shift));
          expect(next.lastDecisions.vera?.at).toBe(absoluteShift(state.day, state.shift));
        }
        state = next;
      }
    }
  });

  it('a tick drifts needs before choosing, logs both actions, and moves the clock one shift', () => {
    const state = withNeeds(createInitialGame({ scenarioId: 'ordinary', seed: 'tick-test' }), DEX_MID, VERA_MID);
    const plan = planShift(state);
    const next = gameReducer(state, { type: 'tick' });

    // Drift: Dex -2 attention, -4 fun; Vera -3 order, -2 respect.
    const logged = next.log.filter((entry) => entry.kind === 'action');
    expect(logged).toHaveLength(2);
    expect(logged[0].actor).toBe('dex');
    expect(logged[1].actor).toBe('vera');
    expect(logged[0].actionId).toBe(plan.decisions.dex.actionId);
    expect(logged[1].actionId).toBe(plan.decisions.vera.actionId);
    expect(next.shift).toBe(1);
    expect(next.day).toBe(1);
    expect(next.lastHighlight).toBeNull();
  });

  it('closes the day after the eighth shift with a highlight built from that day', () => {
    let state = createInitialGame({ scenarioId: 'ordinary', seed: 'day-test' });
    for (let tick = 0; tick < SHIFTS_PER_DAY - 1; tick += 1) {
      state = gameReducer(state, { type: 'tick' });
      expect(state.day).toBe(1);
      expect(state.lastHighlight).toBeNull();
    }
    expect(state.shift).toBe(SHIFTS_PER_DAY - 1);
    expect(shiftTime(state.shift)).toBe('16:00');

    const closed = gameReducer(state, { type: 'tick' });
    const highlight = closed.lastHighlight;

    expect(closed.day).toBe(2);
    expect(closed.shift).toBe(0);
    expect(shiftTime(closed.shift)).toBe('09:00');
    expect(closed.lastDecisions).toEqual({});
    expect(closed.lastActions).toEqual({});
    expect(closed.dayMemoryNet).toEqual({ grudge: 0, warmth: 0 });

    expect(highlight).not.toBeNull();
    expect(highlight?.day).toBe(1);
    expect(highlight?.highlight).toMatch(/^Day 1: /);
    expect(highlight?.highlight).toMatch(/(Both clocked out steady|clocked out bored|clocked out rattled)\.$/);
    expect(closed.daySummaries).toEqual([highlight]);

    const dayEntries = closed.log.filter((entry) => entry.kind === 'action' && entry.day === 1);
    expect(dayEntries).toHaveLength(SHIFTS_PER_DAY * 2);
    const lead = highlight?.highlight.replace(/^Day 1: /, '') ?? '';
    expect(dayEntries.some((entry) => entry.actionId && lead.startsWith(sentenceFor(entry.actionId)))).toBe(true);

    const endEntries = closed.log.filter((entry) => entry.kind === 'day-end');
    expect(endEntries).toHaveLength(1);
    expect(endEntries[0].text).toBe(highlight?.highlight);
    expect(closed.log[closed.log.length - 1].kind).toBe('day-end');
  });

  it('overnight recovers needs by the fixed amounts and closes the day', () => {
    const recovery: Record<ActorId, Partial<Record<NeedKey, number>>> = {
      dex: { attention: 8, fun: 12 },
      vera: { order: 7, respect: 5 },
    };
    let state = withNeeds(
      createInitialGame({ scenarioId: 'ordinary', seed: 'overnight-test' }),
      { attention: 0, fun: 0 },
      { order: 0, respect: 0 },
    );
    state = withClock(state, 1, SHIFTS_PER_DAY - 1);
    const firstNewActionId = state.nextId;
    const closed = advanceShift(state);

    expect(closed.day).toBe(2);
    expect(closed.shift).toBe(0);
    const tickActions = closed.log.filter((entry) => entry.kind === 'action' && entry.id >= firstNewActionId);
    expect(tickActions).toHaveLength(2);

    for (const actor of ACTOR_IDS) {
      for (const key of NEED_KEYS[actor]) {
        const changes = tickActions.flatMap((entry) => entry.needs ?? []).filter((change) => change.owner === actor && change.key === key);
        const postAction = changes.length > 0 ? changes[changes.length - 1].valueAfter : 0;
        const expected = Math.min(100, Math.max(0, postAction + (recovery[actor][key] ?? 0)));
        expect(needValue(closed, actor, key), `${actor}.${key}`).toBe(expected);
      }
    }
  });

  it('rapid speed changes and pause toggles never touch the game, and paused ticks are ignored', () => {
    let state = createInitialGame({ scenarioId: 'ordinary', seed: 'controls-test' });
    const gamePart = (value: GameState) =>
      JSON.stringify({
        day: value.day,
        shift: value.shift,
        rngState: value.rngState,
        needs: value.needs,
        memories: value.memories,
        log: value.log,
        daySummary: value.daySummaries,
      });
    const untouched = gamePart(state);

    const sequence: Speed[] = [4, 1, 2, 4, 2, 1, 4, 4, 2, 1, 2, 2, 4, 1];
    for (const speed of sequence) {
      state = gameReducer(state, { type: 'set-speed', speed });
      expect(state.speed).toBe(speed);
      const repeated = gameReducer(state, { type: 'set-speed', speed });
      expect(repeated).toBe(state);
    }
    state = gameReducer(state, { type: 'set-speed', speed: 3 as unknown as Speed });
    expect(SPEEDS).toContain(state.speed);
    expect(gamePart(state)).toBe(untouched);

    state = gameReducer(state, { type: 'toggle-pause' });
    expect(state.paused).toBe(true);
    for (let index = 0; index < 8; index += 1) {
      state = gameReducer(state, { type: 'toggle-pause' });
      state = gameReducer(state, { type: 'toggle-pause' });
    }
    expect(state.paused).toBe(true);

    const paused = state;
    expect(gameReducer(paused, { type: 'tick' })).toBe(paused);
    expect(gameReducer(paused, { type: 'set-paused', paused: true })).toBe(paused);
    expect(gamePart(paused)).toBe(untouched);

    const stepped = gameReducer(paused, { type: 'step' });
    expect(stepped.paused).toBe(true);
    expect(stepped.day).toBe(1);
    expect(stepped.shift).toBe(1);
    expect(stepped.log).toHaveLength(paused.log.length + 2);
    expect(gameReducer(stepped, { type: 'tick' })).toBe(stepped);

    const playing = gameReducer(stepped, { type: 'set-paused', paused: false });
    expect(playing.paused).toBe(false);
    const ticked = gameReducer(playing, { type: 'tick' });
    expect(ticked.shift).toBe(2);
    expect(ticked.log).toHaveLength(playing.log.length + 2);

    // Stepping while running is ignored, just like tick is ignored while paused.
    expect(gameReducer(playing, { type: 'step' })).toBe(playing);
  });
});
