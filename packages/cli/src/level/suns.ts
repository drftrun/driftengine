/**
 * Whether everything in a place asks one sun. A level is often several files, a square and the rooms under it, each baked and lit for itself; walked through as one, the light in a window, the beam behind it and the shadow on the
 * floor say where the sun is, and where two of them say another place it is seen at once and nobody can name it.
 *
 * What a file says is its own directional light. What it was shaded by may be said nowhere, and is then not known here.
 */
import type { DrftLight } from '@driftengine/drft';
import type { Triple } from '../model/step.ts';
import type { Found } from './check.ts';

export interface SaidSun {
  /** Which file says so, or what the game was told to shade by. */
  readonly by: string;
  /** From the ground toward it. */
  readonly toward: Triple;
}

export const sunsIn = (by: string, lights: readonly DrftLight[]): SaidSun[] =>
  lights.flatMap(({ kind, direction, name }) =>
    kind === 'directional'
      ? [
          {
            by: name === '' ? by : `${by} (${name})`,
            toward: direction.map((x) => -x) as unknown as Triple,
          },
        ]
      : [],
  );

/** As somebody would point: how high it stands, and from where it comes, north as minus z. */
export function inTheSky([x, y, z]: Triple): string {
  const high = Math.round((Math.atan2(y, Math.hypot(x, z)) * 180) / Math.PI);
  const from = ((Math.round((Math.atan2(x, -z) * 180) / Math.PI) % 360) + 360) % 360;
  return `${high}° up, ${['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][Math.round(from / 45) % 8]} (${from}°)`;
}

/** One finding for each sun that is not the first one's. The first is what the others go by: what the game shades by, where that was said. */
export function strangeSuns(suns: readonly SaidSun[], degrees = 3): Found[] {
  const [first, ...others] = suns;
  if (first === undefined) return [];
  return others.flatMap((one): Found[] => {
    const [a, b] = [Math.hypot(...first.toward), Math.hypot(...one.toward)];
    const cos = first.toward.reduce((sum, x, c) => sum + x * one.toward[c]!, 0) / (a * b || 1);
    const apart = (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI;
    if (!(apart > degrees)) return [];
    return [
      {
        kind: 'another sun',
        isWrong: true,
        at: [0, 0, 0],
        part: one.by,
        size: apart,
        says: `its sun is ${inTheSky(one.toward)} and that of ${first.by} is ${inTheSky(first.toward)}, ${Math.round(apart)}° apart. A room under an open place asks that place's sun: bake it, light it and send its beams by the one`,
      },
    ];
  });
}
