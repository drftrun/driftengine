/**
 * A mesh made finer, and round where it was rough. One responsibility: each triangle into four, by Loop's rule, with every corner in the end where
 * going on for ever would have it.
 *
 * **Where corners are is asked of the shape and what they carry of each corner by itself.** A seam of a picture is one edge in the room and two on
 * the picture: put in the middle by what is one, its places jumped, and put there by what is two, it opened. So a place goes by all that meet
 * there, and a place on a picture, a colour and what holds it go half way along their own side.
 *
 * What it gives up is a sharp edge that is not meant to stay: those that turn by more than `sharp`, and open ones, are curves of their own and pull on nothing
 * beside them, with a corner where the edge itself turns by more than that. What would make it wrong is a shape people change into, whose corners would have to go along.
 */
import { smoothSolidNormals } from '@driftengine/core';
import type { MeshData } from '@driftengine/drft';
import { Refusal } from '../task.ts';
import { sheetOf } from './garment/cut.ts';
import { bonesOf } from './garment/sew.ts';

export interface FinerOptions {
  /** How often each triangle is made four. */
  readonly times: number;
  /** Edges that turn by more than this stay as sharp as they are, in degrees. */
  readonly sharp: number;
}

export function finerMesh(mesh: MeshData, { times, sharp }: FinerOptions): MeshData {
  if (mesh.morphTargets !== undefined)
    throw new Refusal(
      'This part has shapes it changes into, and their corners go with those it has',
    );
  let now = mesh;
  const cos = Math.cos((sharp * Math.PI) / 180);
  let creases = creasesOf(now, cos);
  for (let i = 0; i < times; i++) [now, creases] = once(now, creases, cos);
  const positions = pulled(now, creases, placesOf(now), cos, true);
  return withNormals({ ...now, positions }, sharp);
}

/** Two places with an edge between them, the smaller number first. */
const edgeOf = (a: number, b: number): string => (a < b ? `${a} ${b}` : `${b} ${a}`);

/** Which place each corner is at: corners at one place have one number. */
function placesOf({ positions }: MeshData): Uint32Array {
  const known = new Map<string, number>();
  return Uint32Array.from({ length: positions.length / 3 }, (_, i) => {
    const key = [0, 1, 2].map((c) => Math.round(positions[i * 3 + c]! * 1e6)).join(' ');
    const at = known.get(key) ?? known.size;
    known.set(key, at);
    return at;
  });
}

/** Edges that stay sharp: of one triangle alone, of more than two, and those whose two turn from each other. */
function creasesOf(mesh: MeshData, cos: number): Set<string> {
  const { positions: p, indices } = mesh;
  const place = placesOf(mesh);
  const beside = new Map<string, number[][]>();
  for (let t = 0; t < indices.length; t += 3) {
    const at = [0, 1, 2].map((k) => indices[t + k]! * 3) as [number, number, number];
    const [u, v] = [at[1], at[2]].map((o) => [0, 1, 2].map((c) => p[o + c]! - p[at[0] + c]!)) as [
      number[],
      number[],
    ];
    const n = [0, 1, 2].map(
      (c) => u[(c + 1) % 3]! * v[(c + 2) % 3]! - u[(c + 2) % 3]! * v[(c + 1) % 3]!,
    );
    const long = Math.hypot(...n) || 1;
    for (let k = 0; k < 3; k++) {
      const edge = edgeOf(place[indices[t + k]!]!, place[indices[t + ((k + 1) % 3)]!]!);
      beside.set(edge, [...(beside.get(edge) ?? []), n.map((x) => x / long)]);
    }
  }
  const out = new Set<string>();
  for (const [edge, [a, b, ...more]] of beside)
    if (
      a === undefined ||
      b === undefined ||
      more.length > 0 ||
      a.reduce((s, x, c) => s + x * b[c]!, 0) < cos
    )
      out.add(edge);
  return out;
}

/** Every triangle into four, and what of the edges is sharp now. */
function once(mesh: MeshData, creases: ReadonlySet<string>, cos: number): [MeshData, Set<string>] {
  const { positions: p, indices } = mesh;
  const count = p.length / 3;
  const place = placesOf(mesh);
  /* The corners across from an edge, by places, and the new corner of each side of it, by corners. */
  const across = new Map<string, number[]>();
  const mids = new Map<string, number>();
  const ends: [number, number][] = [];
  for (let t = 0; t < indices.length; t += 3)
    for (let k = 0; k < 3; k++) {
      const [a, b, c] = [0, 1, 2].map((j) => indices[t + ((k + j) % 3)]!) as [
        number,
        number,
        number,
      ];
      const edge = edgeOf(place[a]!, place[b]!);
      across.set(edge, [...(across.get(edge) ?? []), c]);
      if (mids.has(edgeOf(a, b))) continue;
      mids.set(edgeOf(a, b), count + ends.length);
      ends.push([a, b]);
    }
  const out = halved(mesh, ends);
  const moved = pulled(mesh, creases, place, cos, false);
  out.positions.set(moved);
  const sharp = new Set<string>();
  ends.forEach(([a, b], i) => {
    const edge = edgeOf(place[a]!, place[b]!);
    if (creases.has(edge)) return;
    const [c, d] = across.get(edge)!;
    for (let k = 0; k < 3; k++)
      out.positions[(count + i) * 3 + k] =
        (3 * (p[a * 3 + k]! + p[b * 3 + k]!) + p[c! * 3 + k]! + p[d! * 3 + k]!) / 8;
  });
  const finer = new Uint32Array(indices.length * 4);
  for (let t = 0; t < indices.length; t += 3) {
    const [a, b, c] = [indices[t]!, indices[t + 1]!, indices[t + 2]!];
    const [ab, bc, ca] = [
      mids.get(edgeOf(a, b))!,
      mids.get(edgeOf(b, c))!,
      mids.get(edgeOf(c, a))!,
    ];
    finer.set([a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca], t * 4);
  }
  const next = { ...out, indices: finer };
  const now = placesOf(next);
  ends.forEach(([a, b], i) => {
    if (!creases.has(edgeOf(place[a]!, place[b]!))) return;
    sharp.add(edgeOf(now[a]!, now[count + i]!));
    sharp.add(edgeOf(now[count + i]!, now[b]!));
  });
  return [next, sharp];
}

/** Where every corner goes for its neighbours: once, or as far as it would get if it went on for ever. */
function pulled(
  mesh: MeshData,
  creases: ReadonlySet<string>,
  place: Uint32Array,
  cos: number,
  isEnd: boolean,
): Float32Array {
  const { positions: p, indices } = mesh;
  const count = place.reduce((most, at) => Math.max(most, at), -1) + 1;
  const own = new Uint32Array(count);
  place.forEach((at, i) => (own[at] = i));
  const round = Array.from({ length: count }, () => new Set<number>());
  const along = Array.from({ length: count }, () => new Set<number>());
  for (let i = 0; i < indices.length; i++) {
    const [a, b] = [place[indices[i]!]!, place[indices[i % 3 === 2 ? i - 2 : i + 1]!]!];
    for (const [x, y] of [
      [a, b],
      [b, a],
    ] as const) {
      round[x]!.add(y);
      if (creases.has(edgeOf(a, b))) along[x]!.add(y);
    }
  }
  const at = new Float32Array(count * 3);
  for (let v = 0; v < count; v++) {
    const isCorner = along[v]!.size === 2 && turns(p, own, v, along[v]!) < cos;
    const [near, share] = isCorner ? [new Set<number>(), 0] : pull(round[v]!, along[v]!, isEnd);
    for (let c = 0; c < 3; c++) {
      let sum = 0;
      for (const one of near) sum += p[own[one]! * 3 + c]!;
      at[v * 3 + c] = p[own[v]! * 3 + c]! * (1 - share * near.size) + sum * share;
    }
  }
  return Float32Array.from(p, (_, i) => at[place[Math.floor(i / 3)]! * 3 + (i % 3)]!);
}

/** How far a sharp edge turns where it goes on, as a cosine: 1 is straight on. */
function turns(p: Float32Array, own: Uint32Array, at: number, along: ReadonlySet<number>): number {
  const [a, b] = [...along].map((one) => {
    const way = [0, 1, 2].map((c) => p[own[one]! * 3 + c]! - p[own[at]! * 3 + c]!);
    const long = Math.hypot(...way) || 1;
    return way.map((x) => x / long);
  }) as [number[], number[]];
  return -a.reduce((sum, x, c) => sum + x * b[c]!, 0);
}

/** Who pulls on a corner, and by how much each of them. One where three sharp edges meet stays where it is. */
function pull(
  round: ReadonlySet<number>,
  along: ReadonlySet<number>,
  isEnd: boolean,
): [ReadonlySet<number>, number] {
  if (along.size > 2) return [new Set(), 0];
  if (along.size === 2) return [along, isEnd ? 1 / 6 : 1 / 8];
  const n = round.size;
  if (n === 0) return [round, 0];
  const b = (5 / 8 - (3 / 8 + Math.cos((2 * Math.PI) / n) / 4) ** 2) / n;
  return [round, isEnd ? 1 / (3 / (8 * b) + n) : b];
}
/** What corners carry, for them and for one half way between each two: who holds them by the largest shares of both. */
function halved(mesh: MeshData, ends: readonly (readonly [number, number])[]): MeshData {
  const count = mesh.positions.length / 3;
  const out: Record<string, unknown> = { ...mesh };
  for (const [name, list] of Object.entries(mesh) as [string, unknown][]) {
    if (
      !ArrayBuffer.isView(list) ||
      ['indices', 'joints', 'weights', 'joints2', 'weights2'].includes(name)
    )
      continue;
    const from = list as Float32Array;
    const wide = from.length / count;
    if (!Number.isInteger(wide)) continue;
    const to = new (from.constructor as Float32ArrayConstructor)((count + ends.length) * wide);
    to.set(from);
    ends.forEach(([a, b], i) => {
      for (let c = 0; c < wide; c++)
        to[(count + i) * wide + c] = (from[a * wide + c]! + from[b * wide + c]!) / 2;
    });
    out[name] = to;
  }
  if (mesh.joints !== undefined) {
    const { held } = sheetOf(mesh, false);
    const between = ends.map((pair) => {
      const sum = new Map<number, number>();
      for (const v of pair)
        for (const [joint, w] of held[v]!) sum.set(joint, (sum.get(joint) ?? 0) + w / 2);
      return sum;
    });
    delete out['joints2'];
    delete out['weights2'];
    Object.assign(out, bonesOf([...held, ...between]));
  }
  return out as unknown as MeshData;
}

/** Which way every triangle looks, for each of its three corners. */
function faceNormals({ positions: p, indices }: MeshData): Float32Array {
  const out = new Float32Array(indices.length * 3);
  for (let t = 0; t < indices.length; t += 3) {
    const at = [0, 1, 2].map((k) => indices[t + k]! * 3) as [number, number, number];
    const [u, v] = [at[1], at[2]].map((o) => [0, 1, 2].map((c) => p[o + c]! - p[at[0] + c]!)) as [
      number[],
      number[],
    ];
    const n = [0, 1, 2].map(
      (c) => u[(c + 1) % 3]! * v[(c + 2) % 3]! - u[(c + 2) % 3]! * v[(c + 1) % 3]!,
    );
    const long = Math.hypot(...n) || 1;
    for (let k = 0; k < 9; k++) out[t * 3 + k] = n[k % 3]! / long;
  }
  return out;
}

/** Normals of the new shape, sharp where it is: each corner's by the faces round its place that turn from its own by less than `sharp`. */
function withNormals(mesh: MeshData, sharp: number): MeshData {
  const { positions: p, indices } = mesh;
  const loose = {
    positions: Float32Array.from(
      { length: indices.length * 3 },
      (_, i) => p[indices[Math.floor(i / 3)]! * 3 + (i % 3)]!,
    ),
    normals: faceNormals(mesh),
    uvs: new Float32Array(indices.length * 2),
    indices: Uint32Array.from(indices, (_, i) => i),
  };
  const { normals: each } = smoothSolidNormals(loose, Math.max(1, sharp));
  /* A corner with one normal keeps its number; one that has two is there for both. */
  const known = new Map<string, number>();
  const from: number[] = [];
  const faces = Uint32Array.from(indices, (v, i) => {
    const n = [0, 1, 2].map((c) => each[i * 3 + c]!);
    const key = `${v} ${n.map((x) => Math.round(x * 500)).join(' ')}`;
    const at = known.get(key) ?? from.length;
    if (at === from.length) {
      from.push(i);
      known.set(key, at);
    }
    return at;
  });
  const count = p.length / 3;
  const out: Record<string, unknown> = { ...mesh, indices: faces };
  for (const [name, list] of Object.entries(mesh) as [string, unknown][]) {
    if (!ArrayBuffer.isView(list) || name === 'indices') continue;
    const of = list as Float32Array;
    const wide = of.length / count;
    if (!Number.isInteger(wide)) continue;
    const to = new (of.constructor as Float32ArrayConstructor)(from.length * wide);
    from.forEach((i, v) =>
      to.set(of.subarray(indices[i]! * wide, (indices[i]! + 1) * wide), v * wide),
    );
    out[name] = to;
  }
  out['normals'] = Float32Array.from(
    { length: from.length * 3 },
    (_, i) => each[from[Math.floor(i / 3)]! * 3 + (i % 3)]!,
  );
  return out as unknown as MeshData;
}
