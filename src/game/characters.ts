import type { ActorId } from './types';

export interface CharacterConfig {
  name: string;
  role: string;
  blurb: string;
  pronouns: {
    possessive: string;
  };
  accent: string;
  accentSoft: string;
  inkOnAccent: string;
}

/**
 * Edit this block to rename the cast. Every label, log line, memory, and
 * highlight reads these names, so no other file needs to change.
 */
export const CHARACTERS: Record<ActorId, CharacterConfig> = {
  dex: {
    name: 'Dex',
    role: 'Prankster',
    blurb: 'Runs on attention and fun. Allergic to boredom.',
    pronouns: { possessive: 'his' },
    accent: '#e9633a',
    accentSoft: '#f8d9c9',
    inkOnAccent: '#2a1810',
  },
  vera: {
    name: 'Vera',
    role: 'Rule-keeper',
    blurb: 'Runs on order and respect. Allergic to chaos.',
    pronouns: { possessive: 'her' },
    accent: '#2c7a78',
    accentSoft: '#cfe4df',
    inkOnAccent: '#0f2524',
  },
};

export const ACTOR_IDS: readonly ActorId[] = ['dex', 'vera'];

export function otherActor(actor: ActorId): ActorId {
  return actor === 'dex' ? 'vera' : 'dex';
}

export function actorName(actor: ActorId): string {
  return CHARACTERS[actor].name;
}
