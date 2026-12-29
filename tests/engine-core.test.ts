import { describe, expect, it } from 'vitest';
import { ACTIONS, ACTION_BY_ID, NEED_KEYS, sentenceFor } from '../src/game/actions';
import { actorName, otherActor } from '../src/game/characters';
import { JITTER_MAX } from '../src/game/constants';
import { chooseAction, createInitialGame, getEligibleActions, getLayoffShiftsLeft, getMoods, hashSeed, latestEvent, performAction, planShift, scoreAction, shiftTime } from '../src/game/engine';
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

function withClock(state: GameState, day: number, shift: number): GameState {
  return { ...state, day, shift };
}

function needValue(state: GameState, actor: ActorId, key: NeedKey): number {
  return (state.needs[actor] as unknown as Record<NeedKey, number>)[key];
}

function isPrank(actionId: string): boolean {
  return ACTION_BY_ID[actionId as keyof typeof ACTION_BY_ID].kind === 'prank';
}

// ---------------------------------------------------------------------------
// Actions and the heart of the slice
// ---------------------------------------------------------------------------

describe('the slice starts ready to play', () => {
  it('starts on Day 1 at 09:00, running at 1x, with an opening log line and no boss', () => {
    const state = createInitialGame({ scenarioId: 'ordinary', seed: 'start-test' });

    expect(state.day).toBe(1);
    expect(state.shift).toBe(0);
    expect(shiftTime(state.shift)).toBe('09:00');
    expect(state.paused).toBe(false);
    expect(state.speed).toBe(1);
    expect(state.lastHighlight).toBeNull();
    expect(state.lastDecisions).toEqual({});
    expect(state.log).toHaveLength(1);
    expect(state.log[0].kind).toBe('system');
    expect(state.log[0].text).toContain('boss chair is empty');
    expect(state.log[0].text).toContain(actorName('dex'));
    expect(state.log[0].text).toContain(actorName('vera'));
    expect(state.dayMemoryNet).toEqual({ grudge: 0, warmth: 0 });
  });

  it('does not name or model a boss beyond the empty chair', () => {
    const state = createInitialGame({ scenarioId: 'ordinary', seed: 'boss-test' });
    const everything = JSON.stringify(state);

    expect(everything.toLowerCase()).not.toContain('michael');
    expect(everything.toLowerCase()).not.toContain('dwight');
    expect(everything.toLowerCase()).not.toContain('jim');
    expect(everything).toContain('boss chair is empty');
  });
});

describe('every action matters', () => {
  it('changes the actor needs, the other needs, and the other memory, and writes a log line', () => {
    let base = withNeeds(createInitialGame({ scenarioId: 'ordinary', seed: 'actions-test' }), DEX_MID, VERA_MID);
    base = withMemory(base, 'dex', 2, 2);
    base = withMemory(base, 'vera', 2, 2);

    for (const action of ACTIONS) {
      const next = performAction(base, action.actor, action.id);
      const actor = action.actor;
      const other = otherActor(actor);

      const actorChanged = NEED_KEYS[actor].some((key) => needValue(next, actor, key) !== needValue(base, actor, key));
      const otherChanged = NEED_KEYS[other].some((key) => needValue(next, other, key) !== needValue(base, other, key));

      expect(actorChanged, `${action.id} should change ${actor}'s needs`).toBe(true);
      expect(otherChanged, `${action.id} should change ${other}'s needs`).toBe(true);

      const before = base.memories[other];
      const after = next.memories[other];
      const memoryChanged = after.grudge !== before.grudge || after.warmth !== before.warmth;
      expect(memoryChanged, `${action.id} should change ${other}'s memory of ${actor}`).toBe(true);

      // The memory event also gives the other person a fresh reaction mood.
      expect(
        getMoods(next, other),
        `${action.id} should change ${other}'s mood`,
      ).not.toEqual(getMoods(base, other));

      const entry = next.log[next.log.length - 1];
      expect(entry.kind).toBe('action');
      expect(entry.actor).toBe(actor);
      expect(entry.actionId).toBe(action.id);
      expect(entry.text.startsWith(sentenceFor(action.id))).toBe(true);
      expect(entry.needs?.length ?? 0).toBeGreaterThan(0);
      expect(entry.memories?.length ?? 0).toBeGreaterThan(0);
      expect(entry.impact ?? 0).toBeGreaterThan(0);
    }
  });

  it('writes the plain example log format and leaves out zero memory changes', () => {
    const base = withNeeds(createInitialGame({ scenarioId: 'ordinary', seed: 'log-test' }), DEX_MID, VERA_MID);
    const next = performAction(base, 'dex', 'dex-mug');
    const entry = next.log[next.log.length - 1];

    expect(entry.text).toBe(
      "Dex moved Vera's mug to the far corner of her desk. Vera's order -8, respect -2; Dex's attention +8, fun +18. Vera's grudge +1.",
    );
    expect(entry.text).not.toContain('stays at 0');
    expect(next.memories.vera.grudge).toBe(1);
    expect(next.memories.vera.warmth).toBe(0);
  });

  it('every action has a finite score with a full breakdown', () => {
    for (const needs of [
      { dex: { attention: 0, fun: 0 }, vera: { order: 0, respect: 0 } },
      { dex: { attention: 100, fun: 100 }, vera: { order: 100, respect: 100 } },
      { dex: DEX_MID, vera: VERA_MID },
    ]) {
      const state = withNeeds(withMemory(createInitialGame({ seed: 'score-test' }), 'dex', 3, 2), needs.dex, needs.vera);
      for (const action of ACTIONS) {
        if (action.actor === 'vera') {
          state.memories.vera = { ...state.memories.vera, grudge: 3, warmth: 2 };
        }
        const scored = scoreAction(state, action, JITTER_MAX);
        expect(Number.isFinite(scored.score)).toBe(true);
        const reasonSum = scored.reasons.reduce((sum, reason) => sum + reason.value, 0);
        expect(reasonSum).toBeCloseTo(scored.score, 10);
        expect(scored.reasons.some((reason) => reason.kind === 'base')).toBe(true);
      }
    }
  });
});

describe('memory steers the next choice', () => {
  it('grudge makes Vera file complaints: no complaint at grudge 0, always a complaint at grudge 5', () => {
    const base = withNeeds(createInitialGame({ scenarioId: 'ordinary', seed: 'grudge-test' }), DEX_MID, {
      order: 80,
      respect: 75,
    });
    const calm = withMemory(base, 'vera', 0, 0, []);
    const sore = withMemory(base, 'vera', 5, 0, []);
    const complaint = ACTION_BY_ID['vera-complaint'];

    // The same complaint is worth a lot more to a grudge-holder.
    expect(scoreAction(sore, complaint).score - scoreAction(calm, complaint).score).toBeGreaterThan(35);
    expect(scoreAction(sore, complaint).reasons.some((reason) => reason.kind === 'memory' && reason.value === 40)).toBe(true);

    for (let index = 0; index < 16; index += 1) {
      const rng = hashSeed(`grudge-seed-${index}`);
      const calmDecision = chooseAction(calm, 'vera', rng).decision;
      const soreDecision = chooseAction(sore, 'vera', rng).decision;

      expect(calmDecision.actionId).not.toBe('vera-complaint');
      expect(soreDecision.actionId).toBe('vera-complaint');
      expect(soreDecision.score - calmDecision.score).toBeGreaterThan(15);
      expect(soreDecision.reasons.some((reason) => reason.kind === 'memory' && reason.value > 0)).toBe(true);
    }
  });

  it('a complaint vents Vera grudge while raising Dex grudge, and the log shows both', () => {
    let state = withNeeds(createInitialGame({ seed: 'vent-test' }), DEX_MID, VERA_MID);
    state = withMemory(state, 'vera', 3, 1);
    state = withMemory(state, 'dex', 1, 2);

    const next = performAction(state, 'vera', 'vera-complaint');
    const text = next.log[next.log.length - 1].text;

    expect(next.memories.vera.grudge).toBe(1);
    expect(next.memories.dex.grudge).toBe(2);
    expect(next.memories.dex.warmth).toBe(1);
    expect(text).toContain("Dex's grudge +1, warmth -1");
    expect(text).toContain("Vera's grudge -2");
    expect(next.memories.vera.events.some((event) => event.actionId === 'vera-complaint' && event.grudge === -2)).toBe(true);
    expect(next.memories.dex.events.some((event) => event.actionId === 'vera-complaint' && event.grudge === 1)).toBe(true);
  });

  it('warmth makes Dex lay off pranks for two shifts, then frees him', () => {
    const base = withNeeds(createInitialGame({ scenarioId: 'ordinary', seed: 'layoff-test' }), DEX_MID, VERA_MID);
    const afterFavor = performAction(base, 'vera', 'vera-favor');
    expect(latestEvent(afterFavor.memories.dex)?.warmthIntent).toBe(2);
    expect(afterFavor.memories.dex.warmth).toBe(2);

    // The favor landed in the current shift. Look at the next two shifts.
    const nextShift = withClock(afterFavor, 1, 1);
    const secondShift = withClock(afterFavor, 1, 2);
    const thirdShift = withClock(afterFavor, 1, 3);

    expect(getLayoffShiftsLeft(nextShift)).toBe(2);
    expect(getLayoffShiftsLeft(secondShift)).toBe(1);
    expect(getLayoffShiftsLeft(thirdShift)).toBe(0);

    for (const state of [nextShift, secondShift]) {
      expect(getEligibleActions(state, 'dex').some((action) => action.kind === 'prank')).toBe(false);
      const pranks = ACTIONS.filter((action) => action.actor === 'dex' && action.kind === 'prank');
      for (const prank of pranks) {
        expect(scoreAction(state, prank).reasons.some((reason) => /prank/i.test(reason.label))).toBe(false);
      }
      for (let index = 0; index < 12; index += 1) {
        const plan = planShift({ ...state, rngState: hashSeed(`layoff-seed-${index}`) });
        expect(isPrank(plan.decisions.dex.actionId), `seed ${index} should not prank while laying off`).toBe(false);
        expect(plan.decisions.dex.layoffShiftsLeft).toBe(getLayoffShiftsLeft(state));
      }
    }

    // Once the two shifts are over, a bored Dex with a grudge goes back to pranks.
    const ready = withNeeds(
      withMemory(thirdShift, 'dex', 2, 0),
      { attention: 0, fun: 0 },
      VERA_MID,
    );
    expect(getLayoffShiftsLeft(ready)).toBe(0);
    expect(getEligibleActions(ready, 'dex').some((action) => action.kind === 'prank')).toBe(true);
    for (let index = 0; index < 12; index += 1) {
      const plan = planShift({ ...ready, rngState: hashSeed(`free-seed-${index}`) });
      expect(isPrank(plan.decisions.dex.actionId), `seed ${index} should be free to prank again`).toBe(true);
    }
  });

  it('a cold act from Vera ends the warmth layoff early', () => {
    const base = withNeeds(createInitialGame({ seed: 'cold-test' }), DEX_MID, VERA_MID);
    const afterFavor = performAction(base, 'vera', 'vera-favor');
    const afterGlare = performAction(afterFavor, 'vera', 'vera-glare');
    const nextShift = withClock(afterGlare, 1, 1);

    expect(latestEvent(nextShift.memories.dex)?.actionId).toBe('vera-glare');
    expect(getLayoffShiftsLeft(nextShift)).toBe(0);
    expect(getEligibleActions(nextShift, 'dex').some((action) => action.kind === 'prank')).toBe(true);
  });

  it('the Fresh Start scenario begins with a two-shift layoff for Dex', () => {
    const fresh = createInitialGame({ scenarioId: 'fresh-start', seed: 'fresh-test' });

    expect(getLayoffShiftsLeft(fresh)).toBe(2);
    for (let index = 0; index < 8; index += 1) {
      const plan = planShift({ ...fresh, rngState: hashSeed(`fresh-seed-${index}`) });
      expect(isPrank(plan.decisions.dex.actionId)).toBe(false);
      expect(plan.decisions.dex.layoffShiftsLeft).toBe(2);
    }
  });
});
