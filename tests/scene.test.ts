import { describe, expect, it } from 'vitest';
import {
  ACTOR_ANCHORS,
  BOSS_ANCHOR,
  ISO_FRAME,
  facingRotation,
  fitOrthoBounds,
  pixelRatioFor,
} from '../src/scene/view';

describe('isometric view framing', () => {
  it('fits the whole frame on a square phone stage (390px wide) with no sideways crop', () => {
    const bounds = fitOrthoBounds(1);
    const width = bounds.right - bounds.left;
    const height = bounds.top - bounds.bottom;

    expect(width).toBeCloseTo(ISO_FRAME.width);
    expect(width).toBeGreaterThanOrEqual(ISO_FRAME.width);
    expect(height).toBeGreaterThanOrEqual(ISO_FRAME.height);
    expect(width / height).toBeCloseTo(1);
    expect(bounds.left).toBeCloseTo(-bounds.right);
    expect(bounds.top).toBeCloseTo(-bounds.bottom);
  });

  it('does not crop the height on a 16:9 desktop stage or an ultra-wide stage', () => {
    for (const aspect of [16 / 9, 2.4, 4]) {
      const bounds = fitOrthoBounds(aspect);
      const width = bounds.right - bounds.left;
      const height = bounds.top - bounds.bottom;

      expect(height).toBeCloseTo(ISO_FRAME.height);
      expect(width).toBeGreaterThanOrEqual(ISO_FRAME.width);
      expect(width / height).toBeCloseTo(aspect);
    }
  });

  it('fits narrow and extreme values safely', () => {
    for (const aspect of [0.5, 0.75, 390 / 844, 0, -2, Number.NaN, Number.POSITIVE_INFINITY]) {
      const bounds = fitOrthoBounds(aspect);
      const width = bounds.right - bounds.left;
      const height = bounds.top - bounds.bottom;

      expect(Number.isFinite(width)).toBe(true);
      expect(Number.isFinite(height)).toBe(true);
      expect(width).toBeGreaterThanOrEqual(ISO_FRAME.width);
      expect(height).toBeGreaterThanOrEqual(ISO_FRAME.height);
      expect(bounds.left).toBeLessThan(0);
      expect(bounds.right).toBeGreaterThan(0);
      expect(bounds.bottom).toBeLessThan(0);
      expect(bounds.top).toBeGreaterThan(0);
    }

    // Invalid values fall back to the design aspect instead of collapsing.
    const fallback = fitOrthoBounds(Number.NaN);
    const design = fitOrthoBounds(ISO_FRAME.width / ISO_FRAME.height);
    expect(fallback).toEqual(design);
  });

  it('caps the draw resolution between 1x and 2x on any screen', () => {
    expect(pixelRatioFor(0)).toBe(1);
    expect(pixelRatioFor(-3)).toBe(1);
    expect(pixelRatioFor(Number.NaN)).toBe(1);
    expect(pixelRatioFor(0.75)).toBe(1);
    expect(pixelRatioFor(1.5)).toBe(1.5);
    expect(pixelRatioFor(2)).toBe(2);
    expect(pixelRatioFor(4)).toBe(2);
    expect(pixelRatioFor(3, 1.5)).toBe(1.5);
    expect(pixelRatioFor(2, 0)).toBe(2);
  });

  it('points the two desks at each other with the empty chair behind them', () => {
    const dexToVera = facingRotation(ACTOR_ANCHORS.dex, ACTOR_ANCHORS.vera);
    const veraToDex = facingRotation(ACTOR_ANCHORS.vera, ACTOR_ANCHORS.dex);

    expect(Math.sin(dexToVera - veraToDex)).toBeCloseTo(0);
    expect(Math.cos(dexToVera - veraToDex)).toBeCloseTo(-1);
    expect(ACTOR_ANCHORS.dex.x).toBeLessThan(BOSS_ANCHOR.x);
    expect(ACTOR_ANCHORS.vera.x).toBeGreaterThan(BOSS_ANCHOR.x);
    expect(ACTOR_ANCHORS.dex.z).toBeGreaterThan(BOSS_ANCHOR.z);
    expect(ACTOR_ANCHORS.vera.z).toBeLessThan(BOSS_ANCHOR.z);
  });
});
