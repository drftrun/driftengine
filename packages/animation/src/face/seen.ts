/**
 * How different two people look, which is not how different the numbers are they were drawn by.
 *
 * A way may move the inside of a mouth, the back of a head or all of it to one side, and nobody sees a difference. So what counts is how far apart two heads are
 * where somebody who stands before them sees skin, each point by how much of it faces them, once neither is larger than the other nor stands elsewhere. That
 * is a sum of squares in the weights, so it is worked out once for every two ways, and two people are compared without making either.
 */
import type { MeshData } from '@driftengine/drft';

import type { FaceFrame, Place } from './head.ts';
import { cross, dot, less, placeAt, unit } from './head.ts';

/** From where a face is looked at, and how much each of those counts: from in front, and from both sides so far round that an outline shows. */
const LOOKS: readonly (readonly [Place, number])[] = [
  [[0, 0, 1], 1],
  [unit([1, 0, 0.8]), 0.5],
  [unit([-1, 0, 0.8]), 0.5],
];
/** So fine is it looked at, and so far behind what is before it a point is still skin and not the inside of something: of the eyes' distance. */
const [FINE, BEHIND] = [0.05, 0.08];
/** This many points say as much as all of them. */
const ENOUGH = 3000;

/** How much each point of the skin counts for what is seen: the size of what it stands for, as it is seen from each of those. */
export function seenWeights({ positions, indices }: MeshData, frame: FaceFrame): Float64Array {
  const count = positions.length / 3;
  const own = Array.from({ length: count }, (_, v) => frame.toOwn(placeAt(positions, v)));
  const faces = new Float64Array(count * 3);
  for (let t = 0; t < indices.length; t += 3) {
    const corners = [indices[t], indices[t + 1], indices[t + 2]] as [number, number, number];
    const [a, b, c] = corners.map((v) => own[v]) as [Place, Place, Place];
    const n = cross(less(b, a), less(c, a));
    for (const v of corners)
      for (let k = 0; k < 3; k += 1)
        faces[v * 3 + k] = (faces[v * 3 + k] as number) + (n[k] as number) / 6;
  }
  const out = new Float64Array(count);
  for (const [to, much] of LOOKS) {
    const side = unit(cross([0, 1, 0], to));
    const cell = (p: Place): string =>
      `${Math.round(dot(p, side) / FINE)},${Math.round(p[1] / FINE)}`;
    const before = new Map<string, number>();
    for (const p of own) {
      const key = cell(p);
      before.set(key, Math.max(before.get(key) ?? -Infinity, dot(p, to)));
    }
    own.forEach((p, v) => {
      const facing = dot(placeAt(faces, v), to);
      if (facing <= 0 || dot(p, to) < (before.get(cell(p)) as number) - BEHIND) return;
      out[v] = (out[v] as number) + facing * much;
    });
  }
  return out;
}

/** How far apart people are who are told by the weights of some ways. */
export class LooksApart {
  /** What each two ways have in common, as `count` rows of as many. */
  private readonly shared: Float64Array;
  /** How far a person is from the head as it was brought, mostly: every way at its spread and none like another. */
  readonly usual: number;

  constructor(
    skin: MeshData,
    frame: FaceFrame,
    private readonly ways: readonly Float32Array[],
  ) {
    const weights = seenWeights(skin, frame);
    const seen = [...weights.keys()].filter((v) => (weights[v] as number) > 0);
    const every = Math.max(1, Math.floor(seen.length / ENOUGH));
    const points = seen.filter((_, i) => i % every === 0);
    const all = points.reduce((sum, v) => sum + (weights[v] as number), 0);
    const root = points.map((v) => Math.sqrt((weights[v] as number) / all));
    /** A way at those points, each times the root of what it counts. */
    const told = (at: (v: number, k: number) => number): Float64Array =>
      Float64Array.from({ length: points.length * 3 }, (_, i) => {
        const p = (i - (i % 3)) / 3;
        return at(points[p] as number, i % 3) * (root[p] as number);
      });
    /* All of it to a side, up, ahead, and larger: no difference anybody would name. */
    const plain: Float64Array[] = [];
    for (const each of [
      ...[0, 1, 2].map((way) => told((_, k) => (k === way ? 1 : 0))),
      told((v, k) => (skin.positions[v * 3 + k] as number) - (frame.middle[k] as number)),
    ]) {
      without(each, plain);
      const long = Math.sqrt(product(each, each));
      if (long > 1e-12) plain.push(each.map((x) => x / long));
    }
    const shown = ways.map((way) => {
      const each = told((v, k) => way[v * 3 + k] as number);
      without(each, plain);
      return each;
    });
    const count = ways.length;
    this.shared = new Float64Array(count * count);
    let usual = 0;
    for (let a = 0; a < count; a += 1)
      for (let b = 0; b <= a; b += 1) {
        const both = product(shown[a] as Float64Array, shown[b] as Float64Array);
        this.shared[a * count + b] = this.shared[b * count + a] = both;
        if (a === b) usual += both;
      }
    this.usual = Math.sqrt(usual);
  }

  /** How far one is from another, or from the head as it was brought: in the measure of the mesh, over all that is seen. */
  apart(one: ArrayLike<number>, other?: ArrayLike<number>): number {
    const count = this.ways.length;
    let sum = 0;
    for (let a = 0; a < count; a += 1) {
      const by = (one[a] as number) - (other?.[a] ?? 0);
      if (by === 0) continue;
      let row = 0;
      for (let b = 0; b < count; b += 1)
        row += (this.shared[a * count + b] as number) * ((one[b] as number) - (other?.[b] ?? 0));
      sum += by * row;
    }
    return Math.sqrt(Math.max(0, sum));
  }
}

function product(a: Float64Array, b: Float64Array): number {
  let sum = 0;
  for (let i = 0; i < a.length; i += 1) sum += (a[i] as number) * (b[i] as number);
  return sum;
}
/** Take out of one what it has of some others, each of which is one long and square to the rest. */
function without(one: Float64Array, others: readonly Float64Array[]): void {
  for (const other of others) {
    const much = product(one, other);
    for (let i = 0; i < one.length; i += 1)
      one[i] = (one[i] as number) - much * (other[i] as number);
  }
}
