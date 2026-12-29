/** Isometric framing helpers shared by the 3D scene and its tests. */

export interface PlanAnchor {
  x: number;
  z: number;
}

export interface OrthoBounds {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** Design frame in projected world units. The room fits inside it at any aspect. */
export const ISO_FRAME = { width: 12, height: 9 } as const;
export const MAX_PIXEL_RATIO = 2;

/** Desk centres on the floor plane. The two desks face each other across the room. */
export const ACTOR_ANCHORS: Record<'dex' | 'vera', PlanAnchor> = {
  dex: { x: -2.7, z: 1.55 },
  vera: { x: 2.0, z: -2.35 },
};

/** The dark alcove and empty chair sit at the back corner. */
export const BOSS_ANCHOR: PlanAnchor = { x: -2.35, z: -2.25 };

/** Character position in a station's local space (negative z is behind the desk). */
export const CHARACTER_LOCAL_Z = -0.94;

/** Rotation around Y so that local +z points from one floor point to another. */
export function facingRotation(from: PlanAnchor, to: PlanAnchor): number {
  return Math.atan2(to.x - from.x, to.z - from.z);
}

/**
 * Orthographic bounds that cover the full design frame without cropping.
 * Wider containers show extra side room; tall containers show extra head room.
 */
export function fitOrthoBounds(
  aspect: number,
  frameWidth: number = ISO_FRAME.width,
  frameHeight: number = ISO_FRAME.height,
): OrthoBounds {
  if (!Number.isFinite(frameWidth) || frameWidth <= 0) frameWidth = ISO_FRAME.width;
  if (!Number.isFinite(frameHeight) || frameHeight <= 0) frameHeight = ISO_FRAME.height;
  const frameAspect = frameWidth / frameHeight;
  const safeAspect = Number.isFinite(aspect) && aspect > 0 ? aspect : frameAspect;

  if (safeAspect >= frameAspect) {
    const halfHeight = frameHeight / 2;
    const halfWidth = halfHeight * safeAspect;
    return { left: -halfWidth, right: halfWidth, top: halfHeight, bottom: -halfHeight };
  }

  const halfWidth = frameWidth / 2;
  const halfHeight = halfWidth / safeAspect;
  return { left: -halfWidth, right: halfWidth, top: halfHeight, bottom: -halfHeight };
}

/** Keep the WebGL drawing buffer sharp but bounded on high-density phones. */
export function pixelRatioFor(devicePixelRatio: number, max: number = MAX_PIXEL_RATIO): number {
  const cap = Number.isFinite(max) && max > 0 ? max : MAX_PIXEL_RATIO;
  if (!Number.isFinite(devicePixelRatio) || devicePixelRatio <= 0) return 1;
  return Math.min(Math.max(devicePixelRatio, 1), cap);
}
