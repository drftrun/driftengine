/**
 * Keeping skin off an eyeball: no triangle of a lid comes nearer to the middle of the ball than it may.
 *
 * It goes by triangles and not by points, because the middle of a triangle whose corners all lie on a ball is inside it, and that is where an eye shines
 * through a lid. Each that is too near is lifted by the corners nearest to where it is, no more than it has to be.
 */
import type { Place } from './head.ts';
import { cross, dot, less, placeAt } from './head.ts';

/** How near a triangle comes to a place, and how much of each corner that point of it is. */
function nearest(p: Place, a: Place, b: Place, c: Place): readonly [number, Place] {
  const [ab, ac, ap] = [less(b, a), less(c, a), less(p, a)];
  const [bp, cp] = [less(p, b), less(p, c)];
  const [d1, d2, d3, d4, d5, d6] = [
    dot(ab, ap),
    dot(ac, ap),
    dot(ab, bp),
    dot(ac, bp),
    dot(ab, cp),
    dot(ac, cp),
  ];
  const [va, vb, vc] = [d3 * d6 - d5 * d4, d5 * d2 - d1 * d6, d1 * d4 - d3 * d2];
  let of: Place;
  if (d1 <= 0 && d2 <= 0) of = [1, 0, 0];
  else if (d3 >= 0 && d4 <= d3) of = [0, 1, 0];
  else if (d6 >= 0 && d5 <= d6) of = [0, 0, 1];
  else if (vc <= 0 && d1 >= 0 && d3 <= 0) of = [1 - d1 / (d1 - d3), d1 / (d1 - d3), 0];
  else if (vb <= 0 && d2 >= 0 && d6 <= 0) of = [1 - d2 / (d2 - d6), 0, d2 / (d2 - d6)];
  else if (va <= 0 && d4 >= d3 && d5 >= d6) {
    const t = (d4 - d3) / (d4 - d3 + (d5 - d6));
    of = [0, 1 - t, t];
  } else {
    const sum = va + vb + vc;
    of = [va / sum, vb / sum, vc / sum];
  }
  const at = (k: 0 | 1 | 2): number => a[k] * of[0] + b[k] * of[1] + c[k] * of[2] - p[k];
  return [Math.hypot(at(0), at(1), at(2)), of];
}

/** Which points are in one place, by the number of the first of them: a seam in the picture is one skin. */
export function spotsOf(at: ArrayLike<number>): Int32Array {
  const first = new Map<string, number>();
  return Int32Array.from({ length: at.length / 3 }, (_, v) => {
    /* `+ 0` has a nought below nought where one above it is. */
    const key = placeAt(at, v)
      .map((x) => x + 0)
      .join();
    const spot = first.get(key) ?? v;
    first.set(key, spot);
    return spot;
  });
}

/** The skin round one eye, as triangles that may not come into its ball. */
export class OffTheBall {
  private readonly triangles: Uint32Array;

  constructor(
    at: ArrayLike<number>,
    indices: Uint32Array,
    private readonly spots: Int32Array,
    middle: Place,
    radius: number,
  ) {
    const own: number[] = [];
    for (let t = 0; t < indices.length; t += 3) {
      const near = [0, 1, 2].some(
        (c) => Math.hypot(...less(placeAt(at, indices[t + c] as number), middle)) < 1.9 * radius,
      );
      if (near) for (let c = 0; c < 3; c += 1) own.push(indices[t + c] as number);
    }
    this.triangles = Uint32Array.from(own);
  }

  /** How near to the middle each of them comes, or `Infinity` for one that does not cover the ball but looks at it: the back of a socket. */
  clear(at: ArrayLike<number>, middle: Place): Float64Array {
    return Float64Array.from({ length: this.triangles.length / 3 }, (_, t) => {
      const [a, b, c] = this.corners(at, t);
      return covers(a, b, c, middle) ? nearest(middle, a, b, c)[0] : Infinity;
    });
  }

  /** Lift whatever is nearer to the middle than `least` says for it, in place. */
  lift(at: Float64Array, middle: Place, least: (triangle: number) => number): void {
    const { triangles, spots } = this;
    for (let round = 0; round < 12; round += 1) {
      const by = new Map<number, number>();
      for (let t = 0; t < triangles.length / 3; t += 1) {
        const [a, b, c] = this.corners(at, t);
        if (!covers(a, b, c, middle)) continue;
        const [far, of] = nearest(middle, a, b, c);
        const wants = least(t) - far;
        if (!(wants > 1e-6 * far)) continue;
        const all = of[0] ** 2 + of[1] ** 2 + of[2] ** 2;
        of.forEach((much, k) => {
          const spot = spots[triangles[t * 3 + k] as number] as number;
          by.set(spot, Math.max(by.get(spot) ?? 0, (much * wants) / all));
        });
      }
      if (by.size === 0) return;
      for (const v of new Set(triangles)) {
        const much = by.get(spots[v] as number);
        if (much === undefined) continue;
        const d = less(placeAt(at, v), middle);
        const longer = 1 + much / Math.hypot(...d);
        for (let k = 0; k < 3; k += 1)
          at[v * 3 + k] = (middle[k] as number) + (d[k] as number) * longer;
      }
    }
  }

  private corners(at: ArrayLike<number>, t: number): [Place, Place, Place] {
    const o = t * 3;
    return [0, 1, 2].map((k) => placeAt(at, this.triangles[o + k] as number)) as [
      Place,
      Place,
      Place,
    ];
  }
}

const covers = (a: Place, b: Place, c: Place, middle: Place): boolean =>
  dot(cross(less(b, a), less(c, a)), less(a, middle)) > 0;
