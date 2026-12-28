/** Cars, drawn: one set of meshes for each look, wherever one of them is. */
import type {
  MeshHandle,
  RendererApi,
  ShadowCasterSink,
  SurfaceMaterial,
  SurfaceTextureHandle,
} from '@driftengine/core';
import { CARS, carKind } from '../runtime/carShape.ts';
import type { Play } from '../runtime/play.ts';
import type { Thing } from '../runtime/thing.ts';
import { carMeshes } from './carMesh.ts';
import type { CarLook } from './carMesh.ts';
import { between } from './placing.ts';
import { moverOf } from './movers.ts';
import { WEATHER_ON_MOVERS } from './weather.ts';

interface Made {
  readonly body: MeshHandle;
  readonly glass: MeshHandle;
  readonly lights: MeshHandle;
  used: number;
}
interface Seen {
  readonly thing: Thing;
  readonly made: Made;
  readonly at: Float32Array;
  shadow: boolean;
}

const lookOf = (thing: Thing): CarLook => ({
  kind: carKind(thing),
  color: thing.text('car', 'color'),
  accent: thing.text('car', 'accent'),
  stripes: thing.on('car', 'stripes'),
  spoiler: thing.on('car', 'spoiler'),
  glass: thing.text('car', 'glass'),
});

const KEPT = 16;

export class Cars {
  private readonly made = new Map<string, Made>();
  private readonly seen: Seen[] = [];
  private count = 0;
  private frame = 0;
  private readonly paint: SurfaceMaterial<SurfaceTextureHandle> = {
    reflectivity: 0.32,
    weathered: WEATHER_ON_MOVERS,
  };
  private readonly glass: SurfaceMaterial<SurfaceTextureHandle> = {
    weathered: 0,
    reflectivity: 0.55,
    roughnessScale: 1,
  };
  private readonly lit: SurfaceMaterial<SurfaceTextureHandle> = {
    weathered: 0,
    reflectivity: 0.2,
  };

  constructor(private readonly renderer: RendererApi) {}

  private of(thing: Thing): Made {
    const look = lookOf(thing);
    const key = JSON.stringify(look);
    let one = this.made.get(key);
    if (one === undefined) {
      const { body, glass, lights } = carMeshes(look);
      one = {
        body: this.renderer.createMesh(body, { label: 'car' }),
        glass: this.renderer.createMesh(glass, { label: 'car glass' }),
        lights: this.renderer.createMesh(lights, { label: 'car lights' }),
        used: 0,
      };
      this.made.set(key, one);
    }
    one.used = this.frame;
    return one;
  }

  update(play: Play, alpha: number): void {
    this.frame += 1;
    this.count = 0;
    for (const thing of play.having('car')) {
      if (!thing.shown) continue;
      const made = this.of(thing);
      const seen = (this.seen[this.count] = {
        thing,
        made,
        at: this.seen[this.count]?.at ?? new Float32Array(16),
        shadow: thing.on('car', 'shadow'),
      });
      between(thing, alpha, seen.at, 0);
      const size = thing.number('car', 'size') || 1;
      if (size !== 1) for (let k = 0; k < 12; k += 1) seen.at[k] = (seen.at[k] as number) * size;
      this.count += 1;
    }
    /* A colour being dragged leaves a car behind at every step. */
    if (this.made.size > KEPT)
      for (const [key, one] of this.made)
        if (this.frame - one.used > 240) {
          this.release(one);
          this.made.delete(key);
        }
  }

  cast(sink: ShadowCasterSink): void {
    for (let i = 0; i < this.count; i += 1) {
      const { made, at, shadow } = this.seen[i] as Seen;
      if (!shadow) continue;
      sink.mesh(made.body, at);
      sink.mesh(made.glass, at);
    }
  }

  draw(): void {
    if (this.count === 0) return;
    for (const [material, part] of [
      [this.paint, 'body'],
      [this.glass, 'glass'],
      [this.lit, 'lights'],
    ] as const) {
      this.renderer.setMaterial(material);
      for (let i = 0; i < this.count; i += 1) {
        const { thing, made, at } = this.seen[i] as Seen;
        this.renderer.drawMesh(made[part], at, 0, null, moverOf(thing, part));
      }
    }
    this.renderer.setMaterial(null);
  }

  private release(one: Made): void {
    for (const mesh of [one.body, one.glass, one.lights]) this.renderer.disposeMesh(mesh);
  }

  dispose(): void {
    for (const one of this.made.values()) this.release(one);
    this.made.clear();
  }
}

/** How tall a car stands, for whoever frames one. */
export const carHeight = (thing: Thing): number =>
  CARS[carKind(thing)].height * (thing.number('car', 'size') || 1);
