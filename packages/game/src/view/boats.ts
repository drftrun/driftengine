/** Boats, drawn: one mesh for each look, wherever a boat of it is, where its place has it between two steps. */
import { MAX_DRY_HULLS } from '@driftengine/core';
import type {
  DryHulls,
  MeshHandle,
  RendererApi,
  ShadowCasterSink,
  SurfaceMaterial,
  SurfaceTextureHandle,
} from '@driftengine/core';
import { boatSize } from '../runtime/boatShape.ts';
import { keelAtRest } from '../runtime/afloat.ts';
import { surfaceAt } from '../runtime/water.ts';
import type { Play } from '../runtime/play.ts';
import type { Thing } from '../runtime/thing.ts';
import { boatMesh } from './boatMesh.ts';
import type { BoatLook } from './boatMesh.ts';
import { moverOf } from './movers.ts';
import { between } from './placing.ts';
import { WEATHER_ON_MOVERS } from './weather.ts';

interface Made {
  readonly mesh: MeshHandle;
  used: number;
}

interface Seen {
  readonly thing: Thing;
  readonly made: Made;
  readonly at: Float32Array;
  shadow: boolean;
}

const lookOf = (thing: Thing): BoatLook => {
  const [length, beam, depth] = boatSize(thing);
  return {
    length,
    beam,
    depth,
    color: thing.text('boat', 'color'),
    trim: thing.text('boat', 'trim'),
    inside: thing.text('boat', 'inside'),
    seats: Math.max(0, Math.round(thing.number('boat', 'seats'))),
    rowlocks: thing.on('boat', 'rowlocks'),
    cabin: thing.on('boat', 'cabin'),
    mast: thing.text('boat', 'mast') || 'none',
  };
};

/** Which of the boats seen are the right way up, kept from frame to frame. */
const near: number[] = [];

/** Looks kept after they were last seen, before the oldest are let go: a colour being dragged makes one at every step. */
const KEPT = 16;

export class Boats {
  private readonly made = new Map<string, Made>();
  private readonly seen: Seen[] = [];
  private count = 0;
  private frame = 0;
  /** Painted wood: a little sheen, and no more. */
  private readonly paint: SurfaceMaterial<SurfaceTextureHandle> = {
    reflectivity: 0.12,
    weathered: WEATHER_ON_MOVERS,
  };

  constructor(private readonly renderer: RendererApi) {}

  private of(thing: Thing): Made {
    const look = lookOf(thing);
    const key = JSON.stringify(look);
    let one = this.made.get(key);
    if (one === undefined) {
      one = { mesh: this.renderer.createMesh(boatMesh(look), { label: 'boat' }), used: 0 };
      this.made.set(key, one);
    }
    one.used = this.frame;
    return one;
  }

  update(play: Play, alpha: number): void {
    this.frame += 1;
    this.count = 0;
    for (const thing of play.having('boat')) {
      if (!thing.shown) continue;
      const made = this.of(thing);
      const seen = (this.seen[this.count] = {
        thing,
        made,
        at: this.seen[this.count]?.at ?? new Float32Array(16),
        shadow: thing.on('boat', 'shadow'),
      });
      between(thing, alpha, seen.at, 0);
      this.count += 1;
    }
    if (this.made.size > KEPT)
      for (const [key, one] of this.made)
        if (this.frame - one.used > 240) {
          this.renderer.disposeMesh(one.mesh);
          this.made.delete(key);
        }
  }

  /**
   * The hulls the water is to keep dry inside, nearest the eye first, where they are drawn this frame: every boat the right
   * way up. One turned over is not dry inside, and its hull is over the water there anyway.
   */
  dry(play: Play, eyeX: number, eyeZ: number, out: DryHulls): DryHulls {
    out.count = 0;
    near.length = 0;
    for (let i = 0; i < this.count; i += 1) {
      const { at } = this.seen[i] as Seen;
      if ((at[5] as number) < 0.5) continue;
      near.push(i);
    }
    const far = (i: number): number => {
      const { at } = this.seen[i] as Seen;
      return ((at[12] as number) - eyeX) ** 2 + ((at[14] as number) - eyeZ) ** 2;
    };
    if (near.length > MAX_DRY_HULLS) near.sort((a, b) => far(a) - far(b));
    for (const i of near) {
      if (out.count === MAX_DRY_HULLS) break;
      const { thing, at } = this.seen[i] as Seen;
      const [length, beam, depth] = boatSize(thing);
      /*
       * Its outline where it meets the water, which a round hull has narrower than its gunwale: a section is a quarter
       * ellipse, so at a draft d of a depth D it is sqrt(1 - (1 - d/D)^2) as wide. The gunwale's outline left a strip of
       * sea cut away outside the hull, and the bottom showed through it.
       */
      const sea = surfaceAt(play, at[12] as number, at[14] as number);
      const draft = sea === null ? 0 : sea.y - keelAtRest(thing);
      /* Only a hull the water's surface crosses keeps it out: one ashore is out of it, one sunk past its gunwale is full. */
      if (draft <= 0 || draft >= depth) continue;
      const rise = draft / depth;
      const waterline = Math.sqrt(1 - (1 - rise) * (1 - rise));
      const fx = at[8] as number;
      const fz = at[10] as number;
      const flat = Math.sqrt(fx * fx + fz * fz) || 1;
      const k = out.count * 4;
      out.places[k] = at[12] as number;
      out.places[k + 1] = at[14] as number;
      out.places[k + 2] = fx / flat;
      out.places[k + 3] = fz / flat;
      /* A little inside its planks, so the sea comes right up to the hull outside it. */
      out.sizes[k] = (length / 2) * 0.98;
      out.sizes[k + 1] = (beam / 2) * waterline * 0.96;
      out.count += 1;
    }
    return out;
  }

  cast(sink: ShadowCasterSink): void {
    for (let i = 0; i < this.count; i += 1) {
      const { made, at, shadow } = this.seen[i] as Seen;
      if (shadow) sink.mesh(made.mesh, at);
    }
  }

  draw(): void {
    if (this.count === 0) return;
    this.renderer.setMaterial(this.paint);
    for (let i = 0; i < this.count; i += 1) {
      const { thing, made, at } = this.seen[i] as Seen;
      this.renderer.drawMesh(made.mesh, at, 0, null, moverOf(thing, 'boat'));
    }
    this.renderer.setMaterial(null);
  }

  dispose(): void {
    for (const one of this.made.values()) this.renderer.disposeMesh(one.mesh);
    this.made.clear();
  }
}
