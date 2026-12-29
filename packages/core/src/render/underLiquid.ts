/**
 * What it is to have one's head in a body of water, or of oil or tar, out of what the body already says of itself: its colours,
 * how much it hides, what it is, and the light of the day over it. `env.underwater = underLiquid(body, env, mine)` where the eye
 * is in it, and null where it is not.
 *
 * **How far one sees goes by how much of its floor it hides**, as both are one thing: a sea that shows the sand under it shows a
 * wall across a pool, and tar that hides everything hides a hand before the face. A murk of one's own is taken over that.
 *
 * What it gives up: the light in it is the day's, so a lamp hung in it lights what stands there and not the water itself.
 */
import type { UnderwaterAtmosphere } from './atmosphere.ts';
import type { Environment } from './environment.ts';
import type { WaterBody } from './waterRenderer.ts';
import type { Vec3 } from '../math/color.ts';

/** Murk per metre of what hides three quarters of its floor: half of a thing is lost at eleven metres. */
const CLEAREST = 0.06;
/** And of what hides all of it: at a hand's length. */
const DENSEST = 3.7;
/** What a metre of clear sea takes of red, green and blue, at the clearest murk. */
const TAKES: Vec3 = [0.22, 0.045, 0.03];

/** An `UnderwaterAtmosphere` with every field there, to be filled in place each frame. */
export interface UnderLiquid extends UnderwaterAtmosphere {
  surfaceColor: Vec3;
  absorption: Vec3;
  sunGlow: { color: Vec3; exponent: number };
  darkening: number;
  index: number;
}

/** One to fill each frame with `underLiquid`: made once, a surface that is a window and a lens a hand wide. */
export function createUnderLiquid(): UnderLiquid {
  return {
    surfaceY: 0,
    color: [0, 0, 0],
    surfaceColor: [0, 0, 0],
    absorption: [0, 0, 0],
    fogDensity: 0,
    fogMode: 'exponential',
    transitionDepth: 0.015,
    darkening: 0.04,
    sunGlow: { color: [0, 0, 0], exponent: 9 },
    window: true,
    index: 1.333,
    lens: 0.1,
  };
}

/** How thick a body looks from inside, per metre by the even law, from how much of its floor it hides. */
export function murkOf(body: Pick<WaterBody, 'density'>): number {
  const hides = Math.min(1, Math.max(0, ((body.density ?? 0.22) - 0.75) * 4));
  return CLEAREST * Math.pow(DENSEST / CLEAREST, hides);
}

/**
 * Fill `out` for an eye in this body, and hand it back. `murk` is how thick it is per metre where that is to be another than what
 * its density says: 0.03 a clear sea, 0.3 a pond, 4 tar. The waves' height over the eye is the caller's to add to `surfaceY`.
 */
export function underLiquid(
  body: WaterBody,
  env: Pick<Environment, 'ambient' | 'directionalColor' | 'directionalDir'>,
  out: UnderLiquid,
  murk: number = murkOf(body),
): UnderLiquid {
  const { deepColor, shallowColor, liquid } = body;
  const sun = Math.max(0, env.directionalDir[1]);
  /* What hides everything is as dark a hand down as it will ever be: no light comes down it, and no glow stands in it. */
  const lets = Math.min(1, Math.max(0, (1 - (body.density ?? 0.22)) * 4));
  for (let c = 0; c < 3; c++) {
    const [deep, shallow] = [deepColor[c] as number, shallowColor[c] as number];
    const day = (env.ambient[c] as number) + 0.3 * sun * (env.directionalColor[c] as number);
    const own = 0.4 * (liquid?.glow?.[c] ?? 0);
    out.color[c] = (0.55 * deep + 0.45 * shallow) * day + own;
    out.surfaceColor[c] = (0.6 * shallow + 0.25 * lets * Math.sqrt(shallow)) * day + own;
    out.sunGlow.color[c] = 0.3 * lets * Math.sqrt(shallow) * (env.directionalColor[c] as number);
    out.absorption[c] =
      liquid === undefined ? ((TAKES[c] as number) * murk) / CLEAREST : 0.4 * murk;
  }
  out.surfaceY = body.level;
  out.fogDensity = murk;
  out.index = liquid?.index ?? 1.333;
  return out;
}
