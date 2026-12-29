import {
  DEFAULT_SCENARIO,
  DEFAULT_SEED,
  SAVE_KEY,
  SAVE_VERSION,
  SHIFTS_PER_DAY,
  SPEEDS,
} from './constants';
import { createInitialGame, isValidSpeed } from './engine';
import { isScenarioId } from './scenarios';
import type { GameState, NeedKey } from './types';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isNonNegativeInteger(value: unknown): value is number {
  return isFiniteNumber(value) && Number.isInteger(value) && value >= 0;
}

function hasNeed(value: unknown, key: NeedKey): boolean {
  return isRecord(value) && isFiniteNumber(value[key]) && value[key] >= 0 && value[key] <= 100;
}

function isMemory(value: unknown): boolean {
  if (!isRecord(value)) return false;
  if (!isFiniteNumber(value.grudge) || !isFiniteNumber(value.warmth)) return false;
  if (value.grudge < 0 || value.grudge > 5 || value.warmth < 0 || value.warmth > 5) return false;
  if (!Array.isArray(value.events)) return false;
  return value.events.every(
    (event) =>
      isRecord(event) &&
      isFiniteNumber(event.id) &&
      typeof event.actor === 'string' &&
      typeof event.actionId === 'string' &&
      isFiniteNumber(event.at) &&
      typeof event.text === 'string' &&
      isFiniteNumber(event.grudge) &&
      isFiniteNumber(event.warmth),
  );
}

/**
 * Minimal shape check for a saved run. Rejects corrupt or old saves so the app
 * starts a fresh game instead of crashing.
 */
export function isValidGameState(value: unknown): value is GameState {
  if (!isRecord(value)) return false;
  if (value.version !== SAVE_VERSION) return false;
  if (!isScenarioId(value.scenarioId)) return false;
  if (typeof value.seed !== 'string' || value.seed.length === 0) return false;
  if (!isFiniteNumber(value.rngState)) return false;
  if (!isNonNegativeInteger(value.day) || value.day < 1) return false;
  if (!isNonNegativeInteger(value.shift) || value.shift >= SHIFTS_PER_DAY) return false;
  if (typeof value.paused !== 'boolean') return false;
  if (!isValidSpeed(value.speed) || !(SPEEDS as readonly number[]).includes(value.speed)) return false;
  if (!isRecord(value.needs)) return false;
  if (!hasNeed(value.needs.dex, 'attention') || !hasNeed(value.needs.dex, 'fun')) return false;
  if (!hasNeed(value.needs.vera, 'order') || !hasNeed(value.needs.vera, 'respect')) return false;
  if (!isRecord(value.memories) || !isMemory(value.memories.dex) || !isMemory(value.memories.vera)) {
    return false;
  }
  if (!Array.isArray(value.log)) return false;
  if (
    !value.log.every(
      (entry) =>
        isRecord(entry) &&
        isFiniteNumber(entry.id) &&
        typeof entry.text === 'string' &&
        (entry.kind === 'action' || entry.kind === 'day-end' || entry.kind === 'system'),
    )
  ) {
    return false;
  }
  if (!Array.isArray(value.daySummaries)) return false;
  if (
    !value.daySummaries.every(
      (summary) => isRecord(summary) && isFiniteNumber(summary.day) && typeof summary.highlight === 'string',
    )
  ) {
    return false;
  }
  if (value.lastHighlight !== null) {
    if (
      !isRecord(value.lastHighlight) ||
      !isFiniteNumber(value.lastHighlight.day) ||
      typeof value.lastHighlight.highlight !== 'string'
    ) {
      return false;
    }
  }
  if (
    !isRecord(value.dayMemoryNet) ||
    !isFiniteNumber(value.dayMemoryNet.grudge) ||
    !isFiniteNumber(value.dayMemoryNet.warmth)
  ) {
    return false;
  }
  if (!isRecord(value.lastDecisions) || !isRecord(value.lastActions)) return false;
  if (!isNonNegativeInteger(value.nextId) || value.nextId < 1) return false;
  return true;
}

export function saveGame(storage: StorageLike | null | undefined, state: GameState): void {
  if (!storage) return;
  try {
    storage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch {
    // Storage can be full or blocked. The game still works for this session.
  }
}

export function loadGame(storage: StorageLike | null | undefined): GameState | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isValidGameState(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

/** Load a saved run or start a fresh default one. */
export function restoreOrCreate(storage: StorageLike | null | undefined): GameState {
  return loadGame(storage) ?? createInitialGame({ scenarioId: DEFAULT_SCENARIO, seed: DEFAULT_SEED });
}
