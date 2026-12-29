import { CHARACTERS, actorName, otherActor } from './characters';
import type { ActionDef, ActionId, ActorId, NeedKey } from './types';

export const NEED_KEYS: Record<ActorId, readonly NeedKey[]> = {
  dex: ['attention', 'fun'],
  vera: ['order', 'respect'],
};

export const ACTIONS: ActionDef[] = [
  {
    id: 'dex-work',
    actor: 'dex',
    label: 'Headphones on',
    kind: 'work',
    base: 7,
    verb: 'put {poss} headphones on and worked.',
    selfNeeds: { attention: -2, fun: 3 },
    otherNeeds: { order: 10, respect: 5 },
    otherMemory: { warmth: 1 },
    memoryPull: { grudge: -1, warmth: 2 },
  },
  {
    id: 'dex-chat',
    actor: 'dex',
    label: 'Weekend chat',
    kind: 'chat',
    base: 4,
    verb: 'asked {other} about {otherPoss} weekend.',
    selfNeeds: { attention: 14, fun: 7 },
    otherNeeds: { order: 1, respect: 6 },
    otherMemory: { warmth: 1 },
    memoryPull: { grudge: -2, warmth: 1 },
  },
  {
    id: 'dex-favor',
    actor: 'dex',
    label: 'Coffee refill',
    kind: 'favor',
    base: 3,
    verb: "refilled {other}'s coffee.",
    selfNeeds: { attention: 3, fun: 5 },
    otherNeeds: { order: 7, respect: 6 },
    otherMemory: { warmth: 2, grudge: -1 },
    memoryPull: { grudge: -2, warmth: 2 },
  },
  {
    id: 'dex-glare',
    actor: 'dex',
    label: 'Glare',
    kind: 'glare',
    base: 2,
    verb: 'glared at {other} over {poss} monitor.',
    selfNeeds: { attention: 3, fun: 2 },
    otherNeeds: { order: -3, respect: -5 },
    otherMemory: { grudge: 1, warmth: -1 },
    memoryPull: { grudge: 5, warmth: -3 },
  },
  {
    id: 'dex-mug',
    actor: 'dex',
    label: 'Move mug',
    kind: 'prank',
    base: 4,
    verb: "moved {other}'s mug to the far corner of {otherPoss} desk.",
    selfNeeds: { attention: 8, fun: 18 },
    otherNeeds: { order: -8, respect: -2 },
    otherMemory: { grudge: 1, warmth: -1 },
    memoryPull: { grudge: 3, warmth: -7 },
  },
  {
    id: 'dex-label',
    actor: 'dex',
    label: 'Swap label',
    kind: 'prank',
    base: 2,
    verb: "swapped the labels on {other}'s Q3 and Q4 folders.",
    selfNeeds: { attention: 6, fun: 22 },
    otherNeeds: { order: -13, respect: -5 },
    otherMemory: { grudge: 2, warmth: -1 },
    memoryPull: { grudge: 3, warmth: -7 },
  },
  {
    id: 'vera-work',
    actor: 'vera',
    label: 'Ledger time',
    kind: 'work',
    base: 7,
    verb: 'closed the ledger and tuned {other} out.',
    selfNeeds: { order: 11, respect: 2 },
    otherNeeds: { attention: -5, fun: -7 },
    otherMemory: { grudge: 1 },
    memoryPull: { grudge: 0, warmth: 0 },
  },
  {
    id: 'vera-chat',
    actor: 'vera',
    label: 'Check in',
    kind: 'chat',
    base: 4,
    verb: 'asked {other} about {otherPoss} weekend.',
    selfNeeds: { order: 2, respect: 12 },
    otherNeeds: { attention: 12, fun: 7 },
    otherMemory: { warmth: 1 },
    memoryPull: { grudge: -2, warmth: 1 },
  },
  {
    id: 'vera-favor',
    actor: 'vera',
    label: 'Biscuit run',
    kind: 'favor',
    base: 3,
    verb: 'brought {other} a biscuit from the good tin.',
    selfNeeds: { order: 4, respect: 6 },
    otherNeeds: { attention: 7, fun: 9 },
    otherMemory: { warmth: 2, grudge: -1 },
    memoryPull: { grudge: -2, warmth: 2 },
  },
  {
    id: 'vera-glare',
    actor: 'vera',
    label: 'Glare',
    kind: 'glare',
    base: 2,
    verb: 'glared at {other} over {poss} monitor.',
    selfNeeds: { order: 2, respect: -2 },
    otherNeeds: { attention: -4, fun: -6 },
    otherMemory: { grudge: 1, warmth: -1 },
    memoryPull: { grudge: 5, warmth: -3 },
  },
  {
    id: 'vera-complaint',
    actor: 'vera',
    label: 'File complaint',
    kind: 'complaint',
    base: 2,
    verb: 'filed a complaint about {other} with the empty boss chair, then felt a little better.',
    selfNeeds: { order: 12, respect: -4 },
    otherNeeds: { attention: -7, fun: -9 },
    otherMemory: { grudge: 1, warmth: -1 },
    actorMemory: { grudge: -2 },
    memoryPull: { grudge: 8, warmth: -2 },
  },
];

export const ACTION_BY_ID: Record<ActionId, ActionDef> = Object.fromEntries(
  ACTIONS.map((action) => [action.id, action]),
) as Record<ActionId, ActionDef>;

export const ACTIONS_FOR: Record<ActorId, ActionDef[]> = {
  dex: ACTIONS.filter((action) => action.actor === 'dex'),
  vera: ACTIONS.filter((action) => action.actor === 'vera'),
};

/** Fill name tokens in a verb phrase. */
export function formatVerb(template: string, actor: ActorId, other: ActorId = otherActor(actor)): string {
  const actorConfig = CHARACTERS[actor];
  const otherConfig = CHARACTERS[other];
  return template
    .replace(/\{other\}'s/g, `${otherConfig.name}'s`)
    .replace(/\{otherPoss\}/g, otherConfig.pronouns.possessive)
    .replace(/\{other\}/g, otherConfig.name)
    .replace(/\{poss\}/g, actorConfig.pronouns.possessive);
}

export function sentenceFor(actionId: ActionId): string {
  const action = ACTION_BY_ID[actionId];
  return `${actorName(action.actor)} ${formatVerb(action.verb, action.actor)}`;
}

export function actionLabel(actionId: ActionId): string {
  return ACTION_BY_ID[actionId].label;
}
