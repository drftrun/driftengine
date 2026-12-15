/**
 * Birds: a flock circling over each thing that has them, every bird's path a function of its place in the flock and the
 * clock, so a flock costs one draw and remembers nothing.
 *
 * A flock is made for as many birds as its thing asks for and made again when that changes, because the engine sizes its
 * geometry once. What a flock gives up is landing: these circle, as gulls over a harbour do, and never come down.
 */
import type { Camera, FlockHandle, FlockParams, RendererApi, Vec3 } from '@driftengine/core';
import { linearColor } from '../runtime/math.ts';
import type { Play } from '../runtime/play.ts';

interface Flock {
  readonly handle: FlockHandle;
  readonly count: number;
  readonly params: FlockParams;
  readonly tint: Vec3;
}

export class Birds {
  private readonly flocks = new Map<string, Flock>();
  private readonly seen = new Set<string>();

  constructor(private readonly renderer: RendererApi) {}

  draw(play: Play, eye: Camera, seconds: number, windX: number, windZ: number): void {
    this.seen.clear();
    for (const thing of play.having('birds')) {
      if (!thing.shown) continue;
      const count = Math.max(1, Math.min(200, Math.round(thing.number('birds', 'count'))));
      let flock = this.flocks.get(thing.id);
      if (flock !== undefined && flock.count !== count) {
        this.renderer.disposeFlock(flock.handle);
        flock = undefined;
      }
      if (flock === undefined) {
        flock = {
          handle: this.renderer.createFlock(count),
          count,
          params: { center: [0, 0, 0], radius: 0, height: 0, count, speed: 0, scale: 0 },
          tint: [0, 0, 0],
        };
        this.flocks.set(thing.id, flock);
      }
      this.seen.add(thing.id);
      const { params } = flock;
      const at = play.place(thing);
      for (let k = 0; k < 3; k += 1) params.center[k] = at[k] as number;
      params.radius = thing.number('birds', 'radius');
      params.height = thing.number('birds', 'height');
      params.speed = thing.number('birds', 'speed');
      /* A flock is told half a wingspan; a person says the whole of one. */
      params.scale = thing.number('birds', 'size') / 2;
      linearColor(thing.text('birds', 'color'), flock.tint);
      this.renderer.drawFlock(flock.handle, eye, seconds, params, flock.tint, windX, windZ);
    }
    for (const [id, flock] of this.flocks)
      if (!this.seen.has(id)) {
        this.renderer.disposeFlock(flock.handle);
        this.flocks.delete(id);
      }
  }

  dispose(): void {
    for (const flock of this.flocks.values()) this.renderer.disposeFlock(flock.handle);
    this.flocks.clear();
  }
}
