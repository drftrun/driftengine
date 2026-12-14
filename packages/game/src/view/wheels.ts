/** The wheels of every car, at the height their springs hold them, turned and rolling. */
import { createMeshInstances } from '@driftengine/core';
import type {
  InstancedHandle,
  MeshHandle,
  MeshInstances,
  RendererApi,
  ShadowCasterSink,
} from '@driftengine/core';
import { linearColor } from '../runtime/math.ts';
import type { Play } from '../runtime/play.ts';
import type { Car } from '../runtime/vehicle.ts';
import { wheelOf } from '../runtime/carShape.ts';
import { wheelMesh } from './carMesh.ts';
import { between } from './placing.ts';

const body = new Float32Array(16);
const tint: [number, number, number] = [1, 1, 1];
const MOST = 256;
/** How far a wheel hangs below its mount with nothing under it, which is the physics' own default. */
const TRAVEL = 0.3;

export class Wheels {
  private mesh: MeshHandle | null = null;
  private batch: InstancedHandle | null = null;
  private readonly data: MeshInstances = createMeshInstances(MOST);

  constructor(private readonly renderer: RendererApi) {}

  private make(): InstancedHandle {
    const wheel = wheelMesh();
    this.mesh = this.renderer.createMesh(wheel, { label: 'wheel' });
    this.batch = this.renderer.createInstanced(this.mesh, MOST);
    return this.batch;
  }

  update(play: Play, alpha: number): void {
    const { data } = this;
    data.count = 0;
    for (const thing of play.having('vehicle')) {
      const car = thing.memory.get('car') as Car | undefined;
      if (car === undefined || !thing.shown) continue;
      between(thing, alpha, body, 0);
      linearColor(thing.text('vehicle', 'wheels'), tint);
      const middle = play.solids.outline(thing)?.offset[1] ?? 0;
      car.wheels.forEach((wheel, i) => {
        if (data.count >= MOST) return;
        const lift = car.vehicle.compression[i] ?? 0;
        const steer = wheel.steers ? Math.atan(car.pedals.steer * 0.62) : 0;
        const [ss, cs] = [Math.sin(steer), Math.cos(steer)];
        const [sr, cr] = [Math.sin(car.roll[i] as number), Math.cos(car.roll[i] as number)];
        const r = car.radius;
        /* Rolled about its axle and then steered about the upright, in the car's own space. */
        const axes = [
          [cs * r, 0, -ss * r],
          [ss * sr * r, cr * r, cs * sr * r],
          [ss * cr * r, -sr * r, cs * cr * r],
          [wheel.x, wheel.y + middle - TRAVEL + lift, wheel.z],
        ] as const;
        const at = data.count * 16;
        axes.forEach((axis, c) => {
          for (let k = 0; k < 3; k += 1)
            data.models[at + c * 4 + k] =
              (body[k] as number) * axis[0] +
              (body[4 + k] as number) * axis[1] +
              (body[8 + k] as number) * axis[2] +
              (c === 3 ? (body[12 + k] as number) : 0);
          data.models[at + c * 4 + 3] = c === 3 ? 1 : 0;
        });
        data.tints.set(tint, data.count * 3);
        data.count += 1;
      });
    }
    /* A car nobody drives stands on its wheels all the same. */
    for (const thing of play.having('car')) {
      if (!thing.shown || thing.memory.has('car')) continue;
      between(thing, alpha, body, 0);
      linearColor('#1c1e22', tint);
      const { radius: r, x, front, back } = wheelOf(thing);
      for (const [wx, wz] of [
        [x, front],
        [-x, front],
        [x, -back],
        [-x, -back],
      ] as const) {
        if (data.count >= MOST) break;
        const at = data.count * 16;
        for (let c = 0; c < 4; c += 1)
          for (let k = 0; k < 4; k += 1)
            data.models[at + c * 4 + k] =
              c < 3
                ? (body[c * 4 + k] as number) * r
                : (body[k] as number) * wx +
                  (body[4 + k] as number) * r +
                  (body[8 + k] as number) * wz +
                  (body[12 + k] as number);
        data.tints.set(tint, data.count * 3);
        data.count += 1;
      }
    }
    if (data.count > 0) this.renderer.uploadInstanced(this.batch ?? this.make(), data);
  }

  cast(sink: ShadowCasterSink): void {
    if (this.batch !== null && this.data.count > 0) sink.instanced?.(this.batch, this.data);
  }

  draw(): void {
    if (this.batch !== null && this.data.count > 0)
      this.renderer.drawInstanced(this.batch, this.data);
  }

  dispose(): void {
    if (this.batch !== null) this.renderer.disposeInstanced(this.batch);
    if (this.mesh !== null) this.renderer.disposeMesh(this.mesh);
  }
}
