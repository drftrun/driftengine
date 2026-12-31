/**
 * Something to wear, out of measurements, on whatever body it is asked for: a top, trousers or a skirt, by how long it is, how much room there is in it and how its hem is folded.
 *
 * A top and trousers are the part of the skin they cover, cut along the line of their edges, lifted off it by the room there is, and drawn smooth where cloth goes straight over a hollow. A skirt is rings from the
 * waist down, as wide as the hips are and wider by its flare. All of it is held by the bones the skin under it is held by, so it moves with them, and **another body is the same garment made again**: nothing of it is fitted by
 * hand that would have to be fitted twice.
 *
 * What it gives up is a tailor: seams that are cut to be seen, a collar, buttons. What would make it wrong is a body whose skin has holes where it was thought nobody would look: `farFrom` says what is inside by the skin there is.
 */
import type { WornCloth } from '@driftengine/assets';
import type { DrftSkin, MeshData } from '@driftengine/drft';
import { measured } from './body.ts';
import type { Measured } from './body.ts';
import { farFrom } from '@driftengine/animation';
import type { PersonJoints } from '@driftengine/animation';
import { besides, cutBy, rimsOf, sheetOf } from './cut.ts';
import { biggest, lifted } from './lift.ts';
import type { V } from './lift.ts';
import { folded, meshOf, smooth } from './sew.ts';
import { ringed } from './skirt.ts';
import { reachOf } from './over.ts';
import type { Sheet } from './cut.ts';
import { Refusal } from '../../task.ts';

export type GarmentKind = 'top' | 'trousers' | 'skirt' | 'belt';
export interface Measures {
  readonly kind: GarmentKind;
  /** From the neck down to its hem for a top, from the waist for the others, in metres. */
  readonly long: number;
  /** From the shoulder along the arm, in metres: 0 is none. */
  readonly sleeves?: number;
  /** How far its neck is open below the neck, in metres. */
  readonly neck?: number;
  /** How far over the hips' joint the waist of trousers or a skirt is. */
  readonly waist?: number;
  /** Air between it and the skin, in metres, and how much more of it there is at the hem. */
  readonly room?: number;
  readonly flare?: number;
  /** How far its edges are folded in. */
  readonly hem?: number;
}
export interface Garment {
  readonly mesh: MeshData;
  /** The triangles of the skin, or of something else that is worn, that are wholly under it and are not seen: by their place in the mesh. None for a skirt. */
  readonly hides: (mesh: MeshData) => Uint32Array;
  /** For each corner how far it is below the edge it hangs from, in metres: what a cloth is held by, and what of it swings. */
  readonly below: Float32Array;
  /** What it swings by, for one that hangs free of the body. */
  readonly cloth?: WornCloth;
}

/** Air between what is worn and what goes over it: a hem that is folded in is behind the cloth there, and has to be off it as well. */
const OVER = 0.007;

/** `worn` is what they have on already, which it goes over: `goes` says of each whether what this covers of it is taken out. */
export function garmentOn(
  skinMesh: MeshData,
  skin: DrftSkin,
  person: PersonJoints,
  {
    kind,
    long,
    sleeves = 0,
    neck = 0.035,
    waist = 0.1,
    room = 0.012,
    flare = 0,
    hem = 0.018,
  }: Measures,
  worn: readonly { readonly mesh: MeshData; readonly goes: boolean }[] = [],
): Garment {
  const whole = sheetOf(skinMesh);
  const who = measured(skin, person);
  const { neckAt, hipY, limbs, head, alongArm } = who;
  const top = kind === 'top' ? neckAt[1] : hipY + waist;
  const low = top - long;
  const roundNeck = (x: number, y: number, z: number): number =>
    Math.hypot(x - neckAt[0], (y - neckAt[1]) * 0.75, z - neckAt[2]) - (0.062 + neck);
  /** How far inside of the line of every edge each corner of something is. */
  const inside = ({ positions, held }: Sheet): Float64Array =>
    Float64Array.from(held, (own, v) => {
      const share = (of: readonly boolean[]): number => {
        let sum = 0;
        for (const [j, w] of own) if (of[j]) sum += w;
        return sum;
      };
      const q: V = [positions[v * 3]!, positions[v * 3 + 1]!, positions[v * 3 + 2]!];
      let is = Math.min(q[1] - low, share(head) > 0.02 ? -1 : 1);
      for (const { line, own: arm, hand, foot } of limbs) {
        const much = share(arm);
        /* A leg ends where a foot begins, however long it was asked for. */
        if (kind !== 'top') is = Math.min(is, 0.5 - much, 0.5 - share(foot));
        else if (much > 0.5)
          is = Math.min(is, (sleeves > 0.02 ? sleeves : 0.02) - alongArm(line, q));
        if (share(hand) > 0.5) is = Math.min(is, -1);
      }
      /* Round the neck, as far out as it is open. */
      return kind === 'top'
        ? Math.min(is, roundNeck(...q), neckAt[1] + 0.02 - q[1])
        : Math.min(is, top - q[1]);
    });
  /* What is a good way inside of every edge is not seen, and what is not there does not come through. */
  const hides = (mesh: MeshData): Uint32Array => {
    if (kind === 'skirt' || kind === 'belt') return new Uint32Array(0);
    const own = sheetOf(mesh, false);
    const field = inside(own);
    const out: number[] = [];
    for (let t = 0; t < own.indices.length; t += 3)
      if ([0, 1, 2].every((k) => field[own.indices[t + k]!]! > 0.03)) out.push(t / 3);
    return Uint32Array.from(out);
  };
  /** Which way an edge does not go: a hem and a waist stay as high as they were cut, a cuff as far along its arm. The skin faces upwards over the hips, and a hem that goes out the way it faces rides up. */
  const keepsTo = (x: number, y: number, z: number): V | null => {
    if (Math.abs(y - low) < 0.004 || (kind !== 'top' && Math.abs(y - top) < 0.004))
      return [0, 1, 0];
    if (kind !== 'top') return null;
    for (const { line } of limbs) {
      if (Math.sign(line[1][0] - line[0][0]) !== Math.sign(x - neckAt[0])) continue;
      if (Math.abs(alongArm(line, [x, y, z]) - Math.max(0.02, sleeves)) > 0.006) continue;
      const isUpper = Math.hypot(...line[1].map((c, k) => c - line[0][k]!)) > sleeves;
      const [from, to] = isUpper ? [line[0], line[1]] : [line[1], line[2]];
      const way = to.map((c, k) => c - from[k]!);
      const l = Math.hypot(...way) || 1;
      return way.map((c) => c / l) as unknown as V;
    }
    return null;
  };
  let sheet: Sheet;
  let isBelow: number[];
  let cloth: WornCloth | undefined;
  if (kind === 'skirt' || kind === 'belt')
    ({ sheet, isBelow, cloth } = ringed([whole, ...worn.map(({ mesh }) => sheetOf(mesh))], who, {
      top,
      low,
      room: worn.length > 0 ? Math.max(room, OVER) : room,
      flare,
      isStiff: kind === 'belt',
    }));
  else {
    /* An open edge of the skin where this would be is a hole, and there would be one in this. */
    const own = inside(whole);
    const hole = rimsOf(whole).find(
      (ring) => ring.length > 12 && ring.every((v) => own[v]! > 0.004),
    );
    if (hole !== undefined) {
      const y = hole.reduce((sum, v) => sum + whole.positions[v * 3 + 1]!, 0) / hole.length;
      throw new Refusal(
        `The skin has a hole at ${y.toFixed(2)} m, where this would be worn, so it cannot be cut from it`,
        {
          fix: 'Dress a body whose skin is whole: "person" with "top": "none" and "bottoms": "none", or one that was exported without its clothes',
        },
      );
    }
    sheet = cutBy(whole, own);
    if (sheet.indices.length === 0)
      throw new Refusal('There is nothing of the body where this would be worn', {
        fix: 'Its measures are in metres: a top that ends at the hips is about 0.6 long',
      });
    sheet = biggest(sheet);
    /* Lower than where the legs part it has a hem round each of them. */
    const hems = rimsOf(sheet).filter((ring) =>
      ring.every((v) => Math.abs(sheet.positions[v * 3 + 1]! - low) < 0.001),
    );
    if (kind === 'top' && hems.length > 1)
      throw new Refusal(
        `A top ${long} m long goes past where the legs part, and would be cut round each of them`,
        {
          fix: `End it at about ${(top - hipY + 0.06).toFixed(2)} m and put a skirt of the same colour under it: a coat is the two of them`,
        },
      );
    isBelow = sheet.held.map((_, v) => {
      const [x, y, z] = [0, 1, 2].map((c) => sheet.positions[v * 3 + c]!) as [
        number,
        number,
        number,
      ];
      return Math.max(0, kind === 'top' ? roundNeck(x, y, z) : top - y);
    });
    const inner = inside(sheet);
    const next = besides(sheet);
    /* As far off the skin as it asks for, and over whatever is worn: all of that near its own edges, and none of it farther in, where it is taken out. */
    let least = Float32Array.from(inner, () => Math.max(0.003, room * 0.6));
    for (const { mesh, goes } of worn)
      reachOf(sheet, mesh).forEach((reach, v) => {
        if (reach > 0)
          least[v] = Math.max(
            least[v]!,
            (reach + OVER) * (goes ? 1 - smooth((inner[v]! - 0.04) / 0.08) : 1),
          );
      });
    /* Cloth goes over an edge in a slope. */
    for (let round = 0; round < 4; round += 1)
      least = least.map((own, v) =>
        Math.max(own, next[v]!.reduce((sum, w) => sum + least[w]!, own) / (next[v]!.length + 1)),
      );
    lifted(
      sheet,
      farFrom(skinMesh, 0.02 + least.reduce((a, b) => Math.max(a, b), 0)),
      least,
      (v) => Math.max(room, least[v]!) + flare * smooth(isBelow[v]! / Math.max(long, 0.1)),
      keepsTo,
      kind === 'trousers' ? legsOf(sheet, who) : undefined,
    );
  }
  const beside = besides(sheet);
  for (let round = 0; kind !== 'belt' && round < 4; round += 1)
    sheet.held = sheet.held.map((own, v) => mixed([own, ...beside[v]!.map((w) => sheet.held[w]!)]));
  const rims = rimsOf(sheet);
  folded(sheet, isBelow, rims, hem, kind === 'belt' ? 0.005 : undefined);
  return {
    mesh: meshOf(sheet),
    hides,
    below: Float32Array.from(isBelow),
    ...(cloth === undefined ? {} : { cloth }),
  };
}

/** Which leg each corner of trousers goes with, and where the middle between the two is. */
function legsOf({ held }: Sheet, { limbs, thighs }: Measured) {
  const middle = (thighs[0][0] + thighs[1][0]) / 2;
  const side = held.map((own) => {
    const [left, right] = limbs.map(({ leg }) => {
      let sum = 0;
      for (const [j, w] of own) if (leg[j]) sum += w;
      return sum;
    }) as [number, number];
    if (Math.abs(left - right) < 0.1) return 0;
    return Math.sign(thighs[left > right ? 0 : 1][0] - middle);
  });
  return { side, middle };
}

const mixed = (all: readonly ReadonlyMap<number, number>[]): Map<number, number> => {
  const out = new Map<number, number>();
  for (const one of all) for (const [j, w] of one) out.set(j, (out.get(j) ?? 0) + w / all.length);
  return out;
};
