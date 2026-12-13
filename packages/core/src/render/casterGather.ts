/**
 * The rigid casters of one shadow pass, put with those like them and drawn once for all of them.
 *
 * **A caster costs what a draw costs, and a scene has more of them than it has draws**: each map is an
 * enumeration of its own, the sun's two and six a lamp. Ten thousand boxes took 3 ms a frame to draw and
 * 22 to cast. Consecutive like draws are gathered in the lit pass (`drawRun.ts`); here they need not be
 * consecutive, because a depth pass keeps the nearest thing whatever order it came in. So everything an
 * enumeration offers is held, a posts-and-rails fence is two draws and not one per post, and each kind
 * is drawn when the enumeration is done.
 *
 * **What is offered is copied as it is offered**: the placement, and what of its material a depth pass
 * reads. A caller drawing everything through one matrix and one material object, changed between two
 * calls, casts what it would have.
 *
 * What cannot be an instance is refused, and the caller draws it as it did: a placement that is not
 * affine, and a mesh with a channel, whose sway the instanced stage has no location left for. And
 * **fewer than `RUN_WORTH` of a kind are handed back one by one**, so a scene of single things builds no
 * pipeline it would not earn.
 */
import type { CutoutCaster } from './cutoutCaster.ts';
import { packRunInstance } from './drawRun.ts';
import { INSTANCE_FLOATS } from './instances.ts';

/** Casters of one kind: one mesh, culled one way, cut out one way or not at all. */
interface Kind<Mesh, Texture> {
  mesh: Mesh | null;
  twoSided: boolean;
  cutout: CutoutCaster<Texture> | null;
  count: number;
  /** Its first and its last, the others reached through `next`. */
  first: number;
  last: number;
  /** Where its placements begin among those `pack` laid out, in instances. */
  at: number;
  /** Another kind of the same mesh, or null. */
  beside: Kind<Mesh, Texture> | null;
  /** Where `cutout` is kept, made by the first cutout this object stands for. */
  held: Writable<CutoutCaster<Texture>> | null;
}

type Writable<T> = { -readonly [K in keyof T]: T[K] };

const FIRST_ROOM = 256;

export class CasterGather<Mesh extends object, Texture> {
  /** Every kind met since `begin`, in the order it was; the objects are kept from pass to pass. */
  private readonly kinds: Kind<Mesh, Texture>[] = [];
  private met = 0;
  private readonly byMesh = new Map<Mesh, Kind<Mesh, Texture>>();
  private packed = new Float32Array(FIRST_ROOM * INSTANCE_FLOATS);
  private next = new Int32Array(FIRST_ROOM);
  private laid = new Float32Array(0);
  private count = 0;
  private lately: Kind<Mesh, Texture> | null = null;
  /** True between `begin` and the end of `drain`: casters offered outside that are drawn at once. */
  open = false;

  begin(): void {
    this.count = 0;
    this.met = 0;
    this.lately = null;
    this.byMesh.clear();
    this.open = true;
  }

  /** Hold one caster. False where it cannot be an instance, which the caller then draws itself. */
  add(
    mesh: Mesh,
    model: ArrayLike<number>,
    twoSided: boolean,
    cutout: CutoutCaster<Texture> | null,
  ): boolean {
    if (this.count === this.next.length) this.grow();
    const at = this.count;
    if (!packRunInstance(this.packed, at * INSTANCE_FLOATS, model, null)) return false;
    const kind = this.kindOf(mesh, twoSided, cutout);
    if (kind.count === 0) kind.first = at;
    else this.next[kind.last] = at;
    kind.last = at;
    kind.count += 1;
    this.count += 1;
    return true;
  }

  /** Every kind that was offered, and then nothing is held. */
  drain(draw: (kind: Kind<Mesh, Texture>) => void): void {
    this.open = false;
    for (let i = 0; i < this.met; i++) {
      const kind = this.kinds[i] as Kind<Mesh, Texture>;
      draw(kind);
      kind.mesh = null;
      kind.cutout = null;
    }
    this.begin();
    this.open = false;
  }

  /**
   * The placements of every kind of `least` or more, kind by kind, for a backend that sends them all
   * before its first draw: an upload between two draws ends the pass they are in, and a phone then
   * writes its tiles out and reads them back. Good until the next call; `count` instances of it are.
   */
  pack(least: number): { readonly instances: Float32Array; readonly count: number } {
    let count = 0;
    for (let i = 0; i < this.met; i++) {
      const kind = this.kinds[i] as Kind<Mesh, Texture>;
      if (kind.count < least) continue;
      kind.at = count;
      count += kind.count;
    }
    if (this.laid.length < count * INSTANCE_FLOATS) {
      this.laid = new Float32Array(Math.max(this.packed.length, count * INSTANCE_FLOATS));
    }
    for (let i = 0; i < this.met; i++) {
      const kind = this.kinds[i] as Kind<Mesh, Texture>;
      if (kind.count >= least) this.copy(kind.first, kind.count, this.laid, kind.at);
    }
    return { instances: this.laid, count };
  }

  /**
   * Copy up to `most` of a kind's placements into `out` from instance `at`, from caster `from` on,
   * which is `first` to begin with. The caster to go on from, for a kind longer than one buffer holds.
   */
  copy(from: number, most: number, out: Float32Array, at: number): number {
    let caster = from;
    let write = at * INSTANCE_FLOATS;
    for (let i = 0; i < most; i++) {
      const read = caster * INSTANCE_FLOATS;
      for (let k = 0; k < INSTANCE_FLOATS; k++) out[write + k] = this.packed[read + k] as number;
      write += INSTANCE_FLOATS;
      caster = this.next[caster] as number;
    }
    return caster;
  }

  /** One caster's placement as the matrix it was offered as, into `out`; the caster after it. */
  modelOf(caster: number, out: Float32Array): number {
    const read = caster * INSTANCE_FLOATS;
    for (let k = 0; k < 16; k++) out[k] = this.packed[read + k] as number;
    /* The row an instance carries its texture cell in. See `packRunInstance`. */
    out[3] = 0;
    out[7] = 0;
    out[11] = 0;
    out[15] = 1;
    return this.next[caster] as number;
  }

  private kindOf(
    mesh: Mesh,
    twoSided: boolean,
    cutout: CutoutCaster<Texture> | null,
  ): Kind<Mesh, Texture> {
    const lately = this.lately;
    if (lately !== null && lately.mesh === mesh && same(lately, twoSided, cutout)) return lately;
    const first = this.byMesh.get(mesh) ?? null;
    let kind = first;
    while (kind !== null && !same(kind, twoSided, cutout)) kind = kind.beside;
    if (kind === null) {
      kind = this.kinds[this.met] ??= {
        mesh: null,
        twoSided: false,
        cutout: null,
        count: 0,
        first: 0,
        last: 0,
        at: 0,
        beside: null,
        held: null,
      };
      this.met += 1;
      kind.mesh = mesh;
      kind.twoSided = twoSided;
      /* A copy: `cutoutOf` answers into one object of its own, and answers again for the next. */
      kind.cutout = cutout === null ? null : Object.assign((kind.held ??= { ...cutout }), cutout);
      kind.count = 0;
      kind.beside = first;
      this.byMesh.set(mesh, kind);
    }
    this.lately = kind;
    return kind;
  }

  private grow(): void {
    const packed = new Float32Array(this.packed.length * 2);
    packed.set(this.packed);
    this.packed = packed;
    const next = new Int32Array(this.next.length * 2);
    next.set(this.next);
    this.next = next;
  }
}

export type CasterKind<Mesh, Texture> = Kind<Mesh, Texture>;

function same<Texture>(
  kind: { readonly twoSided: boolean; readonly cutout: CutoutCaster<Texture> | null },
  twoSided: boolean,
  cutout: CutoutCaster<Texture> | null,
): boolean {
  const held = kind.cutout;
  if (kind.twoSided !== twoSided || (held === null) !== (cutout === null)) return false;
  if (held === null || cutout === null) return true;
  return (
    held.albedo === cutout.albedo &&
    held.cutoff === cutout.cutoff &&
    held.dithered === cutout.dithered &&
    held.u === cutout.u &&
    held.v === cutout.v &&
    held.uOffset === cutout.uOffset &&
    held.vOffset === cutout.vOffset
  );
}
