/**
 * Debris: chips, shells, splinters, coins, which fall, bounce, roll out and lie there. Hundreds of them for what a few bodies cost, since each is a place with a speed and asks the world one line a step while it moves and nothing once
 * it lies.
 *
 * What it gives up is each other: two pieces lie in one place and nothing is moved by them. What would make it wrong is a piece somebody can take or kick, and that is a body.
 *
 * Stepped in fixed steps it is the same every time, and between two of them `models` is where they stood after the last: a piece is small and quick, and nobody follows one with their eyes. Nothing is allocated in a step.
 */
import type { MeshInstances } from './instances.ts';
import { chanceOf } from './burst.ts';
import { createMet } from './surfaceAsk.ts';
import type { SurfaceAsk } from './surfaceAsk.ts';

type Three = readonly [number, number, number];
/** How many at most, and what they fall on. */
export interface DebrisOptions {
  /** How many there may be: the oldest gives its place to a new one. */
  readonly most: number;
  readonly asks: SurfaceAsk;
  /** Metres a second each second: 9.8 where absent. */
  readonly falls?: number;
  /** How much of its speed it keeps as it bounces, 0 to 1: 0.35 where absent. */
  readonly bounces?: number;
  /** And how much along what it hits: 0.7 where absent. */
  readonly slides?: number;
  /** Seconds it lies there before it is taken away: for good where absent. */
  readonly liesSec?: number;
}
/** One throw of it: where, how many, how fast and how large. */
export interface DebrisThrown {
  readonly at: Three;
  /** Which way they go at most, and metres a second. */
  readonly way?: Three;
  readonly speed: number;
  /** Degrees off that way, at most: 60 where absent. */
  readonly spread?: number;
  readonly count: number;
  /** Half of how large one is, first and last of what there is of them. */
  readonly size: readonly [number, number];
  readonly seed: number;
  readonly tint?: Three;
}
/** Slower than this, on something that is no slope, it lies. */
const LIES = 0.35;
const FLAT = 0.6;

/** Hundreds of small things that fall, bounce and lie where they end up. */
export class Debris {
  /** For `uploadInstanced` and `drawInstanced`, of a mesh one metre across. */
  readonly data: MeshInstances;
  private readonly speeds: Float32Array;
  private readonly spins: Float32Array;
  private readonly turns: Float32Array;
  private readonly sizes: Float32Array;
  /** Seconds since it came to lie; under nought while it moves. */
  private readonly lain: Float32Array;
  private readonly met = createMet();
  private next = 0;
  private isNew = false;

  constructor(private readonly options: DebrisOptions) {
    const n = Math.max(1, options.most);
    this.data = {
      models: new Float32Array(n * 16),
      tints: new Float32Array(n * 3).fill(1),
      capacity: n,
      count: 0,
    };
    [this.speeds, this.spins, this.turns, this.sizes, this.lain] = [
      new Float32Array(n * 3),
      new Float32Array(n * 3),
      new Float32Array(n * 4),
      new Float32Array(n),
      new Float32Array(n),
    ];
  }

  throw({
    at,
    way = [0, 1, 0],
    speed,
    spread = 60,
    count,
    size,
    seed,
    tint = [1, 1, 1],
  }: DebrisThrown): void {
    const { data, speeds, spins, turns, sizes, lain } = this;
    const widest = Math.cos((spread * Math.PI) / 180);
    const long = Math.hypot(...way) || 1;
    const [wx, wy, wz] = way.map((x) => x / long) as [number, number, number];
    for (let k = 0; k < count; k += 1) {
      const i = this.next;
      this.next = (i + 1) % data.capacity;
      data.count = Math.min(data.capacity, data.count + 1);
      /* Any way at all, turned toward the one asked for until it is within its spread. */
      const y = chanceOf(seed, k, 1) * 2 - 1;
      const a = chanceOf(seed, k, 2) * Math.PI * 2;
      const r = Math.sqrt(1 - y * y);
      let [dx, dy, dz] = [Math.cos(a) * r, y, Math.sin(a) * r];
      const along = dx * wx + dy * wy + dz * wz;
      const c = widest + (1 - widest) * chanceOf(seed, k, 3);
      const side = Math.hypot(dx - along * wx, dy - along * wy, dz - along * wz) || 1;
      const s = Math.sqrt(1 - c * c) / side;
      [dx, dy, dz] = [
        wx * c + (dx - along * wx) * s,
        wy * c + (dy - along * wy) * s,
        wz * c + (dz - along * wz) * s,
      ];
      const fast = speed * (0.45 + 0.55 * chanceOf(seed, k, 4));
      const q = [0, 1, 2, 3].map((n) => chanceOf(seed, k, 5 + n) - 0.5) as [
        number,
        number,
        number,
        number,
      ];
      const l = Math.hypot(...q) || 1;
      for (let n = 0; n < 4; n += 1) turns[i * 4 + n] = (q[n] as number) / l;
      const each = [dx, dy, dz];
      for (let n = 0; n < 3; n += 1) {
        data.models[i * 16 + 12 + n] = at[n] as number;
        speeds[i * 3 + n] = (each[n] as number) * fast;
        spins[i * 3 + n] = (chanceOf(seed, k, 9 + n) - 0.5) * 30;
        data.tints[i * 3 + n] = tint[n] as number;
      }
      sizes[i] = size[0] + (size[1] - size[0]) * chanceOf(seed, k, 12) ** 2;
      lain[i] = -1;
      this.place(i);
    }
    this.isNew = true;
  }

  /** How many still move. */
  get moving(): number {
    let n = 0;
    for (let i = 0; i < this.data.count; i += 1) if ((this.lain[i] as number) < 0) n += 1;
    return n;
  }

  /** One fixed step. Whether anything is elsewhere than it was, and has to be sent to the card. */
  step(dt: number): boolean {
    const { data, speeds, spins, turns, sizes, lain, met } = this;
    const { asks, falls = 9.8, bounces = 0.35, slides = 0.7, liesSec = Infinity } = this.options;
    let is = this.isNew;
    this.isNew = false;
    for (let i = 0; i < data.count; i += 1) {
      const [s, m] = [i * 3, i * 16 + 12];
      const half = sizes[i] as number;
      if ((lain[i] as number) >= 0) {
        if (liesSec === Infinity || half === 0) continue;
        lain[i] = (lain[i] as number) + dt;
        if ((lain[i] as number) < liesSec) continue;
        /* Gone is nothing across: its place is the next one's when it comes to that. */
        sizes[i] = 0;
        this.place(i);
        is = true;
        continue;
      }
      is = true;
      speeds[s + 1] = (speeds[s + 1] as number) - falls * dt;
      let left = dt;
      /* Twice in a step at most: into a corner and out of it. */
      for (let turn = 0; turn < 2 && left > 0; turn += 1) {
        const [vx, vy, vz] = [
          speeds[s] as number,
          speeds[s + 1] as number,
          speeds[s + 2] as number,
        ];
        const fast = Math.hypot(vx, vy, vz);
        const go = fast * left;
        if (go < 1e-7) break;
        const [x, y, z] = [
          data.models[m] as number,
          data.models[m + 1] as number,
          data.models[m + 2] as number,
        ];
        const isMet = asks(x, y, z, vx / fast, vy / fast, vz / fast, go + half * 0.5, met);
        const far = isMet ? Math.max(0, met.far - half * 0.5) : go;
        data.models[m] = x + (vx / fast) * far;
        data.models[m + 1] = y + (vy / fast) * far;
        data.models[m + 2] = z + (vz / fast) * far;
        left -= far / fast;
        if (!isMet) break;
        const { nx, ny, nz } = met;
        const into = vx * nx + vy * ny + vz * nz;
        if (into >= 0) break;
        speeds[s] = (vx - into * nx) * slides - into * nx * bounces;
        speeds[s + 1] = (vy - into * ny) * slides - into * ny * bounces;
        speeds[s + 2] = (vz - into * nz) * slides - into * nz * bounces;
        for (let n = 0; n < 3; n += 1) spins[s + n] = (spins[s + n] as number) * 0.6;
        if (
          ny > FLAT &&
          Math.hypot(speeds[s] as number, speeds[s + 1] as number, speeds[s + 2] as number) <
            LIES + falls * dt
        ) {
          lain[i] = 0;
          this.lie(i, nx, ny, nz);
          break;
        }
      }
      if ((lain[i] as number) < 0)
        turned(
          turns,
          i * 4,
          (spins[s] as number) * dt,
          (spins[s + 1] as number) * dt,
          (spins[s + 2] as number) * dt,
        );
      this.place(i);
    }
    return is;
  }

  /** On its flattest: whichever way of its own was nearest to up is up. */
  private lie(i: number, nx: number, ny: number, nz: number): void {
    const { turns } = this;
    const q = i * 4;
    const [x, y, z, w] = [turns[q], turns[q + 1], turns[q + 2], turns[q + 3]] as [
      number,
      number,
      number,
      number,
    ];
    const [ux, uy, uz] = [2 * (x * y - w * z), 1 - 2 * (x * x + z * z), 2 * (y * z + w * x)];
    const sign = ux * nx + uy * ny + uz * nz < 0 ? -1 : 1;
    const [cx, cy, cz] = [
      (uy * nz - uz * ny) * sign,
      (uz * nx - ux * nz) * sign,
      (ux * ny - uy * nx) * sign,
    ];
    const c = (ux * nx + uy * ny + uz * nz) * sign;
    const long = Math.hypot(cx, cy, cz);
    if (long < 1e-6) return;
    const a = Math.atan2(long, c) / long;
    turned(turns, q, cx * a, cy * a, cz * a);
  }

  private place(i: number): void {
    const { turns, sizes } = this;
    const { models } = this.data;
    const [x, y, z, w] = [turns[i * 4], turns[i * 4 + 1], turns[i * 4 + 2], turns[i * 4 + 3]] as [
      number,
      number,
      number,
      number,
    ];
    const s = (sizes[i] as number) * 2;
    const m = i * 16;
    models[m] = (1 - 2 * (y * y + z * z)) * s;
    models[m + 1] = 2 * (x * y + w * z) * s;
    models[m + 2] = 2 * (x * z - w * y) * s;
    models[m + 4] = 2 * (x * y - w * z) * s;
    models[m + 5] = (1 - 2 * (x * x + z * z)) * s;
    models[m + 6] = 2 * (y * z + w * x) * s;
    models[m + 8] = 2 * (x * z + w * y) * s;
    models[m + 9] = 2 * (y * z - w * x) * s;
    models[m + 10] = (1 - 2 * (x * x + y * y)) * s;
    models[m + 15] = 1;
  }
}

/** A turn turned further, by so much about each way of the world. */
function turned(q: Float32Array, at: number, ax: number, ay: number, az: number): void {
  const a = Math.hypot(ax, ay, az);
  if (a < 1e-9) return;
  const [s, c] = [Math.sin(a / 2) / a, Math.cos(a / 2)];
  const [bx, by, bz] = [ax * s, ay * s, az * s];
  const [x, y, z, w] = [q[at], q[at + 1], q[at + 2], q[at + 3]] as [number, number, number, number];
  const [rx, ry, rz, rw] = [
    c * x + bx * w + by * z - bz * y,
    c * y - bx * z + by * w + bz * x,
    c * z + bx * y - by * x + bz * w,
    c * w - bx * x - by * y - bz * z,
  ];
  const l = Math.hypot(rx, ry, rz, rw) || 1;
  q[at] = rx / l;
  q[at + 1] = ry / l;
  q[at + 2] = rz / l;
  q[at + 3] = rw / l;
}
