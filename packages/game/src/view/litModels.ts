/**
 * Models that wear baked light: their surfaces drawn out of the meshes that were lit, each copy with its own place on a page.
 *
 * A model is lit surface by surface. What of it has light is drawn here, and `covers` tells whoever draws models what to leave out: its glass, and whatever else was not lit, is drawn as ever.
 */
import type { InstancedHandle, MeshInstances, RendererApi } from '@driftengine/core';
import { createMeshInstances } from '@driftengine/core';
import type { Thing } from '../runtime/thing.ts';
import { lookOfModel } from '../light/looks.ts';
import type { Baked, Worn } from './baked.ts';

export interface LitBatch {
  readonly worn: Worn;
  /** The model's file, and which of its surfaces. */
  readonly path: string;
  readonly surface: string;
  readonly handle: InstancedHandle;
  readonly data: MeshInstances;
  /** One of its things, whose materials it wears. */
  thing: Thing | null;
}

export class LitModels {
  readonly batches: LitBatch[] = [];
  private version = -1;
  private readonly lit = new Set<string>();
  private sum = 0;

  constructor(
    private readonly renderer: RendererApi,
    private readonly baked: Baked,
  ) {}

  /** Whether a surface of a thing's model is drawn here, by `gather`'s last word. */
  covers(thing: string, surface: string): boolean {
    return this.lit.has(`${thing}|${surface}`);
  }

  /**
   * Which of these wear their light now. `placed` says where a thing's model stands; a copy of a piece the model itself repeats is told apart by whose it is, and goes with its thing.
   *
   * Answers whether anything has changed, since then what is not lit has to be sorted again too.
   */
  gather(things: Iterable<Thing>, placed: (thing: Thing) => Float32Array | null): boolean {
    const { baked, batches } = this;
    if (this.version !== baked.version) {
      this.dispose();
      this.version = baked.version;
      for (const worn of baked.worn) {
        const { of } = worn.piece;
        const bar = of.lastIndexOf('|');
        if (bar < 0) continue;
        const data = {
          ...createMeshInstances(worn.piece.things.length),
          lightmapRegions: new Float32Array(worn.piece.things.length * 4),
        };
        batches.push({
          worn,
          path: of.slice(0, bar),
          surface: of.slice(bar + 1),
          data,
          handle: this.renderer.createInstanced(worn.mesh, data.capacity, { cull: true }),
          thing: null,
        });
      }
    }
    if (batches.length === 0) return false;
    const on = new Map<string, Thing>();
    let sum = baked.isOff ? 1 : 0;
    for (const thing of things) {
      const copies = baked.of(thing.id);
      const at = copies.length === 0 || !thing.shown ? null : placed(thing);
      const look = at === null ? null : lookOfModel(thing, at);
      if (
        look === null ||
        !copies.every(({ worn, copy }) => baked.worn[worn]?.piece.looks[copy] === look)
      )
        continue;
      on.set(thing.id, thing);
      sum = (Math.imul(sum, 31) + thing.serial + 7) | 0;
    }
    if (sum === this.sum) return false;
    this.sum = sum;
    this.lit.clear();
    for (const batch of batches) {
      const { piece } = batch.worn;
      const { data } = batch;
      batch.thing = null;
      let n = 0;
      for (const [copy, id] of piece.things.entries()) {
        const thing = on.get(id);
        if (thing === undefined) continue;
        batch.thing ??= thing;
        this.lit.add(`${id}|${batch.surface}`);
        data.models.set(piece.stood.subarray(copy * 16, copy * 16 + 16), n * 16);
        data.lightmapRegions?.set(piece.regions.subarray(copy * 4, copy * 4 + 4), n * 4);
        n += 1;
      }
      data.count = n;
      if (n > 0) this.renderer.uploadInstanced(batch.handle, data);
    }
    return true;
  }

  dispose(): void {
    for (const { handle } of this.batches) this.renderer.disposeInstanced(handle);
    this.batches.length = 0;
    this.lit.clear();
    this.sum = 0;
  }
}
