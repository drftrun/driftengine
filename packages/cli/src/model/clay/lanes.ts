/** Everything a corner of a mesh carries, in arrays that grow: a corner put between two others has some of both of all of it. */
import type { MeshData } from '@driftengine/drft';

/** What bones a corner hangs from is no number between two bones, so these are gone through by name. */
const HELD = [
  ['joints', 'weights'],
  ['joints2', 'weights2'],
] as const;
const isHeld = new Set<string>(HELD.flat());

export class Lanes {
  count: number;
  private room: number;
  private readonly lanes = new Map<string, { values: Float32Array; readonly wide: number }>();
  private readonly rest: Partial<MeshData>;

  constructor(mesh: MeshData) {
    this.count = this.room = mesh.positions.length / 3;
    const rest: Record<string, unknown> = {};
    for (const [name, values] of Object.entries(mesh)) {
      if (name === 'indices') continue;
      if (
        values instanceof Float32Array &&
        this.count > 0 &&
        values.length % this.count === 0 &&
        values.length >= this.count
      )
        this.lanes.set(name, { values: values.slice(), wide: values.length / this.count });
      else rest[name] = values;
    }
    this.rest = rest as Partial<MeshData>;
  }

  has(name: string): boolean {
    return this.lanes.has(name);
  }
  of(name: string): Float32Array {
    return (this.lanes.get(name) as { values: Float32Array }).values;
  }

  /** So many are left, the last ones gone. */
  cut(count: number): void {
    this.count = count;
  }

  /** A corner so much of the way from one to another. Answers which it is. */
  between(a: number, b: number, t: number): number {
    if (this.count === this.room) {
      this.room = Math.max(64, Math.ceil(this.room * 1.5));
      for (const lane of this.lanes.values()) {
        const more = new Float32Array(this.room * lane.wide);
        more.set(lane.values);
        lane.values = more;
      }
    }
    const c = this.count;
    this.count += 1;
    for (const [name, { values, wide }] of this.lanes) {
      if (isHeld.has(name)) continue;
      for (let k = 0; k < wide; k += 1)
        values[c * wide + k] =
          (values[a * wide + k] as number) * (1 - t) + (values[b * wide + k] as number) * t;
    }
    const tangents = this.lanes.get('tangents');
    /* Which way round a picture lies is one or the other. */
    if (tangents !== undefined)
      tangents.values[c * 4 + 3] = tangents.values[(t < 0.5 ? a : b) * 4 + 3] as number;
    this.hold(c, a, b, t);
    return c;
  }

  private hold(c: number, a: number, b: number, t: number): void {
    if (!this.lanes.has('joints') || !this.lanes.has('weights')) return;
    const held = new Map<number, number>();
    for (const [joints, weights] of HELD) {
      const [j, w] = [this.lanes.get(joints)?.values, this.lanes.get(weights)?.values];
      if (j === undefined || w === undefined) continue;
      for (const [from, share] of [
        [a, 1 - t],
        [b, t],
      ] as const)
        for (let q = 0; q < 4; q += 1) {
          const much = (w[from * 4 + q] as number) * share;
          if (much > 0)
            held.set(j[from * 4 + q] as number, (held.get(j[from * 4 + q] as number) ?? 0) + much);
        }
    }
    const most = this.lanes.has('joints2') ? 8 : 4;
    const kept = [...held].sort((x, y) => y[1] - x[1]).slice(0, most);
    const all = kept.reduce((sum, [, w]) => sum + w, 0) || 1;
    for (let q = 0; q < most; q += 1) {
      const [joints, weights] = HELD[q < 4 ? 0 : 1] as (typeof HELD)[number];
      this.of(joints)[c * 4 + (q % 4)] = kept[q]?.[0] ?? 0;
      this.of(weights)[c * 4 + (q % 4)] = (kept[q]?.[1] ?? 0) / all;
    }
  }

  /** A corner like another. */
  copy(a: number): number {
    return this.between(a, a, 0);
  }

  mesh(indices: Uint32Array): MeshData {
    const out: Record<string, unknown> = { ...this.rest, indices };
    for (const [name, { values, wide }] of this.lanes)
      out[name] = values.slice(0, this.count * wide);
    return out as unknown as MeshData;
  }
}
