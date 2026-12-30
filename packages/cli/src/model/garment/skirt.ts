/**
 * What goes round both legs or round the waist and is no part of the skin's own shape: a skirt, and a belt. Rings from the top down, each as wide as what of the body and of what is worn is at that height or higher, since
 * cloth hangs and does not go in again.
 *
 * A skirt also gets a net to swing by, because no weights are right for cloth between two legs: they go apart and it is torn, or it stays and they come through it. What its weights say is where it would hang, and `clothNet`
 * does the rest. A belt goes with the hips and nothing else, so it is stiff however anybody bends. What would make it wrong is a body on all fours, whose rings are not level.
 */
import type { WornCloth } from '@driftengine/assets';
import type { Measured } from './body.ts';
import type { Sheet } from './cut.ts';
import { facing, smooth } from './sew.ts';

export interface Ringed {
  readonly top: number;
  readonly low: number;
  readonly room: number;
  readonly flare: number;
  readonly isStiff: boolean;
}
/** Points round it, and how far apart its rings are: two centimetres and a bit. */
const ROUND = 72;
const APART = 0.022;
/** How many of them the net has one for: about four centimetres, which is what a phone can swing. */
const [NET_ROUND, NET_DOWN] = [3, 2] as const;

export function ringed(
  bodies: readonly Sheet[],
  { thighs, hipY, hips, limbs, sides }: Measured,
  { top, low, room, flare, isStiff }: Ringed,
): { readonly sheet: Sheet; readonly isBelow: number[]; readonly cloth: WornCloth | undefined } {
  const rows = Math.max(isStiff ? 1 : 3, Math.ceil((top - low) / APART));
  const middle = [(thighs[0][0] + thighs[1][0]) / 2, (thighs[0][2] + thighs[1][2]) / 2] as const;
  const sheet: Sheet = { positions: [], normals: [], held: [], indices: [] };
  const isBelow: number[] = [];
  const wide = new Float64Array(ROUND);
  /* What of anything there is near its rings, without hands: they hang beside hips, and nobody's skirt is measured round them. */
  const near: [x: number, y: number, z: number][] = [];
  for (const { positions, held } of bodies)
    held.forEach((own, v) => {
      const [x, y, z] = [
        positions[v * 3]! - middle[0],
        positions[v * 3 + 1]!,
        positions[v * 3 + 2]! - middle[1],
      ];
      if (y < low - 0.04 || y > top + 0.04 || Math.hypot(x, z) > 0.45) return;
      if (limbs.some((limb) => [...own].some(([j, w]) => limb.own[j] === true && w > 0.2))) return;
      near.push([x, y, z]);
    });
  const wayOf = Array.from({ length: ROUND }, (_, k): readonly [number, number] => {
    const a = (k / ROUND) * Math.PI * 2;
    return [Math.cos(a), Math.sin(a)];
  });
  for (let r = 0; r <= rows; r += 1) {
    const y = top - ((top - low) * r) / rows;
    const now = new Float64Array(ROUND);
    for (const [px, py, pz] of near)
      if (Math.abs(py - y) < 0.015)
        /* As far as it reaches that way: between two legs it is where a string round both would be. */
        wayOf.forEach(([cx, cz], k) => {
          now[k] = Math.max(now[k]!, px * cx + pz * cz);
        });
    now.forEach((reach, k) => {
      wide[k] = Math.max(wide[k]!, reach + room);
    });
    wayOf.forEach(([cx, cz], k) => {
      const even = (wide[(k + ROUND - 1) % ROUND]! + wide[k]! * 2 + wide[(k + 1) % ROUND]!) / 4;
      const l = even + flare * ((top - y) / Math.max(1e-6, top - low));
      sheet.positions.push(middle[0] + cx * l, y, middle[1] + cz * l);
      sheet.normals.push(cx, 0, cz);
      /* It goes with the hips, and lower down half with the thigh it is over: in the middle with both of them, which is with neither when they walk. */
      const leg = isStiff ? 0 : 0.6 * smooth((hipY + 0.03 - y) / 0.22);
      const left = smooth(0.5 + (cx * Math.sign(thighs[0][0] - thighs[1][0])) / 1.2);
      sheet.held.push(
        new Map([
          [hips, 1 - leg],
          ...(leg > 0
            ? ([
                [sides[0], leg * left],
                [sides[1], leg * (1 - left)],
              ] as const)
            : []),
        ]),
      );
      isBelow.push(top - y);
    });
  }
  for (let r = 0; r < rows; r += 1)
    for (let k = 0; k < ROUND; k += 1) {
      const [a, b] = [r * ROUND + k, r * ROUND + ((k + 1) % ROUND)];
      sheet.indices.push(a, b, a + ROUND, b, b + ROUND, a + ROUND);
    }
  facing(sheet);
  return { sheet, isBelow, cloth: isStiff ? undefined : netOf(sheet, rows) };
}

/** Every other ring and every third point of it. The hem is always one of them, or what is drawn below the net would hang from nothing. */
function netOf({ positions, held, indices }: Sheet, rows: number): WornCloth {
  const down: number[] = [];
  for (let r = 0; r < rows; r += NET_DOWN) down.push(r);
  if (rows - down.at(-1)! < NET_DOWN && down.length > 2) down.pop();
  down.push(rows);
  const across = ROUND / NET_ROUND;
  const from = down.flatMap((r) =>
    Array.from({ length: across }, (_, k) => r * ROUND + k * NET_ROUND),
  );
  /* Wound as what is drawn is: the first triangle says which way. */
  const turned = indices[1]! !== 1;
  const triangles: number[] = [];
  for (let r = 0; r + 1 < down.length; r += 1)
    for (let k = 0; k < across; k += 1) {
      const [a, b, c, d] = [
        r * across + k,
        r * across + ((k + 1) % across),
        (r + 1) * across + k,
        (r + 1) * across + ((k + 1) % across),
      ];
      triangles.push(...(turned ? [a, c, b, b, c, d] : [a, b, c, b, d, c]));
    }
  const [joints, weights] = [new Float32Array(from.length * 4), new Float32Array(from.length * 4)];
  from.forEach((v, i) =>
    [...held[v]!].slice(0, 4).forEach(([j, w], q) => {
      joints[i * 4 + q] = j;
      weights[i * 4 + q] = w;
    }),
  );
  return {
    positions: Float32Array.from(from.flatMap((v) => positions.slice(v * 3, v * 3 + 3))),
    triangles: Uint32Array.from(triangles),
    held: Uint8Array.from(from, (_, i) => (i < across ? 1 : 0)),
    joints,
    weights,
  };
}
