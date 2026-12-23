/**
 * A skin cut in two where a joint came off, each side closed and held by its own joints alone.
 *
 * A limb that is off goes where its own body goes, and the skin round the joint is held by both: left whole, it is drawn out between them
 * however far they part. It is cut along the line where either side holds half of it, which is smooth however coarse the triangles are,
 * because they are cut too. The skeleton is the same one, so one mesh and one pose draw both pieces wherever they lie.
 *
 * **What it gives up is the skin's softness at the cut**: each side forgets the other's joints. So a mesh is cut when the joint goes, and
 * the whole one is what is drawn until then. It is made once, when a game loads or a joint comes off, and never in a frame.
 */
import type { MeshData } from '@driftengine/drft';

/** A mesh after a joint came off. */
export interface CutSkin {
  /** All of it, in two pieces. The very mesh that was given, where nothing of it was held by both sides. */
  readonly mesh: MeshData;
  /**
   * What closes each side of the cut, held as the skin beside it is, or null where there was no cut: a mesh of its own, so that it has a
   * material of its own. Its colours are the skin's and its texture coordinates are metres across the cut.
   */
  readonly caps: MeshData | null;
}

/** What a vertex wears, and how many numbers of it there are. Joints, weights and morphs are not here: they are not mixed as these are. */
const WORN = {
  positions: 3,
  normals: 3,
  colors: 3,
  emissive: 1,
  specular: 1,
  tangents: 4,
  uvs: 2,
  emissiveColor: 3,
  roughness: 1,
  grain: 1,
  relief: 1,
  lightmapUvs: 2,
  layers: 1,
  channel: 4,
} as const;
type Worn = keyof typeof WORN;
/** One vertex, as the numbers of each thing it wears, and what holds it. */
interface Vertex {
  readonly worn: Partial<Record<Worn, number[]>>;
  readonly morph: number[];
  readonly turn: number[];
  readonly held: ReadonlyMap<number, number>;
}

/** Cut a skinned mesh at a joint: whatever that joint and those under it hold is one side, and everything else the other. `parents` is the skeleton's. */
export function cutSkin(mesh: MeshData, parents: ArrayLike<number>, joint: number): CutSkin {
  if (mesh.joints === undefined || mesh.weights === undefined)
    throw new Error('cutSkin: this mesh has no skin, so no joint holds any of it');
  if (!(joint >= 0 && joint < parents.length))
    throw new Error(`cutSkin: joint ${joint} is not one of the ${parents.length} there are`);
  if ((parents[joint] ?? -1) < 0)
    throw new Error(
      `cutSkin: joint ${joint} hangs from nothing, so there is nothing to cut it from`,
    );
  const off = under(parents, joint);
  const count = mesh.positions.length / 3;
  const shares = new Float64Array(count);
  let shared = false;
  for (let v = 0; v < count; v += 1) {
    let all = 0;
    let its = 0;
    for (const [j, w] of holders(mesh, v)) {
      all += w;
      if (off[j] === 1) its += w;
    }
    shares[v] = all > 0 ? its / all : 0;
    if (its > 0 && its < all) shared = true;
  }
  const isOff = (v: number): boolean => (shares[v] ?? 0) > 0.5;
  const { indices } = mesh;
  for (let i = 0; i < indices.length && !shared; i += 3)
    shared =
      isOff(indices[i] as number) !== isOff(indices[i + 1] as number) ||
      isOff(indices[i] as number) !== isOff(indices[i + 2] as number);
  if (!shared) return { mesh, caps: null };

  /* What the cut adds, after what was there: the mesh is copied whole and only what is near the cut is looked at one by one. */
  const added: Vertex[] = [];
  const faces: number[] = [];
  const at = (v: number): Vertex => added[v - count] ?? vertexOf(mesh, v);
  /* The two vertices of each edge that is cut: of the side that stays and of the side that is off, in one place. */
  const cuts = new Map<number, readonly [number, number]>();
  const cut = (a: number, b: number): readonly [number, number] => {
    /* From the side that stays, whichever way round it is asked for, so that both copies of a seam are cut at one place to the last bit. */
    const [from, to] = isOff(a) ? [b, a] : [a, b];
    const key = from * count + to;
    const known = cuts.get(key);
    if (known !== undefined) return known;
    const [s, t] = [shares[from] ?? 0, shares[to] ?? 1];
    const between = mixed(
      [vertexOf(mesh, from), vertexOf(mesh, to)],
      [(t - 0.5) / (t - s), (0.5 - s) / (t - s)],
    );
    const pair = [count + added.length, count + added.length + 1] as const;
    added.push(
      { ...between, held: only(between.held, off, false) },
      { ...between, held: only(between.held, off, true) },
    );
    cuts.set(key, pair);
    return pair;
  };
  const face = (a: number, b: number, c: number): void => {
    const [p, q, r] = [a, b, c].map((v) => placeOf(at(v)));
    if (p !== q && q !== r && r !== p) faces.push(a, b, c);
  };
  /* What each side is open along, the way its cap goes round it. */
  const rims: [Rim, Rim] = [new Map(), new Map()];
  const open = (side: 0 | 1, from: number, to: number): void => {
    const [a, b] = [placeOf(at(from)), placeOf(at(to))];
    if (a === b) return;
    const next = rims[side].get(a) ?? [];
    next.push({ vertex: from, to: b });
    rims[side].set(a, next);
  };
  for (let i = 0; i < indices.length; i += 3) {
    const t = [indices[i], indices[i + 1], indices[i + 2]] as [number, number, number];
    const alone = [0, 1, 2].find(
      (k) =>
        isOff(t[k] as number) !== isOff(t[(k + 1) % 3] as number) &&
        isOff(t[k] as number) !== isOff(t[(k + 2) % 3] as number),
    );
    if (alone === undefined) {
      faces.push(...t);
      continue;
    }
    const [a, b, c] = [0, 1, 2].map((k) => t[(alone + k) % 3]) as [number, number, number];
    const [p, q] = [cut(a, b), cut(a, c)];
    const its = isOff(a) ? 1 : 0;
    const other = its === 1 ? 0 : 1;
    face(a, p[its], q[its]);
    face(p[other], b, c);
    face(p[other], c, q[other]);
    open(its, q[its], p[its]);
    open(other, p[other], q[other]);
  }
  const whole = meshOf(mesh, count, added, faces);
  for (let v = 0; v < count; v += 1) {
    const share = shares[v] ?? 0;
    if (share > 0 && share < 1) hold(whole, v, only(vertexOf(mesh, v).held, off, isOff(v)));
  }
  return { mesh: whole, caps: capsOf(rims, at, mesh) };
}

/** From a place on the rim of a cut, the vertex that is there and the place the rim goes on to. */
type Rim = Map<string, { readonly vertex: number; readonly to: string }[]>;

/** A face over every hole of a side, from its middle: what a limb is cut across is round enough for that. */
function capsOf(
  rims: readonly Rim[],
  from: (v: number) => Vertex,
  like: MeshData,
): MeshData | null {
  const out: Vertex[] = [];
  const faces: number[] = [];
  for (const rim of rims)
    for (const start of rim.keys()) {
      const loop: number[] = [];
      for (let at = start; ;) {
        const step = rim.get(at)?.pop();
        if (step === undefined) break;
        loop.push(step.vertex);
        at = step.to;
        if (at === start) break;
      }
      if (loop.length < 3) continue;
      const round = loop.map(from);
      const middle = mixed(
        round,
        round.map(() => 1 / round.length),
      );
      const looks = facing(round);
      const [across, along] = plane(looks);
      const o = middle.worn.positions as number[];
      const first = out.length;
      for (const vertex of [middle, ...round]) {
        const p = vertex.worn.positions as number[];
        const d = [0, 1, 2].map((k) => (p[k] as number) - (o[k] as number));
        out.push({
          ...vertex,
          worn: {
            positions: p,
            normals: looks,
            colors: vertex.worn.colors as number[],
            emissive: vertex.worn.emissive as number[],
            uvs: [dot(d, across), dot(d, along)],
          },
        });
      }
      round.forEach((_, i) =>
        faces.push(first, first + 1 + i, first + 1 + ((i + 1) % round.length)),
      );
    }
  if (faces.length === 0) return null;
  const {
    specular: _s,
    tangents: _t,
    emissiveColor: _e,
    roughness: _r,
    grain: _g,
    relief: _f,
    lightmapUvs: _l,
    layers: _y,
    channel: _c,
    ...rest
  } = like;
  return meshOf({ ...rest, uvs: new Float32Array(0) }, 0, out, faces);
}

/** Which joints are one or hang from it. */
function under(parents: ArrayLike<number>, joint: number): Uint8Array {
  const out = new Uint8Array(parents.length);
  for (let j = 0; j < parents.length; j += 1)
    for (let up = j; up >= 0; up = parents[up] ?? -1)
      if (up === joint) {
        out[j] = 1;
        break;
      }
  return out;
}

function* holders(mesh: MeshData, v: number): Generator<readonly [joint: number, weight: number]> {
  for (const [joints, weights] of [
    [mesh.joints, mesh.weights],
    [mesh.joints2, mesh.weights2],
  ])
    for (let i = v * 4; joints !== undefined && weights !== undefined && i < v * 4 + 4; i += 1)
      if ((weights[i] ?? 0) > 0) yield [joints[i] ?? 0, weights[i] ?? 0];
}

function vertexOf(mesh: MeshData, v: number): Vertex {
  const worn: Partial<Record<Worn, number[]>> = {};
  for (const [name, size] of Object.entries(WORN) as [Worn, number][]) {
    const all = mesh[name];
    if (all !== undefined) worn[name] = [...all.subarray(v * size, (v + 1) * size)];
  }
  const lanes = (mesh.morphTargetCount ?? 0) * 3;
  const its = (all: Float32Array | null | undefined): number[] => [
    ...(all?.subarray(v * lanes, (v + 1) * lanes) ?? []),
  ];
  const held = new Map<number, number>();
  for (const [j, w] of holders(mesh, v)) held.set(j, (held.get(j) ?? 0) + w);
  return {
    worn,
    morph: its(mesh.morphTargets),
    turn: its(mesh.morphNormals),
    held,
  };
}

/** Some vertices in shares that come to one. A layer is a name and not an amount, so it is the first one's, as is the hand of a tangent. */
function mixed(of: readonly Vertex[], shares: readonly number[]): Vertex {
  const sum = (each: (vertex: Vertex) => readonly number[]): number[] =>
    each(of[0] as Vertex).map((_, k) =>
      of.reduce((all, vertex, i) => all + (each(vertex)[k] ?? 0) * (shares[i] ?? 0), 0),
    );
  const first = (of[0] as Vertex).worn;
  const worn: Partial<Record<Worn, number[]>> = {};
  for (const name of Object.keys(first) as Worn[])
    worn[name] = sum((vertex) => vertex.worn[name] as number[]);
  if (first.layers !== undefined) worn.layers = first.layers;
  worn.normals = unit(worn.normals as number[]);
  if (first.tangents !== undefined)
    worn.tangents = [...unit((worn.tangents as number[]).slice(0, 3)), first.tangents[3] as number];
  const held = new Map<number, number>();
  of.forEach((vertex, i) => {
    for (const [j, w] of vertex.held) held.set(j, (held.get(j) ?? 0) + w * (shares[i] ?? 0));
  });
  return {
    worn,
    morph: sum((vertex) => vertex.morph),
    turn: sum((vertex) => vertex.turn),
    held,
  };
}

/** What holds a vertex, of one side alone, and all of it. */
function only(
  held: ReadonlyMap<number, number>,
  off: Uint8Array,
  side: boolean,
): Map<number, number> {
  const its = [...held].filter(([j]) => (off[j] === 1) === side);
  const all = its.reduce((sum, [, w]) => sum + w, 0);
  return new Map(its.map(([j, w]) => [j, w / all]));
}

/** The first so many vertices of a mesh and some more after them, with what that mesh has and nothing it has not. */
function meshOf(
  like: MeshData,
  kept: number,
  added: readonly Vertex[],
  faces: readonly number[],
): MeshData {
  const n = kept + added.length;
  const grown = (
    all: Float32Array,
    size: number,
    each?: (vertex: Vertex) => readonly number[],
  ): Float32Array => {
    const out = new Float32Array(n * size);
    out.set(all.subarray(0, kept * size));
    if (each !== undefined) added.forEach((vertex, i) => out.set(each(vertex), (kept + i) * size));
    return out;
  };
  const out: MeshData = { ...like, indices: new Uint32Array(faces) };
  for (const [name, size] of Object.entries(WORN) as [Worn, number][]) {
    const all = like[name];
    if (all !== undefined) out[name] = grown(all, size, (vertex) => vertex.worn[name] as number[]);
  }
  for (const name of ['joints', 'weights', 'joints2', 'weights2'] as const) {
    const all = like[name];
    if (all !== undefined) out[name] = grown(all, 4);
  }
  if (like.morphTargets !== undefined)
    out.morphTargets = grown(
      like.morphTargets,
      (like.morphTargetCount ?? 0) * 3,
      (vertex) => vertex.morph,
    );
  if (like.morphNormals != null)
    out.morphNormals = grown(
      like.morphNormals,
      (like.morphTargetCount ?? 0) * 3,
      (vertex) => vertex.turn,
    );
  added.forEach((vertex, i) => hold(out, kept + i, vertex.held));
  return out;
}

/** Say what holds a vertex: the heaviest first, as an importer leaves them, and what does not fit shared out among those that do. */
function hold(mesh: MeshData, v: number, held: ReadonlyMap<number, number>): void {
  const most = mesh.joints2 === undefined ? 4 : 8;
  const kept = [...held].sort(([, a], [, b]) => b - a).slice(0, most);
  const sum = kept.reduce((total, [, w]) => total + w, 0);
  for (let i = 0; i < most; i += 1) {
    const [joints, weights] = i < 4 ? [mesh.joints, mesh.weights] : [mesh.joints2, mesh.weights2];
    const lane = v * 4 + (i & 3);
    if (joints !== undefined) joints[lane] = kept[i]?.[0] ?? 0;
    if (weights !== undefined) weights[lane] = (kept[i]?.[1] ?? 0) / sum;
  }
}

const placeOf = (vertex: Vertex): string => (vertex.worn.positions as number[]).join();
const dot = (a: readonly number[], b: readonly number[]): number =>
  a.reduce((sum, x, i) => sum + x * (b[i] ?? 0), 0);
const cross = (a: readonly number[], b: readonly number[]): number[] =>
  [0, 1, 2].map(
    (k) =>
      (a[(k + 1) % 3] ?? 0) * (b[(k + 2) % 3] ?? 0) - (a[(k + 2) % 3] ?? 0) * (b[(k + 1) % 3] ?? 0),
  );
const unit = (v: readonly number[]): number[] => {
  const size = Math.hypot(...v);
  return size > 0 ? v.map((x) => x / size) : [0, 1, 0];
};
/** Which way a ring of vertices faces, all of it together, however it is bent. */
function facing(round: readonly Vertex[]): number[] {
  const sum = [0, 0, 0];
  round.forEach((vertex, i) => {
    const next = round[(i + 1) % round.length] as Vertex;
    cross(vertex.worn.positions as number[], next.worn.positions as number[]).forEach(
      (x, k) => (sum[k] = (sum[k] ?? 0) + x),
    );
  });
  return unit(sum);
}
/** Two ways across what faces one way, square to each other. */
function plane(looks: readonly number[]): [number[], number[]] {
  const least = looks.map(Math.abs).indexOf(Math.min(...looks.map(Math.abs)));
  const across = unit(
    cross(
      [0, 1, 2].map((k) => (k === least ? 1 : 0)),
      looks,
    ),
  );
  return [across, cross(looks, across)];
}
