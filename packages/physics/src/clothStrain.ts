/**
 * How much a garment is squeezed or drawn out at each of its particles, along the two ways its cloth runs: what small folds are drawn by.
 *
 * **A net four centimetres wide has no wrinkles in it.** Where a sleeve is pushed up it is only shorter there than it was made, and that is what a surface can
 * go by: a map of folds blended in where cloth is squeezed, and out where it is pulled. The two ways are told apart, since a sleeve that is pushed up has folds
 * round the arm and none along it.
 *
 * **As the net is now, against how it was made**: where each particle's neighbours are says what has become of a step along `u` and of one along `v`, each a
 * sum of a few places with numbers that are worked out once. So it is little to ask, and the same on the device.
 *
 * What it gives up: a particle with its neighbours all in one line, as at the end of a thread, says nothing; and a seam in the picture's coordinates is not
 * looked across.
 */
import type { SkinnedClothSetup } from './skinnedClothSetup.ts';

/** Which way a garment's cloth runs. */
export interface ClothStrain {
  /**
   * Two floats a particle: where it is in the garment's own picture, whose folds are drawn by this. Only which way they run counts, and not how large they are. A
   * particle on a seam has one of the two it could have.
   */
  readonly uvs: Float32Array;
}

/** So many neighbours are asked of each particle. */
export const STRAIN_NEAR = 8;
/** Both solvers' own form of it: for every particle `STRAIN_NEAR` others, and how much of each goes into a step along u and one along v. */
export interface ClothStrained {
  readonly others: Uint32Array;
  /** Two a neighbour: such that the sum is as long as 1 where nothing is squeezed. */
  readonly shares: Float32Array;
}

/** Another whose step in the picture is so many times what the rest of them have is across a seam of it. */
const SEAM = 2.5;

/**
 * How each particle of a garment is told how much it is squeezed, out of where it is in the garment's picture, or null where its set-up does
 * not say `strain`. What `SkinnedCloth` and the device's solver both work by; a game has no need of it.
 */
export function clothStrained(setup: SkinnedClothSetup): ClothStrained | null {
  if (setup.strain === undefined) return null;
  const { uvs } = setup.strain;
  const { positions, distance } = setup;
  const count = positions.length / 3;
  const near: { other: number; long: number }[][] = Array.from({ length: count }, () => []);
  distance.rest.forEach((long, k) => {
    const [a, b] = [distance.pairs[k * 2] as number, distance.pairs[k * 2 + 1] as number];
    near[a]?.push({ other: b, long });
    near[b]?.push({ other: a, long });
  });
  const others = new Uint32Array(count * STRAIN_NEAR);
  const shares = new Float32Array(count * STRAIN_NEAR * 2);
  for (let i = 0; i < count; i += 1) {
    for (let k = 0; k < STRAIN_NEAR; k += 1) others[i * STRAIN_NEAR + k] = i;
    const step = (other: number): [number, number] => [
      (uvs[other * 2] as number) - (uvs[i * 2] as number),
      (uvs[other * 2 + 1] as number) - (uvs[i * 2 + 1] as number),
    ];
    const all = (near[i] as { other: number; long: number }[]).map(({ other, long }) => {
      const [u, v] = step(other);
      return { other, long, u, v, scale: Math.sqrt(u * u + v * v) / Math.max(long, 1e-9) };
    });
    const scales = all.map(({ scale }) => scale).sort((a, b) => a - b);
    const usual = scales[Math.floor(scales.length / 2)] ?? 0;
    const round = all
      .filter(({ scale }) => scale > 0 && scale < usual * SEAM)
      .sort((a, b) => a.long - b.long)
      .slice(0, STRAIN_NEAR);
    /* The least squares that take a step in the picture to one in the room. */
    let [uu, uv, vv] = [0, 0, 0];
    for (const { u, v } of round) {
      uu += u * u;
      uv += u * v;
      vv += v * v;
    }
    const flat = uu * vv - uv * uv;
    if (!(flat > (uu + vv) * (uu + vv) * 1e-4)) continue;
    const parts = round.map(({ other, u, v }) => ({
      other,
      of: [(vv * u - uv * v) / flat, (uu * v - uv * u) / flat] as const,
    }));
    for (const way of [0, 1] as const) {
      const sum = [0, 1, 2].map((c) =>
        parts.reduce(
          (all_, { other, of }) =>
            all_ +
            of[way] * ((positions[other * 3 + c] as number) - (positions[i * 3 + c] as number)),
          0,
        ),
      );
      const long = Math.sqrt(sum.reduce((all_, x) => all_ + x * x, 0));
      parts.forEach(({ other, of }, k) => {
        others[i * STRAIN_NEAR + k] = other;
        shares[(i * STRAIN_NEAR + k) * 2 + way] = long > 1e-9 ? of[way] / long : 0;
      });
    }
  }
  return { others, shares };
}

/**
 * How much longer or shorter the cloth is at every particle than it was made, as a share of that, along u and along v: two floats a particle into `out`. −0.2 is
 * a fifth shorter. 0 for one that says nothing.
 */
export function strainAt(
  { others, shares }: ClothStrained,
  position: Float32Array,
  out: Float32Array,
): void {
  for (let i = 0; i < out.length / 2; i += 1)
    for (let way = 0; way < 2; way += 1) {
      let x = 0;
      let y = 0;
      let z = 0;
      for (let k = i * STRAIN_NEAR; k < (i + 1) * STRAIN_NEAR; k += 1) {
        const share = shares[k * 2 + way] as number;
        const o = (others[k] as number) * 3;
        x += share * ((position[o] as number) - (position[i * 3] as number));
        y += share * ((position[o + 1] as number) - (position[i * 3 + 1] as number));
        z += share * ((position[o + 2] as number) - (position[i * 3 + 2] as number));
      }
      const long = Math.sqrt(x * x + y * y + z * z);
      out[i * 2 + way] = long > 0 ? long - 1 : 0;
    }
}

/**
 * One number of the two for what is drawn: above 0 as much as it is squeezed along u, and below 0 along v. Folds run one way at a place, across the way it
 * is squeezed the most, and what is squeezed both ways alike has none that a map of folds would show.
 */
export const foldsOf = (u: number, v: number): number => Math.max(0, -u) - Math.max(0, -v);
