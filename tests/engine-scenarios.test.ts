import { describe, expect, it } from 'vitest';
import { ACTIONS, sentenceFor } from '../src/game/actions';
import { ACTOR_IDS, actorName } from '../src/game/characters';
import { createInitialGame, gameReducer, getMoods, performAction } from '../src/game/engine';
import { SCENARIOS } from '../src/game/scenarios';
import type { ActorId, DexNeeds, GameState, VeraNeeds } from '../src/game/types';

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

describe('scenarios, reset, and names', () => {
  it('each scenario sets its own needs, memories, and opening line', () => {
    for (const scenario of SCENARIOS) {
      const state = createInitialGame({ scenarioId: scenario.id, seed: 'scenario-test' });
      expect(state.scenarioId).toBe(scenario.id);
      expect(state.needs.dex).toEqual(scenario.needs.dex);
      expect(state.needs.vera).toEqual(scenario.needs.vera);
      expect(state.memories.dex.grudge).toBe(scenario.memories.dex.grudge);
      expect(state.memories.dex.warmth).toBe(scenario.memories.dex.warmth);
      expect(state.memories.vera.grudge).toBe(scenario.memories.vera.grudge);
      expect(state.memories.vera.warmth).toBe(scenario.memories.vera.warmth);
      expect(state.log[0].text).toContain('boss chair is empty');
      expect(state.log[0].text).toContain(actorName('dex'));
      expect(state.log[0].text).toContain(actorName('vera'));
    }
  });

  it('reset mid-day returns the exact start of the current scenario and seed', () => {
    for (const ticks of [3, 11]) {
      let state = createInitialGame({ scenarioId: 'powder-keg', seed: 'keep-this-seed' });
      state = runTicks(state, ticks);
      state = gameReducer(state, { type: 'set-speed', speed: 4 });
      state = gameReducer(state, { type: 'toggle-pause' });
      expect(state.day >= 2 || state.shift > 0).toBe(true);
      expect(state.paused).toBe(true);

      const reset = gameReducer(state, { type: 'reset' });
      const expected = createInitialGame({ scenarioId: 'powder-keg', seed: 'keep-this-seed' });

      expect(reset).toEqual(expected);
      expect(reset.day).toBe(1);
      expect(reset.shift).toBe(0);
      expect(reset.paused).toBe(false);
      expect(reset.speed).toBe(1);
      expect(reset.lastHighlight).toBeNull();
      expect(reset.log).toHaveLength(1);
    }
  });

  it('new run uses the selected scenario and trimmed seed, and starts clean', () => {
    const played = runTicks(createInitialGame({ scenarioId: 'ordinary', seed: 'old' }), 13);
    const fresh = gameReducer(played, { type: 'new-game', scenarioId: 'powder-keg', seed: '  next-seed  ' });

    expect(fresh.scenarioId).toBe('powder-keg');
    expect(fresh.seed).toBe('next-seed');
    expect(fresh.day).toBe(1);
    expect(fresh.shift).toBe(0);
    expect(fresh.paused).toBe(false);
    expect(fresh.speed).toBe(1);
    expect(fresh.lastHighlight).toBeNull();
    expect(fresh.log).toHaveLength(1);
    expect(fresh.log[0].text).toContain(actorName('vera'));
    expect(fresh).toEqual(createInitialGame({ scenarioId: 'powder-keg', seed: 'next-seed' }));
  });

  it('names, roles, and sentences come from the character config', () => {
    for (const actor of ACTOR_IDS) {
      const ownActions = ACTIONS.filter((action) => action.actor === actor);
      for (const action of ownActions) {
        expect(sentenceFor(action.id).startsWith(actorName(actor))).toBe(true);
      }
    }
    const state = createInitialGame({ seed: 'names-test' });
    expect(state.log[0].text).toContain(actorName('dex'));
    expect(state.log[0].text).toContain(actorName('vera'));
  });

  it('moods stay short and respond to needs, memory, and the last action', () => {
    let state = withNeeds(createInitialGame({ seed: 'moods-test' }), { attention: 10, fun: 10 }, { order: 10, respect: 10 });
    state = withMemory(state, 'dex', 3, 0);
    state = withMemory(state, 'vera', 3, 0);
    state = performAction(state, 'dex', 'dex-mug');
    state = performAction(state, 'vera', 'vera-complaint');

    expect(getMoods(state, 'dex')).toEqual(['Bored', 'Restless', 'Miffed']);
    expect(getMoods(state, 'vera')).toEqual(['Rattled', 'Disrespected', 'Relieved']);

    const content = withNeeds(createInitialGame({ seed: 'moods-content' }), { attention: 80, fun: 80 }, { order: 80, respect: 80 });
    expect(getMoods(content, 'dex')).toEqual(['Content']);
    expect(getMoods(content, 'vera')).toEqual(['Composed']);

    // A seeded warm memory gives both a Warmed reaction before anyone moves.
    const fresh = createInitialGame({ scenarioId: 'fresh-start', seed: 'moods-fresh' });
    expect(getMoods(fresh, 'dex')).toEqual(['Warmed']);
    expect(getMoods(fresh, 'vera')).toEqual(['Warmed']);

    // Taking an action gives the other person a reaction tag.
    const afterPrank = performAction(content, 'dex', 'dex-mug');
    expect(getMoods(afterPrank, 'dex')).toEqual(['Smug']);
    expect(getMoods(afterPrank, 'vera')).toEqual(['Miffed']);
    const afterFavor = performAction(content, 'vera', 'vera-favor');
    expect(getMoods(afterFavor, 'dex')).toEqual(['Warmed']);
    for (const actor of ACTOR_IDS) {
      expect(getMoods(afterPrank, actor).length).toBeGreaterThanOrEqual(1);
      expect(getMoods(afterPrank, actor).length).toBeLessThanOrEqual(3);
    }
  });
});
