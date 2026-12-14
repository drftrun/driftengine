/**
 * Light seen in the air: the cone of a spot, as dust or haze would show it.
 *
 * Drawn after everything that cannot be seen through, and added to it, so it stops at walls and never covers anything. It
 * is the light that is drawn and not the air, so it gives nothing to what it falls on: the lamp itself does that.
 */
import { buildLightVolume } from '@driftengine/core';
import type { Camera, Environment, MeshHandle, RendererApi } from '@driftengine/core';
import { RADIANS, linearColor } from '../runtime/math.ts';
import type { Play } from '../runtime/play.ts';
import { between } from './placing.ts';

interface Hull {
  readonly mesh: MeshHandle;
  used: number;
}

const WHITE: [number, number, number] = [1, 1, 1];

export class Beams {
  private readonly hulls = new Map<string, Hull>();
  private readonly place = new Float32Array(16);
  private readonly model = new Float32Array(16);
  private frame = 0;

  constructor(private readonly renderer: RendererApi) {}

  private hull(length: number, spread: number, color: string): MeshHandle {
    const key = `${length}|${spread.toFixed(4)}|${color}`;
    let one = this.hulls.get(key);
    if (one === undefined) {
      linearColor(color, WHITE);
      one = {
        mesh: this.renderer.createMesh(
          buildLightVolume({ lengthM: length, spread, color: [...WHITE], sides: 20 }),
          { label: 'beam' },
        ),
        used: 0,
      };
      this.hulls.set(key, one);
    }
    one.used = this.frame;
    return one.mesh;
  }

  /** `shown` is how much the picture is brightened before it is seen: a beam is as bright at night as it was asked to be. */
  draw(play: Play, camera: Camera, env: Environment, alpha: number, shown: number): void {
    this.frame += 1;
    for (const thing of play.having('light')) {
      const beam = thing.number('light', 'beam');
      const strength = thing.number('light', 'strength');
      if (beam <= 0 || strength <= 0 || !thing.shown || thing.text('light', 'kind') !== 'spot')
        continue;
      const length = thing.number('light', 'range');
      const spread = Math.tan(Math.min(80, thing.number('light', 'angle') / 2) * RADIANS);
      between(thing, alpha, this.place, 0);
      /* A spot looks along its own -z, and a hull opens along +z. */
      const { place: p, model: m } = this;
      for (let r = 0; r < 4; r += 1) {
        m[r] = -(p[r] as number);
        m[4 + r] = p[4 + r] as number;
        m[8 + r] = -(p[8 + r] as number);
        m[12 + r] = p[12 + r] as number;
      }
      this.renderer.drawLightVolume(
        this.hull(length, spread, thing.text('light', 'color')),
        m,
        camera,
        beam / Math.max(0.25, shown),
        length,
        spread,
        { env },
      );
    }
    for (const [key, one] of this.hulls)
      if (this.frame - one.used > 120) {
        this.renderer.disposeMesh(one.mesh);
        this.hulls.delete(key);
      }
  }

  dispose(): void {
    for (const one of this.hulls.values()) this.renderer.disposeMesh(one.mesh);
    this.hulls.clear();
  }
}
