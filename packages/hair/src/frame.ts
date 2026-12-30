/** One frame of hair told to the device: the eye, the light, and how the hair looks, in the numbers `shaders/shared.ts` lays out. */
import { jitterClip, writeHaze } from '@driftengine/core';
import type { Environment, PassSunShadow } from '@driftengine/core';
import { mat4 } from 'gl-matrix';
import {
  FRAME,
  FRAME_FLOATS,
  LAMP_FLOATS,
  MOST_LAMPS,
  MOST_SOLIDS,
  CELLS,
} from './shaders/shared.ts';
import { SOLID_FLOATS } from './motion.ts';
import { VEIL_SIDE } from './shaders/veil.ts';

/** How hair takes light and how thick each one is. Any of it can be written to between two frames. */
export interface HairLook {
  /** What a hair is coloured by itself, in light: linear, and lighter than the head of hair it makes. */
  color: readonly [number, number, number];
  /** How thick a hair is, in metres. A real one is seven hundredths of a millimetre, and there are twice as many of them. */
  thick: number;
  roughness: number;
  /** How far the scales of a hair tilt its highlights toward its root, in radians. */
  shift: number;
  /** How much light goes round from hair to hair: more in light hair. */
  scatter: number;
  /** How much of a light behind it comes through. */
  backlit: number;
  /** How much of what meets a hair is taken from what is behind it: 1 is all of it, and hair lets a good part through. */
  dims: number;
  /** How much lighter the ends are, from 0 to 1. */
  tips: number;
}

/** Brown hair of an ordinary thickness: what is not said of a head's look is this. */
export const ORDINARY_HAIR: HairLook = {
  color: [0.075, 0.04, 0.022],
  thick: 0.00011,
  roughness: 0.36,
  shift: 0.07,
  scatter: 0.13,
  backlit: 0.4,
  dims: 0.5,
  tips: 0,
};

/** The eye, as `Camera` has it. */
export interface HairEye {
  readonly view: ArrayLike<number>;
  readonly projection: ArrayLike<number>;
  readonly position: ArrayLike<number>;
}

/** What of the light has to be the same for what is known of how it comes through the hair to hold: the sun and three lamps, told on the head. */
const HELD = 12;

export class HairFrame {
  readonly floats = new Float32Array(FRAME_FLOATS);
  readonly lampFloats = new Float32Array(MOST_LAMPS * LAMP_FLOATS);
  /** How large a pixel is at the head, in metres. */
  pixel = 0;
  private readonly viewClip = mat4.create();
  private readonly jittered = new Float32Array(16);
  private readonly order: number[] = [];
  private readonly held = new Float32Array(HELD);
  private readonly holds = new Float32Array(HELD).fill(NaN);

  /** The eye and the head. `height` is the picture's, in pixels. */
  see(eye: HairEye, head: ArrayLike<number>, height: number): void {
    const f = this.floats;
    mat4.multiply(this.viewClip, eye.projection as mat4, eye.view as mat4);
    for (let i = 0; i < 16; i += 1) f[FRAME.model + i] = head[i] as number;
    for (let c = 0; c < 3; c += 1) f[FRAME.eye + c] = eye.position[c] as number;
    /* How much of the picture's height a metre is, a metre away: one over the tangent of half the angle, over two. */
    const angle = 2 / ((eye.projection[5] as number) * height);
    f[FRAME.eye + 3] = Math.abs(angle);
    const far = Math.sqrt(
      ((head[12] as number) - (eye.position[0] as number)) ** 2 +
        ((head[13] as number) - (eye.position[1] as number)) ** 2 +
        ((head[14] as number) - (eye.position[2] as number)) ** 2,
    );
    this.pixel = Math.abs(angle) * Math.max(0.05, far);
  }

  /** Where all of it goes in the picture, with the frame's own offset and what the device wants of a projection. */
  clip(correction: ArrayLike<number>, jitter: ArrayLike<number>): void {
    jitterClip(this.jittered, this.viewClip, jitter);
    mat4.multiply(
      this.floats.subarray(FRAME.clip, FRAME.clip + 16) as unknown as mat4,
      correction as mat4,
      this.jittered as unknown as mat4,
    );
    this.picture();
  }

  /** Where in the frame's picture the hair is, all of it, for `shaders/veil.ts`: the box it is in, as a ball about its middle. */
  private picture(): void {
    const f = this.floats;
    const cells = (f[FRAME.low + 3] as number) * CELLS;
    const [x, y, z] = [0, 1, 2].map((c) => (f[FRAME.low + c] as number) + cells / 2) as [
      number,
      number,
      number,
    ];
    const m = FRAME.model;
    const at = [0, 1, 2].map(
      (c) =>
        (f[m + c] as number) * x +
        (f[m + 4 + c] as number) * y +
        (f[m + 8 + c] as number) * z +
        (f[m + 12 + c] as number),
    ) as [number, number, number];
    const p = FRAME.clip;
    const clip = [0, 1, 3].map(
      (c) =>
        (f[p + c] as number) * at[0] +
        (f[p + 4 + c] as number) * at[1] +
        (f[p + 8 + c] as number) * at[2] +
        (f[p + 12 + c] as number),
    ) as [number, number, number];
    const far = Math.max(clip[2], 0.05);
    /* Half the longest side of the box and a little: what sticks out at its corners is counted by nobody and hidden by nobody. */
    const reach = (cells / 2) * 0.95 * this.scale();
    const wide = this.wideOf(0);
    const high = this.wideOf(1);
    f[FRAME.veil] = clip[0] / far;
    f[FRAME.veil + 1] = clip[1] / far;
    f[FRAME.veil + 2] = (reach * wide) / far;
    f[FRAME.veil + 3] = (reach * high) / far;
    f[FRAME.more] = (reach * 2) / VEIL_SIDE;
    f[FRAME.more + 1] = far;
  }

  /** How much of the picture's half a metre is a metre away, across or up. */
  private wideOf(row: number): number {
    const f = this.floats;
    const p = FRAME.clip + row;
    return Math.sqrt((f[p] as number) ** 2 + (f[p + 4] as number) ** 2 + (f[p + 8] as number) ** 2);
  }

  look(look: HairLook, wide: number): void {
    const f = this.floats;
    f.set(look.color, FRAME.color);
    f[FRAME.color + 3] = wide;
    f[FRAME.lobes] = look.roughness;
    f[FRAME.lobes + 1] = look.shift;
    f[FRAME.lobes + 2] = look.scatter;
    f[FRAME.lobes + 3] = look.backlit;
    f[FRAME.dims] = look.dims;
    f[FRAME.dims + 1] = look.tips;
    f[FRAME.dims + 3] = look.thick;
  }

  /** The light of the frame, the strongest lamps first. */
  light(env: Environment, falloff: 'shaped' | 'inverse-square'): void {
    writeHaze(env, this.floats[FRAME.eye + 1] as number, this.floats, FRAME.haze);
    const f = this.floats;
    const [x, y, z] = env.directionalDir;
    const long = Math.sqrt(x * x + y * y + z * z) || 1;
    f[FRAME.sun] = x / long;
    f[FRAME.sun + 1] = y / long;
    f[FRAME.sun + 2] = z / long;
    f.set(env.directionalColor, FRAME.sunColor);
    f.set(env.ambient, FRAME.ambient);
    f.set(env.ambientGround ?? env.ambient, FRAME.ground);
    f[FRAME.lamps] = falloff === 'inverse-square' ? 1 : 0;
    const count = Math.min(env.lightCount, env.lightRadii.length);
    this.order.length = 0;
    for (let i = 0; i < count; i += 1) {
      const strength = this.strengthOf(env, i);
      if (strength <= 0) continue;
      let at = this.order.length;
      while (at > 0 && this.strengthOf(env, this.order[at - 1] as number) < strength) at -= 1;
      this.order.splice(at, 0, i);
    }
    const lamps = Math.min(MOST_LAMPS, this.order.length);
    f[FRAME.sun + 3] = lamps;
    const to = this.lampFloats;
    for (let k = 0; k < lamps; k += 1) {
      const i = this.order[k] as number;
      const o = k * LAMP_FLOATS;
      const weight = env.lightWeights[i] ?? 1;
      for (let c = 0; c < 3; c += 1) {
        to[o + c] = env.lightPositions[i * 3 + c] as number;
        to[o + 4 + c] = (env.lightColors[i * 3 + c] as number) * weight;
        to[o + 8 + c] = env.lightDirections[i * 3 + c] ?? 0;
      }
      to[o + 3] = env.lightRadii[i] as number;
      to[o + 7] = env.lightSourceRadii[i] ?? 0;
      /* No cone said is one that lets everything by: it ends at two behind it and is whole from one before that. */
      to[o + 11] = env.lightConeCos[i * 2 + 1] ?? -2;
      to[o + 12] = env.lightConeCos[i * 2] ?? -1;
      to[o + 13] = env.lightFalloffExponents?.[i] ?? 0;
    }
  }

  /** How strong a lamp is at the head, near enough to say which three matter most. */
  private strengthOf(env: Environment, i: number): number {
    const f = this.floats;
    const far = Math.sqrt(
      ((env.lightPositions[i * 3] as number) - (f[FRAME.model + 12] as number)) ** 2 +
        ((env.lightPositions[i * 3 + 1] as number) - (f[FRAME.model + 13] as number)) ** 2 +
        ((env.lightPositions[i * 3 + 2] as number) - (f[FRAME.model + 14] as number)) ** 2,
    );
    const falls = Math.max(0, 1 - far / Math.max(env.lightRadii[i] as number, 1e-4)) ** 2;
    const [r, g, b] = [0, 1, 2].map((c) => env.lightColors[i * 3 + c] as number) as [
      number,
      number,
      number,
    ];
    return Math.max(r, g, b) * falls * (env.lightWeights[i] ?? 1);
  }

  sunMap(sun: PassSunShadow | null | undefined): void {
    const f = this.floats;
    f[FRAME.sunColor + 3] = sun?.strength ?? 0;
    if (sun === null || sun === undefined) return;
    f.set(sun.matrix, FRAME.sunMap);
    f.set(sun.moving, FRAME.sunMoving);
    f[FRAME.lamps + 1] = sun.side;
    f[FRAME.lamps + 2] = sun.layers;
    f[FRAME.lamps + 3] = 1 / Math.max(sun.depthSpan, 1e-3);
  }

  /** What stops light on its way, told on the head: the first four of what the hair is kept out of. */
  solids(solids: ArrayLike<number> | undefined): number {
    const many = Math.min(MOST_SOLIDS, Math.floor((solids?.length ?? 0) / SOLID_FLOATS));
    const f = this.floats;
    for (let k = 0; k < many; k += 1) {
      const from = k * SOLID_FLOATS;
      const to = FRAME.solids + k * 8;
      this.onHead(solids as ArrayLike<number>, from, f, to);
      this.onHead(solids as ArrayLike<number>, from + 3, f, to + 4);
      f[to + 3] = ((solids as ArrayLike<number>)[from + 6] as number) / this.scale();
    }
    return many;
  }

  private scale(): number {
    const f = this.floats;
    const [a, b, c] = [f[FRAME.model], f[FRAME.model + 1], f[FRAME.model + 2]] as [
      number,
      number,
      number,
    ];
    return Math.sqrt(a * a + b * b + c * c) || 1;
  }

  private onHead(from: ArrayLike<number>, i: number, to: Float32Array, o: number): void {
    const m = this.floats;
    const size = this.scale() ** 2;
    const at = FRAME.model;
    const x = (from[i] as number) - (m[at + 12] as number);
    const y = (from[i + 1] as number) - (m[at + 13] as number);
    const z = (from[i + 2] as number) - (m[at + 14] as number);
    for (let c = 0; c < 3; c += 1)
      to[o + c] =
        (x * (m[at + c * 4] as number) +
          y * (m[at + c * 4 + 1] as number) +
          z * (m[at + c * 4 + 2] as number)) /
        size;
  }

  /** The box the hair is in, for the volume. `line` is where its locks are and `reach` how far a hair is from its lock. */
  bound(line: Float32Array, reach: number): void {
    let [ax, ay, az] = [Infinity, Infinity, Infinity];
    let [bx, by, bz] = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < line.length; i += 3) {
      const [x, y, z] = [line[i] as number, line[i + 1] as number, line[i + 2] as number];
      ax = Math.min(ax, x);
      ay = Math.min(ay, y);
      az = Math.min(az, z);
      bx = Math.max(bx, x);
      by = Math.max(by, y);
      bz = Math.max(bz, z);
    }
    const span = Math.max(bx - ax, by - ay, bz - az) + reach * 2;
    /* Two cells of air on each side, where a way out of it ends. */
    const cell = span / (CELLS - 4);
    const f = this.floats;
    f[FRAME.low] = (ax + bx) / 2 - (cell * CELLS) / 2;
    f[FRAME.low + 1] = (ay + by) / 2 - (cell * CELLS) / 2;
    f[FRAME.low + 2] = (az + bz) / 2 - (cell * CELLS) / 2;
    f[FRAME.low + 3] = cell;
  }

  /**
   * Whether the light comes to the head from other ways than when this last said so: by a degree or two of the sun, or of one of the three
   * lamps that are asked about by themselves. Until it does, how much of it comes through the hair is what it was.
   */
  hasTurned(): boolean {
    const f = this.floats;
    const { held, holds } = this;
    held.fill(0);
    this.onHeadWay(
      f[FRAME.sun] as number,
      f[FRAME.sun + 1] as number,
      f[FRAME.sun + 2] as number,
      0,
    );
    const size = this.scale();
    for (let k = 0; k < Math.min(3, f[FRAME.sun + 3] as number); k += 1) {
      const o = k * LAMP_FLOATS;
      const x = (this.lampFloats[o] as number) - (f[FRAME.model + 12] as number);
      const y = (this.lampFloats[o + 1] as number) - (f[FRAME.model + 13] as number);
      const z = (this.lampFloats[o + 2] as number) - (f[FRAME.model + 14] as number);
      const far = Math.sqrt(x * x + y * y + z * z) || size;
      this.onHeadWay(x / far, y / far, z / far, 3 + k * 3);
    }
    let most = 0;
    for (let i = 0; i < HELD; i += 1)
      most = Math.max(most, Math.abs((held[i] as number) - (holds[i] as number)));
    /* Not less than, so that what was never held is turned from. */
    if (most < 0.02) return false;
    holds.set(held);
    return true;
  }

  private onHeadWay(x: number, y: number, z: number, o: number): void {
    const f = this.floats;
    const size = this.scale();
    for (let c = 0; c < 3; c += 1)
      this.held[o + c] =
        (x * (f[FRAME.model + c * 4] as number) +
          y * (f[FRAME.model + c * 4 + 1] as number) +
          z * (f[FRAME.model + c * 4 + 2] as number)) /
        size;
  }
}
