/**
 * Which triangles of a mesh hang together, by where their corners are: the patches of a marked few that share an edge, and the bodies that are closed
 * and right side out.
 *
 * By place and not by index, as `winding.ts` has it and for its reason: a seam in a file is two corners at one place.
 */
import type { Triangles } from './triangleGrid.ts';

/** Two corners are at one place where they are nearer than this, as a share of how large the mesh is. */
const NEAR = 1e-6;

/** The place of every corner of the triangles that are asked about, each place a number, and how many there are. */
function placesOf(
  { count, corners }: Triangles,
  asked: (triangle: number) => boolean,
): { readonly at: Uint32Array; readonly many: number } {
  let far = 0;
  let many = 0;
  for (let i = 0; i < corners.length; i += 1) {
    const v = Math.abs(corners[i] as number);
    if (v > far && v < Infinity) far = v;
  }
  const cell = Math.max(far * NEAR, 1e-12) * 2;
  /* A table of its own and no `Map` of names: a million triangles are three million corners, and a name for each took most of the time there was. */
  const mask = 2 ** Math.ceil(Math.log2(Math.max(count * 6, 2))) - 1;
  const table = new Int32Array(mask + 1).fill(-1);
  const known = new Int32Array(count * 9);
  const at = new Uint32Array(count * 3);
  for (let t = 0; t < count; t += 1) {
    if (!asked(t)) continue;
    for (let k = 0; k < 3; k += 1) {
      const o = t * 9 + k * 3;
      const x = Math.round((corners[o] as number) / cell);
      const y = Math.round((corners[o + 1] as number) / cell);
      const z = Math.round((corners[o + 2] as number) / cell);
      let h = Math.imul(x, 0x9e3779b1) ^ Math.imul(y, 0x85ebca77) ^ Math.imul(z, 0xc2b2ae3d);
      h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
      let slot = (h ^ (h >>> 13)) & mask;
      for (;;) {
        const place = table[slot] as number;
        if (place < 0) {
          table[slot] = many;
          known[many * 3] = x;
          known[many * 3 + 1] = y;
          known[many * 3 + 2] = z;
          at[t * 3 + k] = many;
          many += 1;
          break;
        }
        if (known[place * 3] === x && known[place * 3 + 1] === y && known[place * 3 + 2] === z) {
          at[t * 3 + k] = place;
          break;
        }
        slot = (slot + 1) & mask;
      }
    }
  }
  return { at, many };
}

/** Triangles put together by twos, and which together each is of. */
class Together {
  private readonly root: Uint32Array;
  constructor(count: number) {
    this.root = Uint32Array.from({ length: count }, (_, i) => i);
  }
  of(i: number): number {
    let at = i;
    while (this.root[at] !== at) {
      this.root[at] = this.root[this.root[at] as number] as number;
      at = this.root[at] as number;
    }
    return at;
  }
  join(a: number, b: number): void {
    this.root[this.of(a)] = this.of(b);
  }
}

export interface Patches {
  /** The patch of a triangle that is marked. */
  readonly of: (triangle: number) => number;
  /** How far it is round each patch: the edges of it that no other triangle of it has. */
  readonly round: ReadonlyMap<number, number>;
}

/** The marked triangles, those that share an edge together. */
export function patchesOf(of: Triangles, isMarked: (triangle: number) => boolean): Patches {
  const { at, many } = placesOf(of, isMarked);
  const together = new Together(of.count);
  const edges = new Map<
    number,
    { readonly triangle: number; readonly corner: number; alone: boolean }
  >();
  for (let t = 0; t < of.count; t += 1) {
    if (!isMarked(t)) continue;
    for (let k = 0; k < 3; k += 1) {
      const [a, b] = [at[t * 3 + k] as number, at[t * 3 + ((k + 1) % 3)] as number];
      if (a === b) continue;
      const key = Math.min(a, b) * many + Math.max(a, b);
      const known = edges.get(key);
      if (known === undefined) edges.set(key, { triangle: t, corner: k, alone: true });
      else {
        known.alone = false;
        together.join(t, known.triangle);
      }
    }
  }
  const round = new Map<number, number>();
  for (const { triangle, corner, alone } of edges.values()) {
    if (!alone) continue;
    const [a, b] = [triangle * 9 + corner * 3, triangle * 9 + ((corner + 1) % 3) * 3];
    const long = Math.hypot(
      (of.corners[a] as number) - (of.corners[b] as number),
      (of.corners[a + 1] as number) - (of.corners[b + 1] as number),
      (of.corners[a + 2] as number) - (of.corners[b + 2] as number),
    );
    const patch = together.of(triangle);
    round.set(patch, (round.get(patch) ?? 0) + long);
  }
  return { of: (t) => together.of(t), round };
}

/**
 * Whether a triangle is of a body that is closed all round and shows its outside: a box, a plank, a brick. What stands near one is beside it, and there
 * is no inside of it to be seen.
 */
export function solidBodies(of: Triangles): (triangle: number) => boolean {
  const { at, many } = placesOf(of, () => true);
  const together = new Together(many);
  for (let t = 0; t < of.count; t += 1) {
    together.join(at[t * 3] as number, at[t * 3 + 1] as number);
    together.join(at[t * 3] as number, at[t * 3 + 2] as number);
  }
  /* Every edge gone along as often one way as the other is a body with no way in. */
  const edges = new Map<number, number>();
  const volume = new Map<number, number>();
  const { corners } = of;
  for (let t = 0; t < of.count; t += 1) {
    for (let k = 0; k < 3; k += 1) {
      const [a, b] = [at[t * 3 + k] as number, at[t * 3 + ((k + 1) % 3)] as number];
      if (a === b) continue;
      const key = Math.min(a, b) * many + Math.max(a, b);
      const left = (edges.get(key) ?? 0) + (a < b ? 1 : -1);
      if (left === 0) edges.delete(key);
      else edges.set(key, left);
    }
    const at0 = (i: number): number => (corners[t * 9 + i] as number) - (corners[i % 3] as number);
    const six =
      at0(0) * (at0(4) * at0(8) - at0(5) * at0(7)) +
      at0(1) * (at0(5) * at0(6) - at0(3) * at0(8)) +
      at0(2) * (at0(3) * at0(7) - at0(4) * at0(6));
    const body = together.of(at[t * 3] as number);
    volume.set(body, (volume.get(body) ?? 0) + six);
  }
  const open = new Set<number>();
  for (const key of edges.keys()) open.add(together.of(key % many));
  return (t) => {
    const body = together.of(at[t * 3] as number);
    return !open.has(body) && (volume.get(body) as number) > 0;
  };
}
