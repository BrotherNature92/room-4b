export type ActorId = 'dex' | 'vera';

export type NeedKey = 'attention' | 'fun' | 'order' | 'respect';

export type Speed = 1 | 2 | 4;

export type ScenarioId = 'ordinary' | 'powder-keg' | 'fresh-start';

export type ActionKind = 'work' | 'chat' | 'favor' | 'glare' | 'prank' | 'complaint';

export type ActionId =
  | 'dex-work'
  | 'dex-chat'
  | 'dex-favor'
  | 'dex-glare'
  | 'dex-mug'
  | 'dex-label'
  | 'vera-work'
  | 'vera-chat'
  | 'vera-favor'
  | 'vera-glare'
  | 'vera-complaint';

export interface DexNeeds {
  attention: number;
  fun: number;
}

export interface VeraNeeds {
  order: number;
  respect: number;
}

export interface Needs {
  dex: DexNeeds;
  vera: VeraNeeds;
}

export interface MemoryDelta {
  grudge?: number;
  warmth?: number;
}

export interface ActionDef {
  id: ActionId;
  actor: ActorId;
  label: string;
  kind: ActionKind;
  base: number;
  /** Verb phrase. `{other}` is the other character, `{poss}` the actor's possessive. */
  verb: string;
  selfNeeds: Partial<Record<NeedKey, number>>;
  otherNeeds: Partial<Record<NeedKey, number>>;
  /** Change to the other person's memory of the actor. */
  otherMemory: MemoryDelta;
  /** Optional change to the actor's own memory of the other person. */
  actorMemory?: MemoryDelta;
  /** Score pull per point of the actor's grudge and warmth toward the other. */
  memoryPull: { grudge: number; warmth: number };
}

export interface MemoryEvent {
  id: number;
  actor: ActorId;
  actionId: ActionId;
  at: number;
  day: number;
  shift: number;
  text: string;
  /** Actual clamped change. */
  grudge: number;
  warmth: number;
  /** Intended change before clamping. */
  grudgeIntent: number;
  warmthIntent: number;
}

export interface Memory {
  grudge: number;
  warmth: number;
  events: MemoryEvent[];
}

export type Memories = Record<ActorId, Memory>;

export type ReasonKind = 'base' | 'need' | 'memory' | 'care' | 'chance';

export interface DecisionReason {
  label: string;
  value: number;
  kind: ReasonKind;
}

export interface Decision {
  actor: ActorId;
  actionId: ActionId;
  score: number;
  reasons: DecisionReason[];
  day: number;
  shift: number;
  at: number;
  layoffShiftsLeft: number;
}

export interface LogNeedChange {
  owner: ActorId;
  key: NeedKey;
  requested: number;
  actual: number;
  valueAfter: number;
}

export interface LogMemoryChange {
  owner: ActorId;
  toward: ActorId;
  grudge: number;
  warmth: number;
  grudgeIntent: number;
  warmthIntent: number;
  grudgeAfter: number;
  warmthAfter: number;
}

export interface LogEntry {
  id: number;
  kind: 'action' | 'day-end' | 'system';
  day: number;
  shift: number;
  text: string;
  actor?: ActorId;
  actionId?: ActionId;
  impact?: number;
  needs?: LogNeedChange[];
  memories?: LogMemoryChange[];
}

export interface DaySummary {
  day: number;
  highlight: string;
}

export interface GameState {
  version: number;
  scenarioId: ScenarioId;
  seed: string;
  rngState: number;
  day: number;
  shift: number;
  paused: boolean;
  speed: Speed;
  needs: Needs;
  memories: Memories;
  log: LogEntry[];
  daySummaries: DaySummary[];
  lastHighlight: DaySummary | null;
  /** Memory changes so far this day, including the per-shift cooling. */
  dayMemoryNet: { grudge: number; warmth: number };
  lastDecisions: Partial<Record<ActorId, Decision>>;
  lastActions: Partial<Record<ActorId, ActionId>>;
  nextId: number;
}

export type GameAction =
  | { type: 'tick' }
  | { type: 'step' }
  | { type: 'toggle-pause' }
  | { type: 'set-paused'; paused: boolean }
  | { type: 'set-speed'; speed: Speed }
  | { type: 'reset' }
  | { type: 'new-game'; scenarioId: ScenarioId; seed: string };
