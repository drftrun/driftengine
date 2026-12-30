/** How much of a lamp's light arrives at a place: what a shadow is worth there. */

/** What is asked of a lamp. Everything but where it is may be left out: it is then a bare bulb of one brightness that reaches for ever. */
export interface ReachingLamp {
  x: number;
  y: number;
  z: number;
  r?: number;
  g?: number;
  b?: number;
  radius?: number;
  falloffExponent?: number;
  dirX?: number;
  dirY?: number;
  dirZ?: number;
  coneInnerDeg?: number;
  coneOuterDeg?: number;
}

/** Whoever stands beside a cone has a head or an arm in it: that many degrees more count as lit. */
const BESIDE_THE_CONE_DEG = 8;
const RAD = Math.PI / 180;

/**
 * The lit shader's own falloff, cone and brightness, for a point and without the surface's angle or anything that stands between.
 *
 * What it gives up is a lamp's measured distribution (`iesProfile`), which is a texture. What would make it wrong is a place given at somebody's
 * feet under a lamp at their head, where the two are lit by different lamps.
 */
export function lampReach(
  lamp: ReachingLamp,
  x: number,
  y: number,
  z: number,
  inverseSquare: boolean,
): number {
  const dx = x - lamp.x;
  const dy = y - lamp.y;
  const dz = z - lamp.z;
  const squared = dx * dx + dy * dy + dz * dz;
  const radius = lamp.radius;
  const exponent = lamp.falloffExponent ?? 0;
  let light: number;
  if (radius === undefined) light = 1 / Math.max(squared, 0.01);
  else if (exponent > 0) light = Math.max(0, 1 - squared / (radius * radius || 1)) ** exponent;
  else if (inverseSquare) {
    const part = squared / (radius * radius || 1);
    const window = Math.max(0, 1 - part * part);
    light = (window * window) / Math.max(squared, 0.01);
  } else light = Math.max(0, 1 - Math.sqrt(squared) / (radius || 1));

  light *= 0.2126 * (lamp.r ?? 1) + 0.7152 * (lamp.g ?? 1) + 0.0722 * (lamp.b ?? 1);

  const long = Math.hypot(lamp.dirX ?? 0, lamp.dirY ?? 0, lamp.dirZ ?? 0);
  if (long > 0 && lamp.coneOuterDeg !== undefined && squared > 0) {
    const along =
      (dx * (lamp.dirX ?? 0) + dy * (lamp.dirY ?? 0) + dz * (lamp.dirZ ?? 0)) /
      (long * Math.sqrt(squared));
    const none = Math.cos(Math.min(180, lamp.coneOuterDeg + BESIDE_THE_CONE_DEG) * RAD);
    const all = Math.cos(Math.min(lamp.coneInnerDeg ?? lamp.coneOuterDeg, lamp.coneOuterDeg) * RAD);
    const t = Math.min(1, Math.max(0, (along - none) / Math.max(all - none, 1e-6)));
    light *= t * t * (3 - 2 * t);
  }
  return light;
}
