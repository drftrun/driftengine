/**
 * Several garments' packs as one set of buffers, so that one dispatch solves a colour of one kind of
 * constraint for every garment at once: `packCloth`'s sections laid end to end, and each kind's
 * records regrouped so a colour of all of them is one range.
 *
 * **Why regrouping by colour keeps each garment's solve.** A batch is a set of constraints that share
 * no movable particle, and two garments share no particle at all, so colour `b` of every garment is
 * still such a set. Each garment's own colours still run in its own order, 0 then 1 then 2, so it is
 * solved exactly as it would be alone: the CPU solver, which steps garments one at a time, is the
 * reference for every one of them.
 *
 * **Every index a record or a static holds is the set's**: a particle is offset by where its garment
 * starts, a joint by where its garment's skin matrices start. A section `packCloth` lays at `s · n`
 * lies at `s · N` here, with a garment's particles at its base inside it, and one more section says
 * which garment each particle is — what a kernel reads its garment's numbers by.
 *
 * **What it gives up**: a colour is dispatched over the most records any garment has in it, so a set
 * of one garment of nine colours and fourteen of three runs nine colours' dispatches for all of them;
 * and a garment joins a set when the set is made, so changing one rebuilds the set.
 */
import { CLOTH_STATIC_FLOATS } from './clothSolvePack.ts';
import type { PackedCloth } from './clothSolvePack.ts';
import { STRAIN_NEAR } from '@driftengine/physics';
import type { ClothUpright } from '@driftengine/physics';

/** Floats of statics a particle in a set: a garment's own, and which garment it is. */
export const CLOTH_SET_STATIC_FLOATS = CLOTH_STATIC_FLOATS + 1;

/** `packCloth`'s sections: where each starts, in particle counts, and its floats a particle. */
const SECTIONS: readonly (readonly [number, number])[] = [
  [0, 1],
  [1, 1],
  [2, 2],
  [4, 2],
  [6, 1],
  [7, 3],
  [10, 3],
  [13, 16],
  [29, 1],
];
/** Where the influences start, and where the garment's index sits, in particle counts. */
const INFLUENCES = 13;
const GARMENT = CLOTH_STATIC_FLOATS;

/** Where one garment sits in a set. */
export interface ClothGarmentRange {
  readonly particleBase: number;
  readonly count: number;
  readonly jointBase: number;
  readonly joints: number;
  readonly colliderBase: number;
  readonly colliders: number;
  /** `packCloth`'s limit flags, the garment's own. */
  readonly limits: number;
  readonly rigged: boolean;
}

export interface PackedClothSet {
  /** Particles across every garment. */
  readonly count: number;
  readonly statics: Float32Array;
  readonly constraints: Uint32Array;
  readonly distances: number;
  readonly bendings: number;
  readonly tethers: number;
  /** Particles kept out of another piece of their garment, and where in `constraints` they and those pieces' triangles begin, in words. */
  readonly asks: number;
  readonly asksAt: number;
  readonly cornersAt: number;
  /** Where each particle's neighbours begin that tell how much it is squeezed, or 0 where no garment is asked. */
  readonly strainAt: number;
  /** Where each particle's first triangle that does not turn inside out is told, and after those the triangles, or 0 where no garment is asked. */
  readonly uprightAt: number;
  /** Each kind's colours across the set: colour `b` of every garment is `[b]` up to `[b + 1]`. */
  readonly distanceBatches: Uint32Array;
  readonly bendingBatches: Uint32Array;
  readonly tetherBatches: Uint32Array;
  /** Skin matrices and colliders across every garment. */
  readonly joints: number;
  readonly colliders: number;
  readonly garments: readonly ClothGarmentRange[];
}

export function packClothSet(packs: readonly PackedCloth[]): PackedClothSet {
  const garments: ClothGarmentRange[] = [];
  let count = 0;
  let joints = 0;
  let colliders = 0;
  for (const pack of packs) {
    garments.push({
      particleBase: count,
      count: pack.count,
      jointBase: joints,
      joints: pack.joints,
      colliderBase: colliders,
      colliders: pack.colliders,
      limits: pack.limits,
      rigged: pack.rigged,
    });
    count += pack.count;
    joints += pack.joints;
    colliders += pack.colliders;
  }

  const statics = new Float32Array(count * CLOTH_SET_STATIC_FLOATS);
  packs.forEach((pack, g) => {
    const { particleBase: base, count: n, jointBase } = garments[g] as ClothGarmentRange;
    for (const [start, stride] of SECTIONS) {
      const from = pack.statics.subarray(start * n, (start + stride) * n);
      statics.set(from, start * count + base * stride);
    }
    /* Each influence's joint, the set's: four joints, four weights, four joints, four weights. */
    for (let i = 0; i < n; i++) {
      const at = INFLUENCES * count + (base + i) * 16;
      for (let k = 0; k < 4; k++) {
        statics[at + k] = (statics[at + k] as number) + jointBase;
        statics[at + 8 + k] = (statics[at + 8 + k] as number) + jointBase;
      }
    }
    statics.fill(g, GARMENT * count + base, GARMENT * count + base + n);
  });

  const distances = sum(packs, (pack) => pack.distances);
  const bendings = sum(packs, (pack) => pack.bendings);
  const tethers = sum(packs, (pack) => pack.tethers);
  const asks = sum(packs, (pack) => pack.apart?.particles.length ?? 0);
  const corners = sum(packs, (pack) => pack.apart?.cornersFar.length ?? 0);
  const asksAt = distances * 4 + bendings * 6 + tethers * 3;
  const cornersAt = asksAt + asks * ASK_WORDS;
  const isStrained = packs.some((pack) => pack.strained !== null);
  const strainAt = isStrained ? cornersAt + corners * CORNER_WORDS : 0;
  const strainEnd = cornersAt + corners * CORNER_WORDS + (isStrained ? count * STRAIN_NEAR * 3 : 0);
  const turns = sum(packs, (pack) => pack.upright?.triangles.length ?? 0);
  const uprightAt = turns > 0 ? strainEnd : 0;
  const constraints = new Uint32Array(
    strainEnd + (turns > 0 ? count + 1 + turns * UPRIGHT_WORDS : 0),
  );
  writeApart(packs, garments, constraints, asksAt, cornersAt);
  if (isStrained) writeStrained(packs, garments, constraints, strainAt);
  if (turns > 0) writeUpright(packs, garments, constraints, uprightAt, count);
  /* Each kind: where its records start, a record's words, how many of them are particles. */
  const distanceBatches = regroup(packs, garments, constraints, 0, 4, 2, 'distanceBatches');
  const bendingStart = distances * 4;
  const bendingBatches = regroup(
    packs,
    garments,
    constraints,
    bendingStart,
    6,
    4,
    'bendingBatches',
  );
  const tetherStart = bendingStart + bendings * 6;
  const tetherBatches = regroup(packs, garments, constraints, tetherStart, 3, 2, 'tetherBatches');
  return {
    count,
    statics,
    constraints,
    distances,
    bendings,
    tethers,
    asks,
    asksAt,
    cornersAt,
    strainAt,
    uprightAt,
    distanceBatches,
    bendingBatches,
    tetherBatches,
    joints,
    colliders,
    garments,
  };
}

/** Words of a particle that is kept out of another piece: itself, how far along the cloth, two ends of a range of triangles, gap, depth and near. */
const ASK_WORDS = 7;
/** And of a triangle: its three particles, how far along the cloth, and how long it is. */
const CORNER_WORDS = 5;
/** Of one of a particle's triangles: the two others of it, in its order, and what it has to cover. */
const UPRIGHT_WORDS = 3;

/** What of every garment is kept out of itself, by the set's own particles and triangles. */
function writeApart(
  packs: readonly PackedCloth[],
  garments: readonly ClothGarmentRange[],
  words: Uint32Array,
  asksAt: number,
  cornersAt: number,
): void {
  const floats = new Float32Array(words.buffer);
  let [ask, corner] = [asksAt, 0];
  packs.forEach(({ apart }, g) => {
    if (apart === null) return;
    const { particleBase } = garments[g] as ClothGarmentRange;
    apart.particles.forEach((i, k) => {
      words[ask] = i + particleBase;
      floats[ask + 1] = apart.far[k] as number;
      words[ask + 2] = (apart.ranges[k * 2] as number) + corner;
      words[ask + 3] = (apart.ranges[k * 2 + 1] as number) + corner;
      floats.set([apart.gap, apart.depth, apart.near], ask + 4);
      ask += ASK_WORDS;
    });
    apart.cornersFar.forEach((far, t) => {
      const at = cornersAt + corner * CORNER_WORDS;
      for (let c = 0; c < 3; c++)
        words[at + c] = (apart.corners[t * 3 + c] as number) + particleBase;
      floats[at + 3] = far;
      floats[at + 4] = apart.cornersLong[t] as number;
      corner++;
    });
  });
}

/** Every particle's neighbours and their two shares; one of a garment that was not asked is its own neighbour, and says nothing. */
function writeStrained(
  packs: readonly PackedCloth[],
  garments: readonly ClothGarmentRange[],
  words: Uint32Array,
  strainAt: number,
): void {
  const floats = new Float32Array(words.buffer);
  packs.forEach(({ strained, count }, g) => {
    const { particleBase } = garments[g] as ClothGarmentRange;
    for (let k = 0; k < count * STRAIN_NEAR; k++) {
      const at = strainAt + (particleBase * STRAIN_NEAR + k) * 3;
      const own = Math.floor(k / STRAIN_NEAR);
      words[at] = (strained === null ? own : (strained.others[k] as number)) + particleBase;
      floats[at + 1] = strained === null ? 0 : (strained.shares[k * 2] as number);
      floats[at + 2] = strained === null ? 0 : (strained.shares[k * 2 + 1] as number);
    }
  });
}

/**
 * Every triangle that does not turn inside out, three times: by each of its corners, with the other two after it in its order. A particle is written by itself alone, so it
 * asks all of its triangles and not each of them their corners.
 */
function writeUpright(
  packs: readonly PackedCloth[],
  garments: readonly ClothGarmentRange[],
  words: Uint32Array,
  uprightAt: number,
  count: number,
): void {
  const floats = new Float32Array(words.buffer);
  const recordsAt = uprightAt + count + 1;
  let record = 0;
  packs.forEach(({ upright, count: own }, g) => {
    const { particleBase } = garments[g] as ClothGarmentRange;
    const of: number[][] = Array.from({ length: own }, () => []);
    upright?.triangles.forEach((i, corner) => (of[i] as number[]).push(corner));
    of.forEach((corners, i) => {
      words[uprightAt + particleBase + i] = record;
      for (const corner of corners) {
        const t = Math.floor(corner / 3);
        const at = recordsAt + record * UPRIGHT_WORDS;
        for (let k = 1; k < 3; k++)
          words[at + k - 1] =
            ((upright as ClothUpright).triangles[t * 3 + ((corner + k) % 3)] as number) +
            particleBase;
        floats[at + 2] = (upright as ClothUpright).least[t] as number;
        record++;
      }
    });
  });
  words[uprightAt + count] = record;
}

function sum(packs: readonly PackedCloth[], of: (pack: PackedCloth) => number): number {
  let total = 0;
  for (const pack of packs) total += of(pack);
  return total;
}

/** Where one kind's records start in a garment's own pack, in words. */
function kindStart(pack: PackedCloth, kind: BatchKind): number {
  if (kind === 'distanceBatches') return 0;
  if (kind === 'bendingBatches') return pack.distances * 4;
  return pack.distances * 4 + pack.bendings * 6;
}

type BatchKind = 'distanceBatches' | 'bendingBatches' | 'tetherBatches';

/**
 * One kind's records, colour by colour and within a colour garment by garment, into `out` from
 * `start`; each record's first `ids` words offset by its garment's first particle. The set's colours.
 */
function regroup(
  packs: readonly PackedCloth[],
  garments: readonly ClothGarmentRange[],
  out: Uint32Array,
  start: number,
  words: number,
  ids: number,
  kind: BatchKind,
): Uint32Array {
  let colours = 0;
  for (const pack of packs) colours = Math.max(colours, pack[kind].length - 1);
  const batches = new Uint32Array(colours + 1);
  let record = 0;
  for (let b = 0; b < colours; b++) {
    packs.forEach((pack, g) => {
      const own = pack[kind];
      if (b + 1 >= own.length) return;
      const base = (garments[g] as ClothGarmentRange).particleBase;
      const from = kindStart(pack, kind);
      for (let r = own[b] as number; r < (own[b + 1] as number); r++) {
        const src = from + r * words;
        const dst = start + record * words;
        for (let w = 0; w < words; w++) {
          const word = pack.constraints[src + w] as number;
          out[dst + w] = w < ids ? word + base : word;
        }
        record++;
      }
    });
    batches[b + 1] = record;
  }
  return batches;
}
