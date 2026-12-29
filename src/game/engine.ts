import { ACTIONS_FOR, ACTION_BY_ID, NEED_KEYS, sentenceFor } from './actions';
import { ACTOR_IDS, actorName, otherActor } from './characters';
import {
  DAY_START_HOUR,
  DAY_SUMMARY_LIMIT,
  DEFAULT_SCENARIO,
  DEFAULT_SEED,
  JITTER_MAX,
  LAYOFF_NEXT_SHIFTS,
  LOG_LIMIT,
  MAX_MEMORY,
  MAX_NEED,
  MEMORY_EVENT_LIMIT,
  MIN_MEMORY,
  MIN_NEED,
  SAVE_VERSION,
  SHIFTS_PER_DAY,
  SPEEDS,
} from './constants';
import { SCENARIO_BY_ID, isScenarioId } from './scenarios';
import type {
  ActionDef,
  ActionId,
  ActorId,
  DaySummary,
  Decision,
  DecisionReason,
  DexNeeds,
  GameAction,
  GameState,
  LogEntry,
  LogMemoryChange,
  LogNeedChange,
  Memory,
  MemoryDelta,
  MemoryEvent,
  Memories,
  NeedKey,
  ScenarioId,
  Speed,
  VeraNeeds,
} from './types';

type LooseNeeds = Record<NeedKey, number>;

export interface InitialGameOptions {
  scenarioId?: ScenarioId;
  seed?: string;
}

export interface PlanResult {
  decisions: Record<ActorId, Decision>;
  rngState: number;
}

export interface ChooseResult {
  decision: Decision;
  rngState: number;
}

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function hashSeed(seed: string): number {
  let hash = 2166136261;
  for (let index = 0; index < seed.length; index += 1) {
    hash ^= seed.charCodeAt(index);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  return hash === 0 ? 0x9e3779b9 : hash;
}

/** One step of a 32-bit linear congruential generator. */
export function nextRandom(rngState: number): { value: number; rngState: number } {
  const next = (Math.imul(rngState >>> 0, 1664525) + 1013904223) >>> 0;
  return { value: next / 4294967296, rngState: next };
}

export function absoluteShift(day: number, shift: number): number {
  return (day - 1) * SHIFTS_PER_DAY + shift;
}

export function shiftTime(shift: number): string {
  return `${String(DAY_START_HOUR + shift).padStart(2, '0')}:00`;
}

export function signed(value: number): string {
  return value > 0 ? `+${value}` : String(value);
}

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function needsOf(state: GameState, actor: ActorId): LooseNeeds {
  return state.needs[actor] as unknown as LooseNeeds;
}

function orderedOwners(changes: LogNeedChange[]): ActorId[] {
  const owners: ActorId[] = [];
  for (const change of changes) {
    if (!owners.includes(change.owner)) owners.push(change.owner);
  }
  return owners;
}

function orderedMemoryOwners(changes: LogMemoryChange[]): ActorId[] {
  const owners: ActorId[] = [];
  for (const change of changes) {
    if (!owners.includes(change.owner)) owners.push(change.owner);
  }
  return owners;
}

// ---------------------------------------------------------------------------
// Memory and layoff
// ---------------------------------------------------------------------------

export function latestEvent(memory: Memory): MemoryEvent | undefined {
  return memory.events[memory.events.length - 1];
}

/**
 * Remaining shifts of Dex's warmth layoff, counted from the current clock.
 * Active when Dex's newest memory is a warm act from Vera, his warmth is at
 * least 1, and the act happened one or two shifts ago.
 */
export function getLayoffShiftsLeft(state: Pick<GameState, 'day' | 'shift' | 'memories'>): number {
  const memory = state.memories.dex;
  const last = latestEvent(memory);
  if (!last || last.warmthIntent <= 0) return 0;
  const elapsed = absoluteShift(state.day, state.shift) - last.at;
  if (elapsed < 1 || elapsed > LAYOFF_NEXT_SHIFTS) return 0;
  return LAYOFF_NEXT_SHIFTS - elapsed + 1;
}

export function getEligibleActions(
  state: Pick<GameState, 'day' | 'shift' | 'memories'>,
  actor: ActorId,
): ActionDef[] {
  const actions = ACTIONS_FOR[actor];
  if (actor === 'dex' && getLayoffShiftsLeft(state) > 0) {
    return actions.filter((action) => action.kind !== 'prank');
  }
  return actions;
}

// ---------------------------------------------------------------------------
// Scoring and choosing
// ---------------------------------------------------------------------------

export function needFactor(currentValue: number): number {
  return 0.4 + 1.2 * ((MAX_NEED - currentValue) / (MAX_NEED - MIN_NEED));
}

export function careWeight(memory: Pick<Memory, 'grudge' | 'warmth'>): number {
  return clamp(0.1 + 0.05 * memory.warmth - 0.04 * memory.grudge, 0, 0.3);
}

export interface ActionScore {
  score: number;
  reasons: DecisionReason[];
}

export function scoreAction(state: GameState, action: ActionDef, jitter = 0): ActionScore {
  const actor = action.actor;
  const other = otherActor(actor);
  const memory = state.memories[actor];
  const reasons: DecisionReason[] = [{ label: 'Base pull', value: action.base, kind: 'base' }];
  let score = action.base;

  const selfNeeds = needsOf(state, actor);
  for (const key of NEED_KEYS[actor]) {
    const delta = action.selfNeeds[key] ?? 0;
    if (delta === 0) continue;
    const contribution = delta > 0 ? delta * needFactor(selfNeeds[key]) : delta;
    score += contribution;
    reasons.push({
      label: `${capitalize(key)} ${delta > 0 ? 'need' : 'cost'}`,
      value: contribution,
      kind: 'need',
    });
  }

  let otherChange = 0;
  for (const key of NEED_KEYS[other]) {
    otherChange += action.otherNeeds[key] ?? 0;
  }
  const care = careWeight(memory);
  const careContribution = otherChange * care;
  if (careContribution !== 0) {
    score += careContribution;
    reasons.push({ label: `Care for ${actorName(other)}`, value: careContribution, kind: 'care' });
  }

  const grudgePull = memory.grudge * action.memoryPull.grudge;
  if (grudgePull !== 0) {
    score += grudgePull;
    reasons.push({
      label: `Grudge toward ${actorName(other)}`,
      value: grudgePull,
      kind: 'memory',
    });
  }
  const warmthPull = memory.warmth * action.memoryPull.warmth;
  if (warmthPull !== 0) {
    score += warmthPull;
    reasons.push({
      label: `Warmth toward ${actorName(other)}`,
      value: warmthPull,
      kind: 'memory',
    });
  }

  if (jitter !== 0) {
    score += jitter;
    reasons.push({ label: 'Chance', value: jitter, kind: 'chance' });
  }

  return { score, reasons };
}

/**
 * Pick one action for an actor. Pass a shared rngState when choosing for both
 * actors so the sequence is deterministic. Ties go to the earlier action in
 * the table.
 */
export function chooseAction(
  state: GameState,
  actor: ActorId,
  rngState: number = state.rngState,
): ChooseResult {
  const eligible = getEligibleActions(state, actor);
  const layoffShiftsLeft = actor === 'dex' ? getLayoffShiftsLeft(state) : 0;
  let rng = rngState;
  let best: { action: ActionDef; score: ActionScore } | null = null;

  for (const action of eligible) {
    const rolled = nextRandom(rng);
    rng = rolled.rngState;
    const jitter = Math.floor(rolled.value * (JITTER_MAX + 1));
    const scored = scoreAction(state, action, jitter);
    if (!best || scored.score > best.score.score) {
      best = { action, score: scored };
    }
  }

  // Every actor always has at least one eligible action.
  if (!best) {
    throw new Error(`No eligible actions for ${actor}`);
  }

  const decision: Decision = {
    actor,
    actionId: best.action.id,
    score: best.score.score,
    reasons: best.score.reasons,
    day: state.day,
    shift: state.shift,
    at: absoluteShift(state.day, state.shift),
    layoffShiftsLeft,
  };

  return { decision, rngState: rng };
}

function chooseForSnapshot(
  snapshot: GameState,
  rngState: number,
): { decisions: Record<ActorId, Decision>; rngState: number } {
  let rng = rngState;
  const decisions = {} as Record<ActorId, Decision>;
  for (const actor of ACTOR_IDS) {
    const result = chooseAction(snapshot, actor, rng);
    decisions[actor] = result.decision;
    rng = result.rngState;
  }
  return { decisions, rngState: rng };
}

/**
 * Show what both actors would choose this shift, after need drift but before
 * either action lands. Both decisions use the same snapshot.
 */
export function planShift(state: GameState): PlanResult {
  const snapshot = cloneForDraft(state);
  applyDrift(snapshot.needs);
  return chooseForSnapshot(snapshot, state.rngState);
}

// ---------------------------------------------------------------------------
// Cloning and need drift
// ---------------------------------------------------------------------------

function cloneMemory(memory: Memory): Memory {
  return {
    grudge: memory.grudge,
    warmth: memory.warmth,
    events: memory.events.map((event) => ({ ...event })),
  };
}

function cloneMemories(memories: Memories): Memories {
  return {
    dex: cloneMemory(memories.dex),
    vera: cloneMemory(memories.vera),
  };
}

function cloneForDraft(state: GameState): GameState {
  return {
    ...state,
    needs: {
      dex: { ...state.needs.dex },
      vera: { ...state.needs.vera },
    },
    memories: cloneMemories(state.memories),
    log: [...state.log],
    daySummaries: [...state.daySummaries],
    dayMemoryNet: { ...state.dayMemoryNet },
    lastDecisions: { ...state.lastDecisions },
    lastActions: { ...state.lastActions },
  };
}

function applyDrift(needs: { dex: DexNeeds; vera: VeraNeeds }): void {
  needs.dex.attention = clamp(needs.dex.attention - 2, MIN_NEED, MAX_NEED);
  needs.dex.fun = clamp(needs.dex.fun - 4, MIN_NEED, MAX_NEED);
  needs.vera.order = clamp(needs.vera.order - 3, MIN_NEED, MAX_NEED);
  needs.vera.respect = clamp(needs.vera.respect - 2, MIN_NEED, MAX_NEED);
}

function cooldownMemories(state: GameState): { grudge: number; warmth: number } {
  let grudge = 0;
  let warmth = 0;
  for (const actor of ACTOR_IDS) {
    const memory = state.memories[actor];
    const grudgeAfter = clamp(memory.grudge - 1, MIN_MEMORY, MAX_MEMORY);
    const warmthAfter = clamp(memory.warmth - 1, MIN_MEMORY, MAX_MEMORY);
    grudge += grudgeAfter - memory.grudge;
    warmth += warmthAfter - memory.warmth;
    memory.grudge = grudgeAfter;
    memory.warmth = warmthAfter;
  }
  return { grudge, warmth };
}

function applyOvernight(state: GameState): void {
  state.needs.dex.attention = clamp(state.needs.dex.attention + 8, MIN_NEED, MAX_NEED);
  state.needs.dex.fun = clamp(state.needs.dex.fun + 12, MIN_NEED, MAX_NEED);
  state.needs.vera.order = clamp(state.needs.vera.order + 7, MIN_NEED, MAX_NEED);
  state.needs.vera.respect = clamp(state.needs.vera.respect + 5, MIN_NEED, MAX_NEED);
}

// ---------------------------------------------------------------------------
// Applying one action
// ---------------------------------------------------------------------------

function pushLog(state: GameState, entry: Omit<LogEntry, 'id'>): void {
  state.log.push({ id: state.nextId, ...entry });
  state.nextId += 1;
  if (state.log.length > LOG_LIMIT) {
    state.log.splice(0, state.log.length - LOG_LIMIT);
  }
}

function updateMemory(
  state: GameState,
  owner: ActorId,
  toward: ActorId,
  delta: MemoryDelta,
  actionId: ActionId,
  text: string,
): LogMemoryChange | null {
  const grudgeIntent = delta.grudge ?? 0;
  const warmthIntent = delta.warmth ?? 0;
  if (grudgeIntent === 0 && warmthIntent === 0) return null;

  const memory = state.memories[owner];
  const grudgeBefore = memory.grudge;
  const warmthBefore = memory.warmth;
  const grudgeAfter = clamp(grudgeBefore + grudgeIntent, MIN_MEMORY, MAX_MEMORY);
  const warmthAfter = clamp(warmthBefore + warmthIntent, MIN_MEMORY, MAX_MEMORY);
  memory.grudge = grudgeAfter;
  memory.warmth = warmthAfter;

  const change: LogMemoryChange = {
    owner,
    toward,
    grudge: grudgeAfter - grudgeBefore,
    warmth: warmthAfter - warmthBefore,
    grudgeIntent,
    warmthIntent,
    grudgeAfter,
    warmthAfter,
  };
  state.dayMemoryNet.grudge += change.grudge;
  state.dayMemoryNet.warmth += change.warmth;

  const event: MemoryEvent = {
    id: state.nextId,
    actor: ACTION_BY_ID[actionId].actor,
    actionId,
    at: absoluteShift(state.day, state.shift),
    day: state.day,
    shift: state.shift,
    text,
    grudge: change.grudge,
    warmth: change.warmth,
    grudgeIntent,
    warmthIntent,
  };
  state.nextId += 1;
  memory.events.push(event);
  if (memory.events.length > MEMORY_EVENT_LIMIT) {
    memory.events.splice(0, memory.events.length - MEMORY_EVENT_LIMIT);
  }
  return change;
}

/** Mutates a draft state. The draft must already be a clone. */
function applyActionToDraft(state: GameState, actor: ActorId, actionId: ActionId): void {
  const action = ACTION_BY_ID[actionId];
  if (action.actor !== actor) {
    throw new Error(`${actor} cannot take action ${actionId}`);
  }
  const other = otherActor(actor);
  const text = sentenceFor(actionId);
  const needsChanges: LogNeedChange[] = [];

  const applyNeeds = (owner: ActorId, deltas: ActionDef['selfNeeds']): void => {
    const target = state.needs[owner] as unknown as Record<string, number>;
    for (const key of NEED_KEYS[owner]) {
      const requested = deltas[key] ?? 0;
      if (requested === 0) continue;
      const before = target[key];
      const after = clamp(before + requested, MIN_NEED, MAX_NEED);
      target[key] = after;
      needsChanges.push({
        owner,
        key,
        requested,
        actual: after - before,
        valueAfter: after,
      });
    }
  };

  // The other person's needs are listed first, matching the log example.
  applyNeeds(other, action.otherNeeds);
  applyNeeds(actor, action.selfNeeds);

  const memoryChanges: LogMemoryChange[] = [];
  const otherMemoryChange = updateMemory(state, other, actor, action.otherMemory, actionId, text);
  if (otherMemoryChange) memoryChanges.push(otherMemoryChange);
  if (action.actorMemory) {
    const ownMemoryChange = updateMemory(state, actor, other, action.actorMemory, actionId, text);
    if (ownMemoryChange) memoryChanges.push(ownMemoryChange);
  }

  const parts: string[] = [];
  for (const owner of orderedOwners(needsChanges)) {
    const segments = needsChanges
      .filter((change) => change.owner === owner)
      .map((change) =>
        change.actual !== 0
          ? `${change.key} ${signed(change.actual)}`
          : `${change.key} stays at ${change.valueAfter} (limit)`,
      );
    parts.push(`${actorName(owner)}'s ${segments.join(', ')}`);
  }
  const needText = parts.length > 0 ? `${parts.join('; ')}.` : '';

  const memoryParts: string[] = [];
  for (const owner of orderedMemoryOwners(memoryChanges)) {
    const segments: string[] = [];
    for (const change of memoryChanges.filter((item) => item.owner === owner)) {
      // Only actual memory changes are logged. A clamped attempt at 0 or 5 still
      // records an event (so timing and layoff see it) but adds no log noise.
      if (change.grudge !== 0) segments.push(`grudge ${signed(change.grudge)}`);
      if (change.warmth !== 0) segments.push(`warmth ${signed(change.warmth)}`);
    }
    if (segments.length > 0) memoryParts.push(`${actorName(owner)}'s ${segments.join(', ')}`);
  }
  const memoryText = memoryParts.length > 0 ? `${memoryParts.join('; ')}.` : '';

  let impact = 0;
  for (const change of needsChanges) impact += Math.abs(change.actual);
  for (const change of memoryChanges) impact += 3 * (Math.abs(change.grudge) + Math.abs(change.warmth));
  if (impact === 0) impact = 1;

  const entryParts = [text, needText, memoryText].filter(Boolean);
  pushLog(state, {
    kind: 'action',
    day: state.day,
    shift: state.shift,
    text: entryParts.join(' '),
    actor,
    actionId,
    impact,
    needs: needsChanges,
    memories: memoryChanges,
  });
}

/**
 * Apply one action immediately, outside the clock. Used by tests and handy for
 * scenarios. It does not consume RNG or advance time.
 */
export function performAction(state: GameState, actor: ActorId, actionId: ActionId): GameState {
  const action = ACTION_BY_ID[actionId];
  if (action.actor !== actor) {
    throw new Error(`${actor} cannot take action ${actionId}`);
  }
  const draft = cloneForDraft(state);
  applyActionToDraft(draft, actor, actionId);
  draft.lastActions[actor] = actionId;
  return draft;
}

// ---------------------------------------------------------------------------
// Day highlight and day end
// ---------------------------------------------------------------------------

export function buildDayHighlight(state: GameState, day: number): DaySummary {
  const dayActions = state.log.filter((entry) => entry.kind === 'action' && entry.day === day);

  let top: LogEntry | null = null;
  for (const entry of dayActions) {
    if (!top || (entry.impact ?? 0) > (top.impact ?? 0)) top = entry;
  }

  const grudgeNet = state.dayMemoryNet.grudge;
  const warmthNet = state.dayMemoryNet.warmth;
  let grossGrudge = 0;
  let grossWarmth = 0;
  for (const entry of dayActions) {
    for (const change of entry.memories ?? []) {
      grossGrudge += Math.max(0, change.grudge);
      grossWarmth += Math.max(0, change.warmth);
    }
  }

  let relationship: string;
  if (grudgeNet !== 0 || warmthNet !== 0) {
    const relationshipParts: string[] = [];
    if (grudgeNet !== 0) {
      relationshipParts.push(`grudges ${grudgeNet > 0 ? 'rose' : 'fell'} by ${Math.abs(grudgeNet)}`);
    }
    if (warmthNet !== 0) {
      relationshipParts.push(`warmth ${warmthNet > 0 ? 'rose' : 'fell'} by ${Math.abs(warmthNet)}`);
    }
    relationship = `${capitalize(relationshipParts.join(' and '))}.`;
  } else if (grossGrudge > 0 && grossWarmth > 0) {
    relationship = 'Grudges flared and warmth flickered, then both cooled.';
  } else if (grossGrudge > 0) {
    relationship = 'Grudges flared, then cooled.';
  } else if (grossWarmth > 0) {
    relationship = 'Warmth flickered, then cooled.';
  } else {
    relationship = 'The temperature held steady.';
  }

  const closing: string[] = [];
  if (state.needs.dex.fun < 30) closing.push(`${actorName('dex')} clocked out bored.`);
  if (state.needs.vera.order < 35) closing.push(`${actorName('vera')} clocked out rattled.`);
  if (closing.length === 0) closing.push('Both clocked out steady.');

  const lead =
    top && top.actionId ? sentenceFor(top.actionId) : 'Nobody made a move worth remembering.';

  return {
    day,
    highlight: `Day ${day}: ${lead} ${relationship} ${closing.join(' ')}`,
  };
}

function closeDay(state: GameState): void {
  const highlight = buildDayHighlight(state, state.day);
  pushLog(state, {
    kind: 'day-end',
    day: state.day,
    shift: SHIFTS_PER_DAY - 1,
    text: highlight.highlight,
  });
  state.daySummaries.push(highlight);
  if (state.daySummaries.length > DAY_SUMMARY_LIMIT) {
    state.daySummaries.splice(0, state.daySummaries.length - DAY_SUMMARY_LIMIT);
  }
  state.lastHighlight = highlight;
  state.dayMemoryNet = { grudge: 0, warmth: 0 };
  applyOvernight(state);
  state.day += 1;
  state.shift = 0;
  state.lastDecisions = {};
  state.lastActions = {};
}

// ---------------------------------------------------------------------------
// Advancing the clock
// ---------------------------------------------------------------------------

/** Advance exactly one shift, whether or not the clock is paused. */
export function advanceShift(state: GameState): GameState {
  const draft = cloneForDraft(state);

  // 1. Needs drift.
  applyDrift(draft.needs);

  // 2. Both choose from the same snapshot.
  const planned = chooseForSnapshot(draft, state.rngState);
  draft.rngState = planned.rngState;
  draft.lastDecisions = {};

  // 3. Actions land in fixed order: Dex, then Vera.
  for (const actor of ACTOR_IDS) {
    const decision = planned.decisions[actor];
    applyActionToDraft(draft, actor, decision.actionId);
    draft.lastDecisions[actor] = decision;
    draft.lastActions[actor] = decision.actionId;
  }

  // 4. Memory cools by one point per shift; the day ledger keeps the net.
  const cooled = cooldownMemories(draft);
  draft.dayMemoryNet.grudge += cooled.grudge;
  draft.dayMemoryNet.warmth += cooled.warmth;

  // 5. Move the clock, or close the day.
  if (state.shift === SHIFTS_PER_DAY - 1) {
    closeDay(draft);
  } else {
    draft.shift = state.shift + 1;
  }

  return draft;
}

// ---------------------------------------------------------------------------
// Initial state and reducer
// ---------------------------------------------------------------------------

function formatOpening(template: string): string {
  return template
    .replace(/\{dex\}/g, actorName('dex'))
    .replace(/\{vera\}/g, actorName('vera'));
}

function initialEvent(
  seedEvent: { actionId: ActionId; at: number; grudge: number; warmth: number },
  nextId: number,
): MemoryEvent {
  const at = seedEvent.at;
  const day = at >= 0 ? Math.floor(at / SHIFTS_PER_DAY) + 1 : 0;
  const shift = at >= 0 ? at % SHIFTS_PER_DAY : ((at % SHIFTS_PER_DAY) + SHIFTS_PER_DAY) % SHIFTS_PER_DAY;
  return {
    id: nextId,
    actor: ACTION_BY_ID[seedEvent.actionId].actor,
    actionId: seedEvent.actionId,
    at,
    day,
    shift,
    text: sentenceFor(seedEvent.actionId),
    grudge: seedEvent.grudge,
    warmth: seedEvent.warmth,
    grudgeIntent: seedEvent.grudge,
    warmthIntent: seedEvent.warmth,
  };
}

export function createInitialGame(options: InitialGameOptions = {}): GameState {
  const scenarioId: ScenarioId = isScenarioId(options.scenarioId) ? options.scenarioId : DEFAULT_SCENARIO;
  const scenario = SCENARIO_BY_ID[scenarioId];
  const seed = (options.seed ?? DEFAULT_SEED).trim() || DEFAULT_SEED;

  let nextId = 1;
  const memories = {} as Memories;
  for (const actor of ACTOR_IDS) {
    const memorySeed = scenario.memories[actor];
    const events = memorySeed.events.map((eventSeed) => {
      const event = initialEvent(eventSeed, nextId);
      nextId += 1;
      return event;
    });
    memories[actor] = {
      grudge: clamp(memorySeed.grudge, MIN_MEMORY, MAX_MEMORY),
      warmth: clamp(memorySeed.warmth, MIN_MEMORY, MAX_MEMORY),
      events,
    };
  }

  const state: GameState = {
    version: SAVE_VERSION,
    scenarioId,
    seed,
    rngState: hashSeed(seed),
    day: 1,
    shift: 0,
    paused: false,
    speed: 1,
    needs: {
      dex: {
        attention: clamp(scenario.needs.dex.attention, MIN_NEED, MAX_NEED),
        fun: clamp(scenario.needs.dex.fun, MIN_NEED, MAX_NEED),
      },
      vera: {
        order: clamp(scenario.needs.vera.order, MIN_NEED, MAX_NEED),
        respect: clamp(scenario.needs.vera.respect, MIN_NEED, MAX_NEED),
      },
    },
    memories,
    log: [],
    daySummaries: [],
    lastHighlight: null,
    dayMemoryNet: { grudge: 0, warmth: 0 },
    lastDecisions: {},
    lastActions: {},
    nextId,
  };

  pushLog(state, {
    kind: 'system',
    day: 1,
    shift: 0,
    text: formatOpening(scenario.opening),
  });

  return state;
}

export function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'tick':
      return state.paused ? state : advanceShift(state);
    case 'step':
      return state.paused ? advanceShift(state) : state;
    case 'toggle-pause':
      return { ...state, paused: !state.paused };
    case 'set-paused':
      return state.paused === action.paused ? state : { ...state, paused: action.paused };
    case 'set-speed': {
      const allowed = (SPEEDS as readonly number[]).includes(action.speed);
      if (!allowed || state.speed === action.speed) return state;
      return { ...state, speed: action.speed };
    }
    case 'reset':
      return createInitialGame({ scenarioId: state.scenarioId, seed: state.seed });
    case 'new-game': {
      const scenarioId = isScenarioId(action.scenarioId) ? action.scenarioId : DEFAULT_SCENARIO;
      return createInitialGame({ scenarioId, seed: action.seed });
    }
    default:
      return state;
  }
}

// ---------------------------------------------------------------------------
// Moods
// ---------------------------------------------------------------------------

/**
 * Short derived mood tags, at most three per person. See docs/DESIGN.md §7.
 * The reaction tag comes from the newest event in this person's memory, so
 * every action the other person takes writes a fresh emotional reaction.
 */
export function getMoods(state: GameState, actor: ActorId): string[] {
  const memory = state.memories[actor];
  const lastAction = state.lastActions[actor];
  const tags: string[] = [];

  if (actor === 'dex') {
    const { attention, fun } = state.needs.dex;
    if (fun < 30) tags.push('Bored');
    if (attention < 30) tags.push('Restless');
  } else {
    const { order, respect } = state.needs.vera;
    if (order < 35) tags.push('Rattled');
    if (respect < 35) tags.push('Disrespected');
  }

  const lastEvent = latestEvent(memory);
  if (lastEvent) {
    if (lastEvent.warmthIntent > 0) tags.push('Warmed');
    else if (lastEvent.grudgeIntent > 0 || lastEvent.warmthIntent < 0) tags.push('Miffed');
    else if (lastEvent.grudgeIntent < 0) tags.push('Relieved');
  }

  if (actor === 'dex') {
    if (lastAction === 'dex-mug' || lastAction === 'dex-label') tags.push('Smug');
    else if (lastAction === 'dex-chat' || lastAction === 'dex-favor') tags.push('Chipper');
    else if (lastAction === 'dex-work') tags.push('Focused');
    else if (lastAction === 'dex-glare') tags.push('Snippy');
    if (tags.length === 0) {
      const { attention, fun } = state.needs.dex;
      tags.push(attention >= 60 && fun >= 60 ? 'Content' : 'Restless');
    }
  } else {
    if (lastAction === 'vera-glare' || lastAction === 'vera-complaint') tags.push('Steely');
    else if (lastAction === 'vera-chat' || lastAction === 'vera-favor') tags.push('Pleased');
    else if (lastAction === 'vera-work') tags.push('Dialed in');
    if (tags.length === 0) {
      const { order, respect } = state.needs.vera;
      tags.push(order >= 60 && respect >= 60 ? 'Composed' : 'Watchful');
    }
  }

  return tags.slice(0, 3);
}

export function isValidSpeed(value: unknown): value is Speed {
  return typeof value === 'number' && (SPEEDS as readonly number[]).includes(value);
}
