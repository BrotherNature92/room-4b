import type { NeedKey, ReasonKind } from '../game/types';

export const NEED_LABEL: Record<NeedKey, string> = {
  attention: 'Attention',
  fun: 'Fun',
  order: 'Order',
  respect: 'Respect',
};

export const NEED_COLOR: Record<NeedKey, string> = {
  attention: '#e9633a',
  fun: '#d99a24',
  order: '#2c7a78',
  respect: '#7357a6',
};

export function needDescriptor(value: number): string {
  if (value <= 0) return 'Empty';
  if (value < 30) return 'Running low';
  if (value < 60) return 'Steady';
  if (value < 100) return 'Comfortable';
  return 'Full';
}

/** Signed one-decimal score chip, e.g. +26.2 or -8. */
export function formatScore(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  if (Math.abs(rounded) < 0.05) return '0';
  const magnitude = Math.abs(rounded).toFixed(1).replace(/\.0$/, '');
  return `${rounded > 0 ? '+' : '-'}${magnitude}`;
}

export function reasonTone(kind: ReasonKind): string {
  switch (kind) {
    case 'memory':
      return 'reason-chip reason-chip--memory';
    case 'need':
      return 'reason-chip reason-chip--need';
    case 'care':
      return 'reason-chip reason-chip--care';
    case 'chance':
      return 'reason-chip reason-chip--chance';
    default:
      return 'reason-chip reason-chip--base';
  }
}

export function valueTone(value: number): string {
  if (value > 0) return 'is-positive';
  if (value < 0) return 'is-negative';
  return 'is-zero';
}

export function rankReasons<T extends { value: number }>(reasons: T[], limit: number): T[] {
  return [...reasons]
    .filter((reason) => Math.abs(reason.value) >= 0.05)
    .sort((a, b) => Math.abs(b.value) - Math.abs(a.value))
    .slice(0, limit);
}
