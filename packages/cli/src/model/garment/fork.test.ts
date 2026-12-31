import type { MeshData } from '@driftengine/drft';
import { expect, test } from 'vitest';
import { done } from '../steps.ts';

type V = readonly [number, number, number];
const less = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V, b: V): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V, b: V): V => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

/** How many edges of it over a height go through a triangle of it that they are no part of. */
function through({ positions: p, indices }: MeshData, over: number): number {
  const known = new Map<string, number>();
  const one = Array.from({ length: p.length / 3 }, (_, v) => {
    const key = [0, 1, 2].map((c) => Math.round(p[v * 3 + c]! * 1e5)).join();
    return known.get(key) ?? (known.set(key, v), v);
  });
  const at = (v: number): V => [p[v * 3]!, p[v * 3 + 1]!, p[v * 3 + 2]!];
  const three = Array.from({ length: indices.length / 3 }, (_, t) =>
    [0, 1, 2].map((k) => one[indices[t * 3 + k]!]!),
  ).filter((own) => own.some((v) => at(v)[1] > over));
  const edges = new Map<string, readonly [number, number]>();
  for (const own of three)
    for (const [a, b] of [own, [own[1]!, own[2]!], [own[2]!, own[0]!]] as [number, number][])
      if (a !== b) edges.set([a, b].sort((x, y) => x - y).join(), [a, b]);
  let many = 0;
  for (const [a, b] of edges.values()) {
    const [from, way] = [at(a), less(at(b), at(a))];
    many += Number(
      three.some((own) => {
        if (own.includes(a) || own.includes(b)) return false;
        const [e, f] = [less(at(own[1]!), at(own[0]!)), less(at(own[2]!), at(own[0]!))];
        const h = cross(way, f);
        const d = dot(e, h);
        if (Math.abs(d) < 1e-14) return false;
        const s = less(from, at(own[0]!));
        const [u, q] = [dot(s, h) / d, cross(s, e)];
        const [w, t] = [dot(way, q) / d, dot(f, q) / d];
        return u >= 0 && w >= 0 && u + w <= 1 && t > 0 && t < 1;
      }),
    );
  }
  return many;
}

test.each([
  ['slim', {}],
  ['heavy, whose thighs are in each other', { build: 0.9 }],
])(
  'THE TWO LEGS OF TROUSERS DO NOT GO THROUGH EACH OTHER AT THE FORK, however wide they are: %s',
  async (_, look) => {
    const hands = { png: () => new Uint8Array([1]) };
    const bare = await done(
      { meshes: [] },
      {
        do: 'person',
        look: { body: 'real', top: 'none', bottoms: 'none', shoes: 'none', ...look },
      },
      hands,
    );
    const step = { do: 'wear', kind: 'trousers', long: 0.95, room: 0.03, name: 'wide' } as const;
    const worn = await done(bare, step, hands);
    const own = worn.meshes[worn.materials!.findIndex(({ name }) => name === 'wide')] as MeshData;
    /* It was 133 and 88: a light spot with a dark one over it. What is left is in the seam itself, by less than a millimetre. */
    expect(through(own, 0.2)).toBeLessThan(8);
    /* And it is as wide as it was asked for where there is nothing in its way. */
    const outer = (low: number, high: number): number => {
      let most = 0;
      for (let v = 0; v < own.positions.length; v += 3)
        if (own.positions[v + 1]! > low && own.positions[v + 1]! < high)
          most = Math.max(most, own.positions[v]!);
      return most;
    };
    const skin = bare.meshes[bare.materials!.findIndex(({ name }) => name === 'skin')] as MeshData;
    let bones = 0;
    for (let v = 0; v < skin.positions.length; v += 3)
      if (
        skin.positions[v + 1]! > 0.6 &&
        skin.positions[v + 1]! < 0.7 &&
        Math.abs(skin.positions[v]!) < 0.3
      )
        bones = Math.max(bones, skin.positions[v]!);
    expect(outer(0.6, 0.7) - bones).toBeGreaterThan(0.015);
  },
  60_000,
);
