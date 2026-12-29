import { describe, expect, it } from 'vitest';
import { DEFAULT_SCENARIO, DEFAULT_SEED, SAVE_KEY, SAVE_VERSION } from '../src/game/constants';
import { createInitialGame, gameReducer } from '../src/game/engine';
import {
  loadGame,
  restoreOrCreate,
  saveGame,
  type StorageLike,
} from '../src/game/persistence';
import type { GameState } from '../src/game/types';

class MemoryStorage implements StorageLike {
  public readonly data = new Map<string, string>();
  public throwOnSet = false;

  getItem(key: string): string | null {
    return this.data.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    if (this.throwOnSet) throw new Error('Quota exceeded');
    this.data.set(key, value);
  }
}

function runTicks(state: GameState, count: number): GameState {
  let next = state;
  for (let index = 0; index < count; index += 1) {
    next = gameReducer(next, { type: 'tick' });
  }
  return next;
}

describe('saving and reloading', () => {
  it('reload restores the exact state, including clock, highlight, pause, and RNG', () => {
    let state = createInitialGame({ scenarioId: 'powder-keg', seed: 'reload-seed' });
    state = runTicks(state, 20); // Day 3, shift 4, with a highlight and two days of history
    state = gameReducer(state, { type: 'set-speed', speed: 4 });
    state = gameReducer(state, { type: 'toggle-pause' });

    const storage = new MemoryStorage();
    saveGame(storage, state);
    expect(storage.getItem(SAVE_KEY)).not.toBeNull();

    const loaded = loadGame(storage);
    expect(loaded).not.toBeNull();
    expect(loaded).toEqual(state);
    expect(loaded?.paused).toBe(true);
    expect(loaded?.speed).toBe(4);
    expect(loaded?.day).toBe(3);
    expect(loaded?.shift).toBe(4);
    expect(loaded?.lastHighlight?.day).toBe(2);
    expect(loaded?.daySummaries).toHaveLength(2);
    expect(loaded?.log.length).toBe(state.log.length);
    expect(loaded?.rngState).toBe(state.rngState);
  });

  it('a reloaded run continues with the same RNG sequence and the exact same future', () => {
    let original = createInitialGame({ scenarioId: 'ordinary', seed: 'continue-seed' });
    original = runTicks(original, 13);

    const storage = new MemoryStorage();
    saveGame(storage, original);
    let reloaded = loadGame(storage);
    expect(reloaded).not.toBeNull();
    if (!reloaded) throw new Error('Expected a saved state');

    for (let tick = 0; tick < 80; tick += 1) {
      original = gameReducer(original, { type: 'tick' });
      reloaded = gameReducer(reloaded, { type: 'tick' });
      expect(reloaded).toEqual(original);
    }
    // 13 ticks in, plus 80 ticks, is 93 ticks: Day 12, shift 5.
    expect(reloaded.day).toBe(12);
    expect(reloaded.shift).toBe(5);
  });

  it('restoreOrCreate loads a valid save instead of starting over', () => {
    const storage = new MemoryStorage();
    const saved = runTicks(createInitialGame({ scenarioId: 'fresh-start', seed: 'saved-run' }), 9);
    saveGame(storage, saved);

    const restored = restoreOrCreate(storage);
    expect(restored).toEqual(saved);
  });

  it('a missing save starts a fresh Ordinary Tuesday with the default seed', () => {
    const fresh = restoreOrCreate(new MemoryStorage());
    expect(fresh).toEqual(createInitialGame({ scenarioId: DEFAULT_SCENARIO, seed: DEFAULT_SEED }));
    expect(fresh.day).toBe(1);
    expect(fresh.shift).toBe(0);
    expect(fresh.log).toHaveLength(1);
    expect(loadGame(new MemoryStorage())).toBeNull();
  });
});

describe('bad saves fall back safely', () => {
  const valid = runTicks(createInitialGame({ scenarioId: 'ordinary', seed: 'valid-save' }), 10);
  const variants: Array<[string, unknown]> = [
    ['wrong version', { ...valid, version: SAVE_VERSION + 1 }],
    ['unknown scenario', { ...valid, scenarioId: 'mars-colony' }],
    ['empty seed', { ...valid, seed: '' }],
    ['bad day', { ...valid, day: 0 }],
    ['bad shift', { ...valid, shift: 99 }],
    ['bad speed', { ...valid, speed: 3 }],
    ['non-boolean pause', { ...valid, paused: 'yes' }],
    ['need above max', { ...valid, needs: { ...valid.needs, dex: { attention: 140, fun: 50 } } }],
    ['need is text', { ...valid, needs: { ...valid.needs, vera: { order: 'lots', respect: 50 } } }],
    ['grudge above cap', { ...valid, memories: { ...valid.memories, dex: { ...valid.memories.dex, grudge: 9 } } }],
    ['missing memories', { ...valid, memories: { dex: valid.memories.dex } }],
    ['log is not a list', { ...valid, log: 'nope' }],
    ['log entry with no text', { ...valid, log: [{ id: 1, kind: 'system' }] }],
    ['summaries wrong shape', { ...valid, daySummaries: [{ day: 'one', highlight: 'x' }] }],
    ['highlight wrong shape', { ...valid, lastHighlight: { day: 1 } }],
    ['missing day memory net', (() => { const copy = { ...valid } as Record<string, unknown>; delete copy.dayMemoryNet; return copy; })()],
    ['next id zero', { ...valid, nextId: 0 }],
    ['array instead of object', []],
    ['null', null],
  ];

  it('rejects every malformed shape and restoreOrCreate starts a clean default run', () => {
    for (const [label, value] of variants) {
      const storage = new MemoryStorage();
      storage.setItem(SAVE_KEY, JSON.stringify(value));
      expect(loadGame(storage), label).toBeNull();
      const restored = restoreOrCreate(storage);
      expect(restored.day, label).toBe(1);
      expect(restored.shift, label).toBe(0);
      expect(restored.log, label).toHaveLength(1);
      expect(restored.scenarioId, label).toBe(DEFAULT_SCENARIO);
      expect(restored.seed, label).toBe(DEFAULT_SEED);
    }
  });

  it('rejects corrupt JSON, empty strings, and storage errors without throwing', () => {
    const corrupt = new MemoryStorage();
    corrupt.setItem(SAVE_KEY, '{not json');
    expect(loadGame(corrupt)).toBeNull();
    expect(restoreOrCreate(corrupt).day).toBe(1);

    const empty = new MemoryStorage();
    empty.setItem(SAVE_KEY, '');
    expect(loadGame(empty)).toBeNull();

    const throwingRead: StorageLike = {
      getItem() {
        throw new Error('Storage blocked');
      },
      setItem() {
        throw new Error('Storage blocked');
      },
    };
    expect(loadGame(throwingRead)).toBeNull();
    expect(restoreOrCreate(throwingRead).day).toBe(1);
    expect(() => saveGame(throwingRead, valid)).not.toThrow();

    const full = new MemoryStorage();
    full.throwOnSet = true;
    expect(() => saveGame(full, valid)).not.toThrow();

    expect(loadGame(null)).toBeNull();
    expect(loadGame(undefined)).toBeNull();
    expect(() => saveGame(null, valid)).not.toThrow();
  });
});
