/**
 * Belt loops: strips of cloth that stand on a waistband, five round it. One responsibility: where each is and what holds it, told of the garment they are on.
 *
 * They are built and not drawn, since a belt goes through them and they are seen from the side. What it gives up is that they bend with a belt. What would make it wrong is a waist that
 * is not round somebody.
 */
import type { MeshData } from '@driftengine/drft';
import type { Sheet } from './cut.ts';
import { sheetOf } from './cut.ts';
import { nearestOn } from './holds.ts';
import type { OnCloth } from './holds.ts';

/** Where they are round a waist, from the middle before to either side, in radians: two before, two at the sides and one behind. */
const ROUND = [0.55, -0.55, 1.75, -1.75, Math.PI];
/** Half as wide as one is, how far it stands off, and how much longer it is than what it goes over, in metres. */
const [HALF, OFF, MORE] = [0.005, 0.0045, 0.006];
const ROWS = 6;

type V = readonly [number, number, number];

/** `from` and `to` are how high they go and how low, `middle` what the waist goes round. */
export function loopsOn(
  cloth: readonly MeshData[],
  from: number,
  to: number,
  middle: readonly [x: number, z: number],
): Sheet {
  const out: Sheet = { positions: [], normals: [], held: [], indices: [] };
  const over = cloth.map((mesh) => nearestOn(sheetOf(mesh), 0.05));
  for (const turn of ROUND) {
    const way: V = [Math.sin(turn), 0, Math.cos(turn)];
    const aside: V = [way[2], 0, -way[0]];
    const first = out.held.length;
    let rows = 0;
    for (let k = 0; k <= ROWS; k += 1) {
      const y = from + MORE / 2 - ((from - to + MORE) * k) / ROWS;
      const high = Math.max(to + 0.001, Math.min(from - 0.001, y));
      /* The outermost of the cloth on that side at that height: come nearer from outside until there is some, and then straight at it. */
      const both = [-1, 1].map((s) => {
        const at = (far: number): V => [
          middle[0] + way[0] * far + aside[0] * HALF * s,
          high,
          middle[1] + way[2] * far + aside[2] * HALF * s,
        ];
        const nearest = (q: V): OnCloth | undefined =>
          over.flatMap((of) => of(...q) ?? []).sort((a, b) => apart(a.at, q) - apart(b.at, q))[0];
        let far = 0.5;
        let found = nearest(at(far));
        while (found === undefined && far > 0) found = nearest(at((far -= 0.02)));
        if (found === undefined) return undefined;
        const out = (found.at[0] - middle[0]) * way[0] + (found.at[2] - middle[1]) * way[2];
        return nearest(at(out + 0.004)) ?? found;
      });
      const [left, right] = both;
      if (left === undefined || right === undefined) continue;
      rows += 1;
      /* It lies on the cloth at either end and stands off it between them. */
      const t = k / ROWS;
      const stands = OFF * Math.min(1, 6 * Math.min(t, 1 - t)) + 0.0012;
      for (const [of, s, isOut] of [
        [left, -1, false],
        [left, -1, true],
        [right, 1, true],
        [right, 1, false],
      ] as const) {
        const by = isOut ? stands : -0.0005;
        out.positions.push(of.at[0] + way[0] * by, y, of.at[2] + way[2] * by);
        const n = [0, 1, 2].map(
          (c) => way[c]! * (isOut ? 1 : 0.2) + aside[c]! * s * (isOut ? 0.5 : 1),
        );
        const long = Math.hypot(...n);
        out.normals.push(...n.map((x) => x / long));
        out.held.push(new Map(of.held));
      }
    }
    for (let k = 0; k + 1 < rows; k += 1)
      for (let c = 0; c < 3; c += 1) {
        const a = first + k * 4 + c;
        out.indices.push(a, a + 4, a + 1, a + 1, a + 4, a + 5);
      }
  }
  return out;
}

const apart = (a: V, b: V): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** Two sheets as one. */
export function sheetsJoined(a: Sheet, b: Sheet): Sheet {
  const n = a.held.length;
  return {
    positions: [...a.positions, ...b.positions],
    normals: [...a.normals, ...b.normals],
    held: [...a.held, ...b.held],
    indices: [...a.indices, ...b.indices.map((v) => v + n)],
  };
}
