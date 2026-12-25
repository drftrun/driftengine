/**
 * What of one garment is kept out of the rest of it: a sleeve out of the side it hangs against, a trouser leg out of the other.
 *
 * **Told by groups and not found.** Whoever makes a garment knows which of its pieces meet, and that is two or four pairs of a few hundred
 * particles, where a search of every particle against every other has to be paid for all of it in every step.
 *
 * **A particle against the triangles of the other group, and by the side it is on.** A garment's net is coarse, four centimetres and more, so points
 * that kept each other at a distance would have to be that far apart for nothing to slip between them, and a sleeve would stand off the ribs. A
 * triangle has no gaps, and it faces out: what is behind it is in, whichever way it came there, and comes out on the side it belongs to.
 *
 * Each particle moves itself alone and by its share, since the other group is asked in its turn. So nothing is added up from many places, the order
 * does not matter, and the device does the same as this.
 *
 * **Of a sleeve only the half that faces the ribs**: what is through that and nearer to the far wall of it would come out there.
 *
 * What it gives up: cloth slides on cloth without rubbing, and what is in deeper than `depth` stays, since from there nobody can tell which way it
 * came. What would make it wrong is a garment that is worn inside out: its triangles have to face away from whoever wears it.
 */
import { lengthOf } from './lengthOf.ts';
import type { SkinnedClothSetup } from './skinnedClothSetup.ts';

/** Which pieces of a garment are kept out of each other. */
export interface ClothSelfCollision {
  /** The garment's triangles, three particles each, which face away from whoever wears it, as its normals do. */
  readonly triangles: Uint32Array;
  /** Which piece each particle is of, by any number; 0 is none that is asked about. */
  readonly groups: Uint8Array;
  /** The pieces that are kept out of each other, two and two. */
  readonly pairs: readonly (readonly [number, number])[];
  /** How far they are kept apart, in metres. 0.004 unless said. */
  readonly gap?: number;
  /** How deep in a piece is still brought out of it, in metres. 0.05 unless said. */
  readonly depth?: number;
  /**
   * How near along the cloth two places are that are left alone, in metres: beside the seam of an armpit the one is the other's neighbour, and folds as cloth
   * does. Twice as far as two particles are apart unless said.
   */
  readonly near?: number;
}

/** Both solvers' own form of it: every particle that is asked, and what it is asked of. */
export interface ClothApart {
  /** The particles, each once. */
  readonly particles: Uint32Array;
  /** Of each, how far along the cloth it is from any it is kept out of, in metres. */
  readonly far: Float32Array;
  /** Of each, which of `corners` it is kept out of: the first triangle, and the one after the last. */
  readonly ranges: Uint32Array;
  /**
   * Triangles, three particles each, those of one group after another's; how far each is along the cloth from whoever asks it; and how far any place on it is
   * from its first corner at the most, in metres.
   */
  readonly corners: Uint32Array;
  readonly cornersFar: Float32Array;
  readonly cornersLong: Float32Array;
  readonly gap: number;
  readonly depth: number;
  readonly near: number;
}

const GAP = 0.004;
const DEPTH = 0.05;
/** A triangle is taken to be no more than so many times as long as it was made: threads hold it to that. */
const DRAWN = 1.2;

/** How a garment is kept out of itself, worked out once, or null where nobody said. */
export function clothApart(setup: SkinnedClothSetup): ClothApart | null {
  const said = setup.selfCollision;
  if (said === undefined) return null;
  const { triangles, groups, pairs, gap = GAP, depth = DEPTH } = said;
  const count = setup.positions.length / 3;
  const { pairs: edges, rest } = setup.distance;
  const mean = rest.reduce((sum, x) => sum + x, 0) / Math.max(1, rest.length);
  const near = said.near ?? mean * 2;
  const others = new Map<number, Set<number>>();
  for (const [a, b] of pairs)
    for (const [one, other] of [
      [a, b],
      [b, a],
    ] as const)
      others.set(one, (others.get(one) ?? new Set()).add(other));

  const particles: number[] = [];
  const far: number[] = [];
  const ranges: number[] = [];
  const corners: number[] = [];
  const cornersFar: number[] = [];
  const cornersLong: number[] = [];
  const at = (i: number, c: number): number => setup.positions[i * 3 + c] as number;
  const long = (a: number, b: number): number =>
    lengthOf(at(a, 0) - at(b, 0), at(a, 1) - at(b, 1), at(a, 2) - at(b, 2));
  for (const [group, its] of [...others].sort(([a], [b]) => a - b)) {
    const isMine = (i: number): boolean => groups[i] === group;
    const isTheirs = (i: number): boolean => its.has(groups[i] as number);
    const toThem = alongCloth(count, edges, rest, isTheirs);
    const toMe = alongCloth(count, edges, rest, isMine);
    const first = corners.length / 3;
    for (let t = 0; t + 2 < triangles.length; t += 3) {
      const three = [triangles[t], triangles[t + 1], triangles[t + 2]] as [number, number, number];
      if (!three.every(isTheirs)) continue;
      corners.push(...three);
      cornersFar.push(Math.min(...three.map((i) => toMe[i] as number)));
      cornersLong.push(Math.max(long(three[0], three[1]), long(three[0], three[2])) * DRAWN);
    }
    const last = corners.length / 3;
    if (last === first) continue;
    for (let i = 0; i < count; i += 1) {
      if (!isMine(i) || (setup.inverseMass[i] as number) === 0) continue;
      particles.push(i);
      far.push(toThem[i] as number);
      ranges.push(first, last);
    }
  }
  /* What cannot be come to along the cloth at all is another piece of it altogether, and as far as anything is told. */
  const told = (x: number): number => Math.min(x, FAR);
  return {
    particles: Uint32Array.from(particles),
    far: Float32Array.from(far, told),
    ranges: Uint32Array.from(ranges),
    corners: Uint32Array.from(corners),
    cornersFar: Float32Array.from(cornersFar, told),
    cornersLong: Float32Array.from(cornersLong),
    gap,
    depth,
    near,
  };
}
const FAR = 1e6;

/**
 * How far every particle is along the threads from the nearest of some, in metres, and which of those that is, into `nearest`; Infinity where no thread
 * goes.
 */
export function alongCloth(
  count: number,
  edges: Uint32Array,
  rest: Float32Array,
  isFrom: (i: number) => boolean,
  nearest?: Int32Array,
): Float64Array {
  const starts = new Uint32Array(count + 1);
  for (const i of edges) starts[i + 1] = (starts[i + 1] as number) + 1;
  for (let i = 0; i < count; i += 1)
    starts[i + 1] = (starts[i + 1] as number) + (starts[i] as number);
  const at = starts.slice();
  const to = new Uint32Array(edges.length);
  const long = new Float32Array(edges.length);
  for (let k = 0; k < rest.length; k += 1) {
    const [a, b] = [edges[k * 2] as number, edges[k * 2 + 1] as number];
    for (const [one, other] of [
      [a, b],
      [b, a],
    ] as const) {
      const slot = at[one] as number;
      to[slot] = other;
      long[slot] = rest[k] as number;
      at[one] = slot + 1;
    }
  }
  const out = new Float64Array(count).fill(Infinity);
  let wave: number[] = [];
  for (let i = 0; i < count; i += 1)
    if (isFrom(i)) {
      out[i] = 0;
      if (nearest !== undefined) nearest[i] = i;
      wave.push(i);
    }
  /* In waves until nothing gets shorter, which for a net is as many as it is particles across. */
  while (wave.length > 0) {
    const next: number[] = [];
    for (const i of wave)
      for (let slot = starts[i] as number; slot < (starts[i + 1] as number); slot += 1) {
        const other = to[slot] as number;
        const way = (out[i] as number) + (long[slot] as number);
        if (way >= (out[other] as number)) continue;
        out[other] = way;
        if (nearest !== undefined) nearest[other] = nearest[i] as number;
        next.push(other);
      }
    wave = next;
  }
  return out;
}

/** What is wrong with what was said of it, by name, or null. */
export function clothApartWrong(setup: SkinnedClothSetup): string | null {
  const said = setup.selfCollision;
  if (said === undefined) return null;
  const count = setup.positions.length / 3;
  const { triangles, groups, pairs, gap = GAP, depth = DEPTH, near = 0 } = said;
  if (groups.length !== count)
    return `selfCollision.groups has ${groups.length} entries for ${count} particles of 1`;
  if (triangles.length % 3 !== 0)
    return `selfCollision.triangles holds ${triangles.length} indices, which is not three a triangle`;
  for (let i = 0; i < triangles.length; i += 1)
    if ((triangles[i] as number) >= count)
      return `selfCollision.triangles[${i}] names particle ${triangles[i]} of ${count}`;
  if (!(gap >= 0) || !(depth > 0) || !(near >= 0))
    return `selfCollision has a gap of ${gap}, a depth of ${depth} and near ${near}: metres, and none less than nothing`;
  const known = new Set(groups);
  for (const pair of pairs) {
    if (pair[0] === pair[1])
      return `selfCollision keeps group ${pair[0]} out of itself: tell the pieces of it apart, and keep those out of each other`;
    for (const group of pair)
      if (group === 0 || !known.has(group))
        return `selfCollision names group ${group}, and no particle is of it`;
  }
  return null;
}

/**
 * Which triangles each particle could come to within a step, so that not all of them are gone through in every substep of it. For a solver that asks one after
 * the other; the device goes through all of them, which is less for it than to remember.
 */
export interface ClothNearby {
  /** How many there are for each particle, or −1 for more than there is room for, which is then asked of all of them. */
  readonly counts: Int32Array;
  readonly lists: Uint32Array;
  /** The middle of every triangle as the step begins, and how far its corners are from there. */
  readonly round: Float32Array;
}
const ROOM = 64;
/** How far two places of a garment come toward each other in a step at the most, in metres: at three metres a second. What is faster is met a step later. */
const COMES = 0.05;
export const clothNearby = ({ particles, cornersFar }: ClothApart): ClothNearby => ({
  counts: new Int32Array(particles.length),
  lists: new Uint32Array(particles.length * ROOM),
  round: new Float32Array(cornersFar.length * 4),
});

/** Find what each could come to in the step that begins, with everything where it is. */
export function findNearby(
  { particles, far, ranges, corners, cornersFar, gap, depth, near }: ClothApart,
  position: Float32Array,
  { counts, lists, round }: ClothNearby,
): void {
  for (let t = 0; t < cornersFar.length; t += 1) {
    const a = (corners[t * 3] as number) * 3;
    const b = (corners[t * 3 + 1] as number) * 3;
    const c = (corners[t * 3 + 2] as number) * 3;
    let wide = 0;
    for (let k = 0; k < 3; k += 1)
      round[t * 4 + k] =
        ((position[a + k] as number) + (position[b + k] as number) + (position[c + k] as number)) /
        3;
    for (let q = a, n = 0; n < 3; n += 1, q = n === 1 ? b : c) {
      const x = (position[q] as number) - (round[t * 4] as number);
      const y = (position[q + 1] as number) - (round[t * 4 + 1] as number);
      const z = (position[q + 2] as number) - (round[t * 4 + 2] as number);
      wide = Math.max(wide, x * x + y * y + z * z);
    }
    round[t * 4 + 3] = depth + gap + COMES + Math.sqrt(wide);
  }
  for (let k = 0; k < particles.length; k += 1) {
    const at = (particles[k] as number) * 3;
    const px = position[at] as number;
    const py = position[at + 1] as number;
    const pz = position[at + 2] as number;
    const own = far[k] as number;
    let count = 0;
    for (let t = ranges[k * 2] as number; t < (ranges[k * 2 + 1] as number); t += 1) {
      if (own + (cornersFar[t] as number) < near) continue;
      const x = px - (round[t * 4] as number);
      const y = py - (round[t * 4 + 1] as number);
      const z = pz - (round[t * 4 + 2] as number);
      const reach = round[t * 4 + 3] as number;
      if (x * x + y * y + z * z > reach * reach) continue;
      if (count === ROOM) {
        count = -1;
        break;
      }
      lists[k * ROOM + count] = t;
      count += 1;
    }
    counts[k] = count;
  }
}

/**
 * How far every particle that is asked is to be moved, into `push`, three floats each in the order of `particles`: from where everything is now, so the order
 * they are asked in does not matter. `movePushed` moves them. Of `nearby` alone, where that was found.
 */
export function pushApart(
  { particles, far, ranges, corners, cornersFar, cornersLong, gap, depth, near }: ClothApart,
  position: Float32Array,
  inverseMass: Float32Array,
  push: Float32Array,
  nearby?: ClothNearby,
): void {
  for (let k = 0; k < particles.length; k += 1) {
    const i = particles[k] as number;
    const px = position[i * 3] as number;
    const py = position[i * 3 + 1] as number;
    const pz = position[i * 3 + 2] as number;
    const own = far[k] as number;
    let best = depth + gap;
    let side = 0;
    let nx = 0;
    let ny = 0;
    let nz = 0;
    let by = 0;
    const known = nearby === undefined ? -1 : (nearby.counts[k] as number);
    const first = known < 0 ? (ranges[k * 2] as number) : 0;
    const last = known < 0 ? (ranges[k * 2 + 1] as number) : known;
    for (let n = first; n < last; n += 1) {
      const t = known < 0 ? n : (nearby?.lists[k * ROOM + n] as number);
      if (own + (cornersFar[t] as number) < near) continue;
      const a = corners[t * 3] as number;
      const ax = position[a * 3] as number;
      const ay = position[a * 3 + 1] as number;
      const az = position[a * 3 + 2] as number;
      const qx = px - ax;
      const qy = py - ay;
      const qz = pz - az;
      const reach = best + (cornersLong[t] as number);
      if (qx * qx + qy * qy + qz * qz > reach * reach) continue;
      const b = corners[t * 3 + 1] as number;
      const c = corners[t * 3 + 2] as number;
      const abx = (position[b * 3] as number) - ax;
      const aby = (position[b * 3 + 1] as number) - ay;
      const abz = (position[b * 3 + 2] as number) - az;
      const acx = (position[c * 3] as number) - ax;
      const acy = (position[c * 3 + 1] as number) - ay;
      const acz = (position[c * 3 + 2] as number) - az;
      let ox = aby * acz - abz * acy;
      let oy = abz * acx - abx * acz;
      let oz = abx * acy - aby * acx;
      const size = Math.sqrt(ox * ox + oy * oy + oz * oz);
      if (size < 1e-12) continue;
      ox /= size;
      oy /= size;
      oz /= size;
      /* The nearest place on it, as shares of its corners. */
      const d1 = abx * qx + aby * qy + abz * qz;
      const d2 = acx * qx + acy * qy + acz * qz;
      const bx = qx - abx;
      const by_ = qy - aby;
      const bz = qz - abz;
      const d3 = abx * bx + aby * by_ + abz * bz;
      const d4 = acx * bx + acy * by_ + acz * bz;
      const cx = qx - acx;
      const cy = qy - acy;
      const cz = qz - acz;
      const d5 = abx * cx + aby * cy + abz * cz;
      const d6 = acx * cx + acy * cy + acz * cz;
      const vc = d1 * d4 - d3 * d2;
      const vb = d5 * d2 - d1 * d6;
      const va = d3 * d6 - d5 * d4;
      let v = 0;
      let w = 0;
      if (d1 <= 0 && d2 <= 0) {
        v = 0;
      } else if (d3 >= 0 && d4 <= d3) {
        v = 1;
      } else if (d6 >= 0 && d5 <= d6) {
        w = 1;
      } else if (vc <= 0 && d1 >= 0 && d3 <= 0) {
        v = d1 / (d1 - d3);
      } else if (vb <= 0 && d2 >= 0 && d6 <= 0) {
        w = d2 / (d2 - d6);
      } else if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
        w = (d4 - d3) / (d4 - d3 + (d5 - d6));
        v = 1 - w;
      } else {
        const whole = 1 / (va + vb + vc);
        v = vb * whole;
        w = vc * whole;
      }
      const rx = qx - abx * v - acx * w;
      const ry = qy - aby * v - acy * w;
      const rz = qz - abz * v - acz * w;
      const away = Math.sqrt(rx * rx + ry * ry + rz * rz);
      /* Which side of it, and how squarely: at an edge two triangles are as near, and the one it is over says more than the one it is beside. */
      const over = rx * ox + ry * oy + rz * oz;
      if (away > best + EVEN || (away > best - EVEN && Math.abs(over) <= Math.abs(side))) continue;
      best = Math.min(best, away);
      side = over;
      by = 0;
      const isIn = over < 0;
      if (isIn ? -over < away * SQUARE || away > depth : away >= gap) continue;
      /* In, it comes out through the triangle; and on its own side it only keeps its distance, whichever way that is. */
      by = isIn ? away + gap : gap - away;
      const from = isIn || away < 1e-7 ? 0 : 1 / away;
      nx = from === 0 ? ox : rx * from;
      ny = from === 0 ? oy : ry * from;
      nz = from === 0 ? oz : rz * from;
      const mine = inverseMass[i] as number;
      const its =
        (inverseMass[a] as number) * (1 - v - w) +
        (inverseMass[b] as number) * v +
        (inverseMass[c] as number) * w;
      by *= mine / (mine + its);
    }
    push[k * 3] = nx * by;
    push[k * 3 + 1] = ny * by;
    push[k * 3 + 2] = nz * by;
  }
}
/** How near two distances are to be the same, in metres. */
const EVEN = 1e-6;
/** How squarely behind a triangle what is in it is, as a cosine: beside it, past its edge, is behind another or behind none. */
const SQUARE = 0.5;

export function movePushed(
  { particles }: ClothApart,
  position: Float32Array,
  push: Float32Array,
): void {
  for (let k = 0; k < particles.length; k += 1) {
    const at = (particles[k] as number) * 3;
    for (let c = 0; c < 3; c += 1)
      position[at + c] = (position[at + c] as number) + (push[k * 3 + c] as number);
  }
}
