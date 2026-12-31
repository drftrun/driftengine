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
import { fromNeck, measured, napeOf } from './body.ts';
import type { Measured } from './body.ts';
import { farFrom } from '@driftengine/animation';
import type { PersonJoints } from '@driftengine/animation';
import { besides, cutBy, rimsOf, sheetOf } from './cut.ts';
import { evenlyHeld } from './holds.ts';
import { loopsOn, sheetsJoined } from './loops.ts';
import { biggest, lifted } from './lift.ts';
import type { V } from './lift.ts';
import { folded, meshOf, smooth } from './sew.ts';
import { ringed } from './skirt.ts';
import { reachOf } from './over.ts';
import { threadsOf } from './threads.ts';
import { tucked } from './tucked.ts';
import type { Threads } from './threads.ts';
import type { Sheet } from './cut.ts';
import { Refusal } from '../../task.ts';

export type GarmentKind = 'top' | 'trousers' | 'skirt' | 'belt';
export interface Measures {
  readonly kind: GarmentKind;
  /** From the neck down to its hem for a top, from the waist for the others, in metres. */
  readonly long: number;
  /** From the shoulder along the arm, in metres: 0 is none. */
  readonly sleeves?: number;
  /** How far its neck is open below the neck, in metres, and how far behind where that is not the same. */
  readonly neck?: number;
  readonly neckBehind?: number;
  /** How far over the hips' joint the waist of trousers or a skirt is. */
  readonly waist?: number;
  /** Air between it and the skin, in metres, and how much more of it there is at the hem. */
  readonly room?: number;
  readonly flare?: number;
  /** How far its edges are folded in. */
  readonly hem?: number;
  /** How wide a band there is at its edges, a part by itself: at the neck, the hem and the cuffs of a top, and at the waist of anything else. 0 is none. */
  readonly bands?: number;
  /** Whether there are belt loops on its waist: they are with its bands, or that part by themselves. */
  readonly loops?: boolean;
}
export interface Garment {
  readonly mesh: MeshData;
  /** Its bands, where it has some: `mesh` ends where they begin. */
  readonly bands?: MeshData;
  /** The triangles of the skin, or of something else that is worn, that are wholly under it and are not seen: by their place in the mesh. None for a skirt. */
  readonly hides: (mesh: MeshData, deep?: number) => Uint32Array;
  /** Something else that is worn under this, going with it from its edge on in. */
  readonly holds: (mesh: MeshData) => MeshData;
  /** What it swings by, for one that hangs free of the body. */
  readonly cloth?: WornCloth;
}

/** From so far under the hips on down a leg is as loose as it was asked for, in metres. */
const LOOSE = 0.14;
/** A leg ends where this much of the skin goes with the foot: from there on down a foot that is bent comes through whatever ends there. */
const BARE = 0.15;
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
    neckBehind = neck,
    waist = 0.1,
    room = 0.012,
    flare = 0,
    hem = 0.018,
    bands = 0,
    loops = false,
  }: Measures,
  worn: readonly { readonly mesh: MeshData; readonly goes: boolean }[] = [],
): Garment {
  const whole = sheetOf(skinMesh);
  const who = measured(skin, person);
  const { neckAt, headAt, hipY, limbs, head, alongArm } = who;
  const top = kind === 'top' ? neckAt[1] : hipY + waist;
  const low = top - long;
  const { far, middle } = fromNeck(whole, neckAt, headAt);
  /* As far as it is open behind and before, and beside the neck as far as between the two. */
  const open = (z: number): number => {
    const t = Math.max(0, Math.min(1, 0.5 + (z - middle) / 0.12));
    return neckBehind + (neck - neckBehind) * t * t * (3 - 2 * t);
  };
  const evenly = (x: number, y: number, z: number): number => far(x, y, z) - open(z);
  const nape = napeOf(whole, neckAt, headAt, middle, far, neckBehind);
  const roundNeck = (x: number, y: number, z: number): number =>
    Math.max(evenly(x, y, z), nape(x, y, z));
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
        if (kind !== 'top') is = Math.min(is, 0.5 - much, BARE - share(foot));
        else if (much > 0.5)
          is = Math.min(is, (sleeves > 0.02 ? sleeves : 0.02) - alongArm(line, q));
        if (share(hand) > 0.5) is = Math.min(is, -1);
      }
      /* Round the neck, as far out as it is open. */
      return kind === 'top' ? Math.min(is, roundNeck(...q)) : Math.min(is, top - q[1]);
    });
  const placed = ({ positions }: Sheet, v: number): V => [
    positions[v * 3]!,
    positions[v * 3 + 1]!,
    positions[v * 3 + 2]!,
  ];
  /** How far a corner is from the nearest edge that has a band. */
  const edgeFar = (of: Sheet, v: number): number => {
    const q = placed(of, v);
    if (kind !== 'top') return top - q[1];
    let is = Math.min(q[1] - low, roundNeck(...q));
    for (const { line, own: arm } of limbs) {
      let much = 0;
      for (const [j, w] of of.held[v]!) if (arm[j]) much += w;
      if (sleeves > 0.02 && much > 0.5) is = Math.min(is, sleeves - alongArm(line, q));
    }
    return is;
  };
  /* What is a good way inside of every edge is not seen, and what is not there does not come through. */
  const hides = (mesh: MeshData, deep = 0.03): Uint32Array => {
    if (kind === 'skirt' || kind === 'belt') return new Uint32Array(0);
    const own = sheetOf(mesh, false);
    const field = inside(own);
    const out: number[] = [];
    for (let t = 0; t < own.indices.length; t += 3)
      if ([0, 1, 2].every((k) => field[own.indices[t + k]!]! > deep)) out.push(t / 3);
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
      waist: worn.length > 0 ? OVER : 0.004,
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
      /* A band holds what it is at together, so the cloth over it stands out a little. */
      (v) =>
        Math.max(
          bands === 0
            ? room
            : room * (0.45 + 0.55 * smooth((edgeFar(sheet, v) - bands * 0.7) / 0.03)),
          least[v]!,
        ) +
        flare * smooth(isBelow[v]! / Math.max(long, 0.1)),
      keepsTo,
      kind === 'trousers' ? legsOf(sheet, who) : undefined,
    );
  }
  /* Told before anything is moved again: which side of the line of its bands each corner is. */
  const beside = besides(sheet);
  for (let round = 0; kind !== 'belt' && round < 4; round += 1)
    sheet.held = sheet.held.map((own, v) => mixed([own, ...beside[v]!.map((w) => sheet.held[w]!)]));
  /* A wide leg hangs from the thigh and is on no knee: held as finely as the skin under it, a turn of that shin turned a piece of it inside out. */
  const loose = kind === 'trousers' ? Math.min(40, Math.round(flare * 700)) : 0;
  for (let round = 0; round < loose; round += 1)
    sheet.held = sheet.held.map((own, v) =>
      sheet.positions[v * 3 + 1]! > hipY - LOOSE
        ? own
        : mixed([own, ...beside[v]!.map((w) => sheet.held[w]!)]),
    );
  /* A hem that ends below the hips goes with either thigh, and evened as strictly as an armpit it goes with neither, and both come through it. */
  if (kind === 'top' || kind === 'trousers')
    evenlyHeld(sheet, skin, (_, y) => (kind === 'top' && y < hipY + 0.06 ? 2.2 : 1));
  const rims = rimsOf(sheet);
  folded(sheet, isBelow, rims, hem, kind === 'belt' ? 0.005 : undefined);
  const armShare = (own: ReadonlyMap<number, number>): number => {
    let sum = 0;
    for (const [j, w] of own) if (limbs.some(({ own: arm }) => arm[j])) sum += w;
    return sum;
  };
  const holding = (outer: readonly MeshData[]) => (inner: MeshData) =>
    tucked(
      inner,
      outer,
      (_, y) => (kind === 'top' ? y - low : kind === 'belt' ? Math.min(top - y, y - low) : top - y),
      armShare,
    );
  const threads = (of: Sheet, isBand = false): Threads =>
    threadsOf(
      of,
      who,
      kind === 'top',
      isBand && kind === 'top'
        ? {
            far,
            middle,
            isNear: (v) => roundNeck(...placed(of, v)) < Math.max(bands, hem + 0.004) + 0.012,
          }
        : null,
    );
  const loopsAt = (of: readonly MeshData[]): Sheet =>
    loopsOn(of, top, top - Math.max(bands, 0.036), [
      (who.thighs[0][0] + who.thighs[1][0]) / 2,
      (who.thighs[0][2] + who.thighs[1][2]) / 2,
    ]);
  if (bands > 0 && kind !== 'belt') {
    /* As wide as its hem at the least, or what is folded in shows under it. */
    const wide = Math.max(bands, hem + 0.004);
    const field = Float64Array.from(sheet.held, (_, v) => wide - edgeFar(sheet, v));
    const [band, rest] = [
      cutBy(sheet, field),
      cutBy(
        sheet,
        field.map((x) => -x),
      ),
    ];
    if (band.indices.length > 0 && rest.indices.length > 0) {
      const mesh = meshOf(rest, threads(rest));
      const plain = meshOf(band, threads(band, true));
      const looped = loops && kind !== 'top' ? sheetsJoined(band, loopsAt([mesh, plain])) : band;
      const bandMesh = looped === band ? plain : meshOf(looped, threads(looped, true));
      return {
        mesh,
        bands: bandMesh,
        hides,
        holds: holding([mesh, bandMesh]),
        ...(cloth === undefined ? {} : { cloth }),
      };
    }
  }
  const mesh = meshOf(sheet, kind === 'belt' ? undefined : threads(sheet));
  const stands = loops && (kind === 'trousers' || kind === 'skirt') ? loopsAt([mesh]) : null;
  return {
    mesh,
    ...(stands === null ? {} : { bands: meshOf(stands, threads(stands)) }),
    hides,
    holds: holding([mesh]),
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
