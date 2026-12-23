/**
 * Whether the pieces of a model face the way their neighbours do: two triangles that meet along an edge go along it in opposite ways where both show the
 * same side, and the same way where one of them was wound inside out.
 *
 * A tool that turns the faces of a body outward by asking which way is out has no answer for one that is not closed, and turns a mouth's lining or a
 * pocket the wrong way. In that tool it is drawn from both sides and looks right. Here it is not there, or is lit from behind, and nothing says why.
 *
 * **By where corners are and not by which they are**: pieces that meet share no corner in a file, since they have a material each, or a seam between them.
 *
 * What it gives up is a piece that joins nothing, such as an eye: it has no neighbour to be told by. And an edge that more than two triangles meet at is
 * no question of neighbours, so a leaf drawn once for each side is left alone.
 */
import type { MeshData } from '@driftengine/drft';

/** What of a model is wound against the rest of it. */
export interface WoundAgainst {
  /** The edges at which two triangles show opposite sides, and how many there are at which two meet at all. */
  readonly edges: number;
  readonly shared: number;
  /** Every piece that is smaller than what it is wound against, by how many triangles they have together. */
  readonly triangles: number;
  /** The largest of these: which mesh it is of, and the middle of an edge where it joins the rest. */
  readonly mesh: number;
  readonly at: readonly [x: number, y: number, z: number];
}

/** Two corners are at one place where they are nearer than this, as a share of how large the model is. */
const NEAR = 1e-6;

/**
 * The pieces of `meshes` that are wound against what they join, or null where none is. All of them in one space, as a reader hands them over.
 *
 * For an import and a bake, and no load: it keeps every edge of the model at once, about a second for a million triangles.
 */
export function woundAgainst(
  meshes: readonly Pick<MeshData, 'positions' | 'indices'>[],
): WoundAgainst | null {
  const places = placesOf(meshes);
  const count = meshes.reduce((sum, { indices }) => sum + Math.floor(indices.length / 3), 0);
  const whose = new Uint32Array(count);
  /* Pieces: triangles that go the same way round as those they join. */
  const root = Uint32Array.from({ length: count }, (_, i) => i);
  const size = new Uint32Array(count).fill(1);
  const top = (i: number): number => {
    let at = i;
    while (root[at] !== at) {
      root[at] = root[root[at] as number] as number;
      at = root[at] as number;
    }
    return at;
  };
  const join = (a: number, b: number): void => {
    const [i, j] = [top(a), top(b)];
    if (i === j) return;
    const [large, small] = (size[i] as number) >= (size[j] as number) ? [i, j] : [j, i];
    root[small] = large;
    size[large] = (size[large] as number) + (size[small] as number);
  };

  /* Each edge by its two places, the lower first: who was there first and which way they went, and how many have come since. */
  const edges = new Map<
    number,
    { triangle: number; isUp: boolean; other: number; same: boolean; many: number }
  >();
  let triangle = 0;
  meshes.forEach(({ indices }, m) => {
    for (let i = 0; i + 2 < indices.length; i += 3, triangle += 1) {
      whose[triangle] = m;
      const three = [0, 1, 2].map((k) => places.of(m, indices[i + k] as number));
      const [a, b, c] = three as [number, number, number];
      if (a === b || b === c || a === c) continue;
      for (let k = 0; k < 3; k += 1) {
        const [from, to] = [three[k] as number, three[(k + 1) % 3] as number];
        const isUp = from < to;
        const key = (isUp ? from : to) * places.count + (isUp ? to : from);
        const known = edges.get(key);
        if (known === undefined)
          edges.set(key, { triangle, isUp, other: triangle, same: false, many: 1 });
        else {
          known.many += 1;
          known.other = triangle;
          known.same = known.isUp === isUp;
        }
      }
    }
  });

  let shared = 0;
  const against: { a: number; b: number; key: number }[] = [];
  for (const [key, { triangle: a, other: b, same, many }] of edges) {
    if (many !== 2) continue;
    shared += 1;
    if (same) against.push({ a, b, key });
    else join(a, b);
  }
  if (against.length === 0) return null;

  const wrong = new Map<number, number>();
  for (const { a, b, key } of against) {
    const [i, j] = [top(a), top(b)];
    const small = (size[i] as number) <= (size[j] as number) ? i : j;
    if (!wrong.has(small)) wrong.set(small, key);
  }
  let largest = -1;
  let triangles = 0;
  for (const piece of wrong.keys()) {
    triangles += size[piece] as number;
    if (largest < 0 || (size[piece] as number) > (size[largest] as number)) largest = piece;
  }
  const key = wrong.get(largest) as number;
  return {
    edges: against.length,
    shared,
    triangles,
    mesh: whose[largest] as number,
    at: places.between(Math.floor(key / places.count), key % places.count),
  };
}

interface Places {
  readonly count: number;
  /** The place of a corner of a mesh. */
  readonly of: (mesh: number, corner: number) => number;
  readonly between: (a: number, b: number) => [number, number, number];
}

/** Every place there is a corner at, once. */
function placesOf(meshes: readonly Pick<MeshData, 'positions'>[]): Places {
  let far = 0;
  for (const { positions } of meshes)
    for (const v of positions) if (Math.abs(v) > far && Math.abs(v) < Infinity) far = Math.abs(v);
  const cell = Math.max(far * NEAR, 1e-12) * 2;
  const known = new Map<string, number>();
  const at: number[] = [];
  const all = meshes.map(({ positions }) => {
    const out = new Uint32Array(positions.length / 3);
    for (let i = 0; i < out.length; i += 1) {
      const [x, y, z] = [positions[i * 3], positions[i * 3 + 1], positions[i * 3 + 2]] as [
        number,
        number,
        number,
      ];
      const name = `${Math.round(x / cell)},${Math.round(y / cell)},${Math.round(z / cell)}`;
      let place = known.get(name);
      if (place === undefined) {
        place = known.size;
        known.set(name, place);
        at.push(x, y, z);
      }
      out[i] = place;
    }
    return out;
  });
  return {
    count: known.size,
    of: (mesh, corner) => (all[mesh] as Uint32Array)[corner] as number,
    between: (a, b) =>
      [0, 1, 2].map((k) => ((at[a * 3 + k] as number) + (at[b * 3 + k] as number)) / 2) as [
        number,
        number,
        number,
      ],
  };
}
