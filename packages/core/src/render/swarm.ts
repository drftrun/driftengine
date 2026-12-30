/**
 * A swarm that runs: beetles, rats, spiders, over floors, up walls and along ceilings, round an edge and away from whoever comes near. Each keeps to what it is on by asking the world two lines a step: what is before it, and what is
 * under it.
 *
 * They know nothing of each other but not to run in one another's place. What it gives up is a way to somewhere: they go toward what draws them as straight as the ground lets them, and round no maze (`@driftengine/nav` for that).
 * What would make it wrong is one that is looked at closely, which is a character.
 *
 * The same seed in the same steps is the same swarm. Nothing is allocated in a step.
 */
import type { MeshInstances } from './instances.ts';
import { chanceOf } from './burst.ts';
import { createMet } from './surfaceAsk.ts';
import type { SurfaceAsk } from './surfaceAsk.ts';

/** How many, how large, how fast, and what they run on. */
export interface SwarmOptions {
  readonly count: number;
  readonly asks: SurfaceAsk;
  readonly seed?: number;
  /** Metres a second, and how large one is, in metres. */
  readonly speed?: number;
  readonly size?: number;
  /** How far one goes aside from its way, 0 to 1: 0.5 where absent. */
  readonly strays?: number;
  /** Metres they keep from what they flee: 1.2 where absent. */
  readonly flees?: number;
}

/** Small animals that run over floors, up walls and round edges. */
export class Swarm {
  /** For `uploadInstanced` and `drawInstanced`: a mesh a metre long that looks along z and stands on y. */
  readonly data: MeshInstances;
  /** The way each looks, and straight out of what each is on: three numbers. */
  private readonly ways: Float32Array;
  private readonly outs: Float32Array;
  private readonly met = createMet();
  private ticks = 0;
  /** Where they are drawn to, and whom they flee, or null. Written by whoever has them. */
  toward: readonly [number, number, number] | null = null;
  from: readonly [number, number, number] | null = null;

  constructor(private readonly options: SwarmOptions) {
    const n = options.count;
    this.data = {
      models: new Float32Array(n * 16),
      tints: new Float32Array(n * 3).fill(1),
      capacity: n,
      count: 0,
    };
    [this.ways, this.outs] = [new Float32Array(n * 3), new Float32Array(n * 3)];
  }

  /** Let them out here, within so many metres, on whatever is under each. Those with nothing under them are not there. */
  release([x, y, z]: readonly [number, number, number], within: number): void {
    const { data, ways, outs, met, options } = this;
    const { asks, count, seed = 1 } = options;
    data.count = 0;
    for (let k = 0; k < count; k += 1) {
      const [r, a] = [Math.sqrt(chanceOf(seed, k, 1)) * within, chanceOf(seed, k, 2) * Math.PI * 2];
      const [px, pz] = [x + Math.cos(a) * r, z + Math.sin(a) * r];
      if (!asks(px, y, pz, 0, -1, 0, 50, met)) continue;
      const i = data.count++;
      data.models.set([px, y - met.far, pz], i * 16 + 12);
      outs.set([met.nx, met.ny, met.nz], i * 3);
      const b = chanceOf(seed, k, 3) * Math.PI * 2;
      ways.set([Math.cos(b), 0, Math.sin(b)], i * 3);
      this.level(i);
      this.place(i);
    }
  }

  /** One fixed step. */
  step(dt: number): void {
    const { data, ways, outs, met, options, toward, from } = this;
    const { asks, seed = 1, speed = 0.8, size = 0.05, strays = 0.5, flees = 1.2 } = options;
    this.ticks += 1;
    for (let i = 0; i < data.count; i += 1) {
      const [o, m] = [i * 3, i * 16 + 12];
      const [x, y, z] = [data.models[m], data.models[m + 1], data.models[m + 2]] as [
        number,
        number,
        number,
      ];
      /* A new mind every third of a second or so, each at its own moment. */
      const mind = Math.floor((this.ticks + chanceOf(seed, i, 4) * 20) / 20);
      let [wx, wy, wz] = [ways[o], ways[o + 1], ways[o + 2]] as [number, number, number];
      const [nx, ny, nz] = [outs[o], outs[o + 1], outs[o + 2]] as [number, number, number];
      let hurry = 0.55 + 0.6 * chanceOf(seed, i, 5);
      const steer = (tx: number, ty: number, tz: number, by: number): void => {
        const l = Math.hypot(tx, ty, tz) || 1;
        wx += (tx / l) * by;
        wy += (ty / l) * by;
        wz += (tz / l) * by;
      };
      if (toward !== null) steer(toward[0] - x, toward[1] - y, toward[2] - z, dt * 5);
      if (from !== null) {
        const near = Math.hypot(x - from[0], y - from[1], z - from[2]);
        if (near < flees) {
          steer(x - from[0], y - from[1], z - from[2], dt * 26);
          hurry += 1.4 * (1 - near / flees);
        }
      }
      /* Aside, across what it is on. */
      const aside = (chanceOf(seed + mind, i, 6) - 0.5) * strays * dt * 22;
      steer(ny * wz - nz * wy, nz * wx - nx * wz, nx * wy - ny * wx, aside);
      /* Now and then one stops. */
      if (chanceOf(seed + mind, i, 7) < 0.12 && hurry < 1.3) hurry = 0;
      ways[o] = wx;
      ways[o + 1] = wy;
      ways[o + 2] = wz;
      this.level(i);
      const go = speed * hurry * dt;
      if (go > 0) this.run(i, go, size, asks, met);
      this.place(i);
    }
  }

  private run(
    i: number,
    go: number,
    size: number,
    asks: SurfaceAsk,
    met: ReturnType<typeof createMet>,
  ): void {
    const { ways, outs } = this;
    const { models } = this.data;
    const [o, m] = [i * 3, i * 16 + 12];
    const [wx, wy, wz] = [ways[o], ways[o + 1], ways[o + 2]] as [number, number, number];
    const [nx, ny, nz] = [outs[o], outs[o + 1], outs[o + 2]] as [number, number, number];
    const high = size * 0.5;
    const [x, y, z] = [
      (models[m] as number) + nx * high,
      (models[m + 1] as number) + ny * high,
      (models[m + 2] as number) + nz * high,
    ];
    /* Something before it: up that. */
    if (asks(x, y, z, wx, wy, wz, go + high, met)) {
      this.settle(
        i,
        x + wx * met.far,
        y + wy * met.far,
        z + wz * met.far,
        met.nx,
        met.ny,
        met.nz,
        nx,
        ny,
        nz,
      );
      return;
    }
    const [ax, ay, az] = [x + wx * go, y + wy * go, z + wz * go];
    if (asks(ax, ay, az, -nx, -ny, -nz, high + size * 1.2, met)) {
      this.settle(
        i,
        ax - nx * met.far,
        ay - ny * met.far,
        az - nz * met.far,
        met.nx,
        met.ny,
        met.nz,
        wx,
        wy,
        wz,
      );
      return;
    }
    /* Nothing under it any more: round the edge, looked for from below it and back. */
    const [bx, by, bz] = [ax - nx * size, ay - ny * size, az - nz * size];
    if (asks(bx, by, bz, -wx, -wy, -wz, go + size, met)) {
      this.settle(
        i,
        bx - wx * met.far,
        by - wy * met.far,
        bz - wz * met.far,
        met.nx,
        met.ny,
        met.nz,
        -nx,
        -ny,
        -nz,
      );
      return;
    }
    /* And where there is no way round, back. */
    ways[o] = -wx;
    ways[o + 1] = -wy;
    ways[o + 2] = -wz;
  }

  /** Onto a place, looking on the way it was going over whatever turned it. */
  private settle(
    i: number,
    x: number,
    y: number,
    z: number,
    nx: number,
    ny: number,
    nz: number,
    wx: number,
    wy: number,
    wz: number,
  ): void {
    this.data.models[i * 16 + 12] = x;
    this.data.models[i * 16 + 13] = y;
    this.data.models[i * 16 + 14] = z;
    this.outs[i * 3] = nx;
    this.outs[i * 3 + 1] = ny;
    this.outs[i * 3 + 2] = nz;
    this.ways[i * 3] = wx;
    this.ways[i * 3 + 1] = wy;
    this.ways[i * 3 + 2] = wz;
    this.level(i);
  }

  /** Its way laid flat on what it is on, and of length one. */
  private level(i: number): void {
    const { ways, outs } = this;
    const o = i * 3;
    const [nx, ny, nz] = [outs[o], outs[o + 1], outs[o + 2]] as [number, number, number];
    const off =
      (ways[o] as number) * nx + (ways[o + 1] as number) * ny + (ways[o + 2] as number) * nz;
    let [x, y, z] = [
      (ways[o] as number) - off * nx,
      (ways[o + 1] as number) - off * ny,
      (ways[o + 2] as number) - off * nz,
    ];
    let l = Math.hypot(x, y, z);
    if (l < 1e-4) {
      [x, y, z] = Math.abs(ny) < 0.9 ? [nz, 0, -nx] : [1, 0, 0];
      l = Math.hypot(x, y, z);
    }
    ways[o] = x / l;
    ways[o + 1] = y / l;
    ways[o + 2] = z / l;
  }

  private place(i: number): void {
    const { ways, outs } = this;
    const { models } = this.data;
    const s = this.options.size ?? 0.05;
    const [o, m] = [i * 3, i * 16];
    const [wx, wy, wz] = [ways[o], ways[o + 1], ways[o + 2]] as [number, number, number];
    const [nx, ny, nz] = [outs[o], outs[o + 1], outs[o + 2]] as [number, number, number];
    models[m] = (ny * wz - nz * wy) * s;
    models[m + 1] = (nz * wx - nx * wz) * s;
    models[m + 2] = (nx * wy - ny * wx) * s;
    models[m + 4] = nx * s;
    models[m + 5] = ny * s;
    models[m + 6] = nz * s;
    models[m + 8] = wx * s;
    models[m + 9] = wy * s;
    models[m + 10] = wz * s;
    models[m + 15] = 1;
  }
}
