import type { ActionId, ActorId, Needs, ScenarioId } from './types';

export interface ScenarioSeedEvent {
  actionId: ActionId;
  /** Absolute shift index. Negative values mean "before Day 1". */
  at: number;
  grudge: number;
  warmth: number;
}

export interface ScenarioMemorySeed {
  grudge: number;
  warmth: number;
  events: ScenarioSeedEvent[];
}

export interface ScenarioDef {
  id: ScenarioId;
  name: string;
  tagline: string;
  description: string;
  opening: string;
  needs: Needs;
  memories: Record<ActorId, ScenarioMemorySeed>;
}

export interface ScenarioOption {
  id: ScenarioId;
  name: string;
  tagline: string;
  description: string;
}

export const SCENARIOS: ScenarioDef[] = [
  {
    id: 'ordinary',
    name: 'Ordinary Tuesday',
    tagline: 'Nothing has happened yet.',
    description: 'Two desks, two people, a clean slate. See who moves first.',
    opening: 'The office is quiet. {dex} and {vera} are at their desks. The boss chair is empty.',
    needs: {
      dex: { attention: 48, fun: 38 },
      vera: { order: 70, respect: 64 },
    },
    memories: {
      dex: { grudge: 0, warmth: 0, events: [] },
      vera: { grudge: 0, warmth: 0, events: [] },
    },
  },
  {
    id: 'powder-keg',
    name: 'Powder Keg',
    tagline: 'Vera has had it.',
    description: 'Two pranks in two shifts, and a complaint already on the record. One mug away from a spiral.',
    opening: 'The air is tight. {vera} has a grudge and {dex} is already bored. The boss chair is empty.',
    needs: {
      dex: { attention: 34, fun: 24 },
      vera: { order: 40, respect: 36 },
    },
    memories: {
      dex: {
        grudge: 1,
        warmth: 0,
        events: [{ actionId: 'vera-complaint', at: -1, grudge: 1, warmth: -1 }],
      },
      vera: {
        grudge: 3,
        warmth: 0,
        events: [
          { actionId: 'dex-mug', at: -2, grudge: 1, warmth: -1 },
          { actionId: 'dex-label', at: -1, grudge: 2, warmth: -1 },
        ],
      },
    },
  },
  {
    id: 'fresh-start',
    name: 'Fresh Start',
    tagline: 'Somebody brought biscuits.',
    description: 'Both remember a kind act from last shift. The prankster starts with a two-shift warmth layoff.',
    opening: 'A soft start. {dex} and {vera} both remember a kind act from last shift. The boss chair is empty.',
    needs: {
      dex: { attention: 55, fun: 45 },
      vera: { order: 66, respect: 60 },
    },
    memories: {
      dex: {
        grudge: 0,
        warmth: 2,
        events: [{ actionId: 'vera-favor', at: -1, grudge: 0, warmth: 2 }],
      },
      vera: {
        grudge: 0,
        warmth: 2,
        events: [{ actionId: 'dex-favor', at: -1, grudge: 0, warmth: 2 }],
      },
    },
  },
];

export const SCENARIO_BY_ID: Record<ScenarioId, ScenarioDef> = Object.fromEntries(
  SCENARIOS.map((scenario) => [scenario.id, scenario]),
) as Record<ScenarioId, ScenarioDef>;

export const SCENARIO_OPTIONS: ScenarioOption[] = SCENARIOS.map(({ id, name, tagline, description }) => ({
  id,
  name,
  tagline,
  description,
}));

export function isScenarioId(value: unknown): value is ScenarioId {
  return typeof value === 'string' && value in SCENARIO_BY_ID;
}
