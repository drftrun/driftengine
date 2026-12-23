/**
 * How far each morph target turns the skin it moves, worked out from what it does to the triangles.
 *
 * A target says where a point goes and not which way the surface looks once it is there, and a cheek that comes up without catching any light
 * is a mask with a mouth on it. A file may bring its own (`NORMAL` targets); most bring none, and then it is this.
 *
 * A point is turned as the triangles round it are, by all of them that meet in one place and are one surface there: a seam in the picture is
 * two vertices of one skin and stays closed, and so does the line where two pieces of a head meet, where they are given together. Two sides of
 * a hard edge are in one place and look different ways, and each keeps its own.
 */
import type { MeshData } from '@driftengine/drft';

/** What of a mesh it takes: see `MeshData`. One without targets is a neighbour, whose triangles count and which is given nothing. */
export type Morphing = Pick<
  MeshData,
  'positions' | 'normals' | 'indices' | 'morphTargets' | 'morphTargetCount' | 'morphArcs'
>;

/** Two normals in one place that are this near to each other, by the cosine, are one surface: some 32 degrees. */
const ONE_SURFACE = 0.85;

/**
 * For each piece, what to add to its normals with each target at its full weight: laid out as `morphTargets` is, three numbers a target a
 * vertex. Null for one that has no targets. `pieces` are one thing cut into meshes, whose targets are the same shapes by their number.
 */
export function morphNormals(pieces: readonly Morphing[]): (Float32Array<ArrayBuffer> | null)[] {
  const starts: number[] = [];
  let count = 0;
  for (const { positions } of pieces) {
    starts.push(count);
    count += positions.length / 3;
  }
  const spots = spotsOf(pieces, starts, count);
  const faces = pieces.map(({ positions, indices }) => crosses(positions, indices));
  const rest = new Float64Array(spots.count * 3);
  pieces.forEach(({ indices }, i) => {
    const [cross, start] = [faces[i] as Float64Array, starts[i] as number];
    for (let c = 0; c < indices.length; c += 1) {
      const t = c - (c % 3);
      const spot = spots.of[start + (indices[c] as number)] as number;
      gather(rest, spot, cross[t] as number, cross[t + 1] as number, cross[t + 2] as number);
    }
  });
  const made = pieces.map(({ morphTargets }) =>
    morphTargets === undefined ? null : new Float32Array(morphTargets.length),
  );
  const most = Math.max(0, ...pieces.map(({ morphTargetCount }) => morphTargetCount ?? 0));
  const turned = new Float64Array(rest.length);
  for (let target = 0; target < most; target += 1) {
    turned.set(rest);
    let isAny = false;
    pieces.forEach((piece, i) => {
      if (bend(piece, target, faces[i] as Float64Array, spots.of, starts[i] as number, turned))
        isAny = true;
    });
    if (!isAny) continue;
    pieces.forEach((piece, i) => {
      const out = made[i];
      if (out != null) turn(piece, target, spots.of, starts[i] as number, rest, turned, out);
    });
  }
  return made;
}

/** Which place each vertex is in, all of one surface there: numbered from nought. */
function spotsOf(
  pieces: readonly Morphing[],
  starts: readonly number[],
  count: number,
): { readonly of: Int32Array; readonly count: number } {
  const of = new Int32Array(count);
  /** For each place its first surface, and for each surface the next in the same place and which way it looks. */
  const first = new Map<string, number>();
  const next: number[] = [];
  const looks: number[] = [];
  pieces.forEach(({ positions, normals }, i) => {
    for (let v = 0; v < positions.length; v += 3) {
      const [x, y, z] = [normals[v] as number, normals[v + 1] as number, normals[v + 2] as number];
      /* `+ 0` has a nought below nought in the same place as one above it. */
      const key = `${(positions[v] as number) + 0},${(positions[v + 1] as number) + 0},${(positions[v + 2] as number) + 0}`;
      let last = -1;
      let spot = first.get(key) ?? -1;
      while (spot >= 0) {
        const s = spot * 3;
        const alike =
          x * (looks[s] as number) + y * (looks[s + 1] as number) + z * (looks[s + 2] as number);
        if (alike >= ONE_SURFACE) break;
        last = spot;
        spot = next[spot] as number;
      }
      if (spot < 0) {
        spot = next.length;
        next.push(-1);
        looks.push(x, y, z);
        if (last < 0) first.set(key, spot);
        else next[last] = spot;
      }
      of[(starts[i] as number) + v / 3] = spot;
    }
  });
  return { of, count: next.length };
}

/** Which way each triangle looks, as long as it is large. */
function crosses(at: Float32Array, indices: Uint32Array): Float64Array {
  const out = new Float64Array(indices.length);
  for (let t = 0; t < indices.length; t += 3) {
    const a = (indices[t] as number) * 3;
    const b = (indices[t + 1] as number) * 3;
    const c = (indices[t + 2] as number) * 3;
    const ax = at[a] as number;
    const ay = at[a + 1] as number;
    const az = at[a + 2] as number;
    const ux = (at[b] as number) - ax;
    const uy = (at[b + 1] as number) - ay;
    const uz = (at[b + 2] as number) - az;
    const vx = (at[c] as number) - ax;
    const vy = (at[c + 1] as number) - ay;
    const vz = (at[c + 2] as number) - az;
    out[t] = uy * vz - uz * vy;
    out[t + 1] = uz * vx - ux * vz;
    out[t + 2] = ux * vy - uy * vx;
  }
  return out;
}

const gather = (into: Float64Array, spot: number, x: number, y: number, z: number): void => {
  const at = spot * 3;
  into[at] = (into[at] as number) + x;
  into[at + 1] = (into[at + 1] as number) + y;
  into[at + 2] = (into[at + 2] as number) + z;
};

/**
 * Take into `turned` how one target changes the triangles of one piece. Whether it does.
 *
 * Written out and not looped over three by three: a face has fifty targets of tens of thousands of triangles, and this is nearly all that making
 * one from a file without normals of its own costs. The points are put where the target has them first, so a triangle asks for each once.
 */
function bend(
  { positions, indices, morphTargets, morphTargetCount = 0, morphArcs = [] }: Morphing,
  target: number,
  faces: Float64Array,
  spots: Int32Array,
  start: number,
  turned: Float64Array,
): boolean {
  if (morphTargets === undefined || target >= morphTargetCount) return false;
  /* A way round is what is added half way along what it goes round with, so that is where it is looked at. */
  const goes = morphArcs[target - (morphTargetCount - morphArcs.length)] ?? -1;
  const count = positions.length / 3;
  const at = new Float64Array(positions.length);
  const isMoved = new Uint8Array(count);
  let isAny = false;
  for (let v = 0; v < count; v += 1) {
    const row = v * morphTargetCount;
    const o = v * 3;
    for (let c = 0; c < 3; c += 1) {
      let by = morphTargets[(row + target) * 3 + c] as number;
      if (goes >= 0) by += 0.5 * (morphTargets[(row + goes) * 3 + c] as number);
      if (by !== 0) isMoved[v] = 1;
      at[o + c] = (positions[o + c] as number) + by;
    }
    if (isMoved[v] === 1) isAny = true;
  }
  if (!isAny) return false;
  for (let t = 0; t < indices.length; t += 3) {
    const i = indices[t] as number;
    const j = indices[t + 1] as number;
    const k = indices[t + 2] as number;
    if (((isMoved[i] as number) | (isMoved[j] as number) | (isMoved[k] as number)) === 0) continue;
    const ax = at[i * 3] as number;
    const ay = at[i * 3 + 1] as number;
    const az = at[i * 3 + 2] as number;
    const ux = (at[j * 3] as number) - ax;
    const uy = (at[j * 3 + 1] as number) - ay;
    const uz = (at[j * 3 + 2] as number) - az;
    const vx = (at[k * 3] as number) - ax;
    const vy = (at[k * 3 + 1] as number) - ay;
    const vz = (at[k * 3 + 2] as number) - az;
    const x = uy * vz - uz * vy - (faces[t] as number);
    const y = uz * vx - ux * vz - (faces[t + 1] as number);
    const z = ux * vy - uy * vx - (faces[t + 2] as number);
    gather(turned, spots[start + i] as number, x, y, z);
    gather(turned, spots[start + j] as number, x, y, z);
    gather(turned, spots[start + k] as number, x, y, z);
  }
  return true;
}

/** Turn a piece's own normals as its surface was, and write how far that takes each. */
function turn(
  { normals, morphTargetCount = 0, morphArcs = [] }: Morphing,
  target: number,
  spots: Int32Array,
  start: number,
  rest: Float64Array,
  turned: Float64Array,
  out: Float32Array,
): void {
  if (target >= morphTargetCount) return;
  const goes = morphArcs[target - (morphTargetCount - morphArcs.length)];
  for (let v = 0; v < normals.length / 3; v += 1) {
    const s = (spots[start + v] as number) * 3;
    const ax = rest[s] as number;
    const ay = rest[s + 1] as number;
    const az = rest[s + 2] as number;
    const bx = turned[s] as number;
    const by = turned[s + 1] as number;
    const bz = turned[s + 2] as number;
    const isTurned = ax !== bx || ay !== by || az !== bz;
    if (!isTurned && goes === undefined) continue;
    /* Nothing looks any way where the triangles round a point have no size. */
    const long = Math.sqrt((ax * ax + ay * ay + az * az) * (bx * bx + by * by + bz * bz));
    if (!(long > 1e-24) && goes === undefined) continue;
    const n = v * 3;
    const x = normals[n] as number;
    const y = normals[n + 1] as number;
    const z = normals[n + 2] as number;
    const at = (v * morphTargetCount + target) * 3;
    let tx = x;
    let ty = y;
    let tz = z;
    if (isTurned && long > 1e-24) {
      /* The least turn from one to the other, which is taken from what they are square to and how far round it. */
      const kx = (ay * bz - az * by) / long;
      const ky = (az * bx - ax * bz) / long;
      const kz = (ax * by - ay * bx) / long;
      const cos = (ax * bx + ay * by + az * bz) / long;
      if (cos > -0.9999) {
        const along = (kx * x + ky * y + kz * z) / (1 + cos);
        tx = x * cos + (ky * z - kz * y) + kx * along;
        ty = y * cos + (kz * x - kx * z) + ky * along;
        tz = z * cos + (kx * y - ky * x) + kz * along;
      } else {
        tx = -x;
        ty = -y;
        tz = -z;
      }
    }
    out[at] = tx - x;
    out[at + 1] = ty - y;
    out[at + 2] = tz - z;
    if (goes === undefined) continue;
    /* Half of what it goes round with is there already. */
    const half = (v * morphTargetCount + goes) * 3;
    for (let c = 0; c < 3; c += 1)
      out[at + c] = (out[at + c] as number) - 0.5 * (out[half + c] as number);
  }
}
