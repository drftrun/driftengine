/**
 * What a thread does with a stretch of texels: gather at each of a texel's places, put them together as the texel, and look whether
 * something stands between it and the next one.
 *
 * Imports nothing but the tracer, since every thread loads it.
 */
import { betweenOf } from './between.ts';
import { LOOKS, PATCHES } from './guide.ts';
import { createTracer } from './trace.ts';
import {
  BURIED,
  GATHERED,
  SLOPE,
  TILT,
  TURNED,
  type TraceScene,
  WALL_DOWN,
  WALL_RIGHT,
} from './traceData.ts';
import { createRays } from './wide.ts';

export interface TexelWork {
  readonly scene: TraceScene;
  readonly first: Uint32Array;
  readonly places: Float32Array;
  readonly isBack: Uint8Array;
  readonly right: Int32Array;
  readonly down: Int32Array;
  /** Three numbers a place in the air. */
  readonly air: Float32Array;
  /** `LOOKS` places for each part of space that learns where its light comes from. */
  readonly looks: Uint32Array;
}

export interface Asked {
  readonly kind: 'texels' | 'air' | 'learn';
  readonly from: number;
  readonly count: number;
  /** Rays a texel, or a place in the air. */
  readonly rays: number;
}

export interface Answered {
  /** `GATHERED` numbers a part of a texel, or 27 a part of a place in the air. */
  readonly light: Float32Array;
  /** By texel: 1 where it lies inside of something, 2 and 4 where something stands between it and its right or its lower neighbour. */
  readonly marks: Uint8Array;
}

/** More of what it looks at than this is the back of something: it is in the wall. */
const INSIDE = 0.25;
/** The most places a tracer is asked for in one go. */
const BATCH = 256;

export function createWork(
  { scene, first, places, isBack, right, down, air, looks }: TexelWork,
  thread = 0,
): (asked: Asked) => Answered {
  const tracer = createTracer(scene, thread);
  const rays = createRays(scene.bvh, thread);
  const { parts } = scene;
  const each = parts * GATHERED;
  const got = new Float32Array(BATCH * each);
  const buried = new Float32Array(BATCH);
  const front = new Float64Array(each);
  const back = new Float64Array(each);
  const cosTilt = Math.cos(TILT);
  const bright = (list: Float64Array, at: number): number =>
    0.2126 * list[at]! + 0.7152 * list[at + 1]! + 0.0722 * list[at + 2]!;

  const isBetween = betweenOf(rays, { first, places }, scene.skin);
  const walled = (i: number, j: number): boolean => j >= 0 && isBetween(i, j);

  return ({ kind, from, count, rays: wanted }) => {
    const marks = new Uint8Array(count);
    if (kind === 'learn') {
      const light = new Float32Array(count * PATCHES);
      for (let k = 0; k < count; k++)
        tracer.learn(
          places,
          looks,
          (from + k) * LOOKS,
          LOOKS,
          Math.ceil(wanted / LOOKS),
          light,
          k * PATCHES,
        );
      return { light, marks };
    }
    if (kind === 'air') {
      const light = new Float32Array(count * parts * 27);
      const inside = new Float32Array(count);
      tracer.air(air, from, count, wanted, light, inside, 0);
      for (let i = 0; i < count; i++) marks[i] = inside[i]! > INSIDE ? BURIED : 0;
      return { light, marks };
    }
    const light = new Float32Array(count * each);
    for (let i = 0; i < count; i++) {
      const texel = from + i;
      const start = first[texel]!;
      const many = first[texel + 1]! - start;
      const share = Math.max(1, Math.round(wanted / many));
      front.fill(0);
      back.fill(0);
      let seen = 0;
      let seenBack = 0;
      let fronts = 0;
      for (let done = 0; done < many; done += BATCH) {
        const now = Math.min(BATCH, many - done);
        tracer.gather(places, start + done, now, share, got, buried, 0);
        for (let p = 0; p < now; p++) {
          const isBehind = isBack[start + done + p] === 1;
          if (!isBehind) fronts += 1;
          if (buried[p]! > INSIDE) continue;
          const into = isBehind ? back : front;
          if (isBehind) seenBack += 1;
          else seen += 1;
          for (let k = 0; k < each; k++) into[k] = into[k]! + got[p * each + k]!;
        }
      }
      const at = i * each;
      if (seen === 0 && seenBack === 0) {
        marks[i] = BURIED;
        continue;
      }
      if (seen > 0) for (let k = 0; k < each; k++) light[at + k] = front[k]! / seen;
      /* As unsure as one place is, over how many there were. */
      for (let part = 0; part < parts; part++)
        light[at + part * GATHERED + GATHERED - 1] =
          light[at + part * GATHERED + GATHERED - 1]! / Math.max(1, seen);
      if (fronts < many) {
        /*
         * A sheet that is seen from both sides has one texel for them. The page's formula is a line from what faces one way to what faces
         * the other, so it can hold both as they are, and what it then cannot hold is how the light changes for a small turn.
         */
        for (let part = 0; part < parts; part++) {
          const k = part * GATHERED;
          const ahead = seen > 0 ? bright(front, k) / seen : 0;
          const behind = seenBack > 0 ? bright(back, k) / seenBack : 0;
          if (behind > ahead) {
            /* The front in the back's colour and as dark as it is: what the frame multiplies is never less than nothing. */
            for (let c = 0; c < 3; c++)
              light[at + k + c] = ahead > 0 ? light[at + k + c]! : (back[k + c]! / seenBack) * 0.02;
          }
          const now =
            0.2126 * light[at + k]! + 0.7152 * light[at + k + 1]! + 0.0722 * light[at + k + 2]!;
          light[at + k + TURNED] =
            now * (1 - ((1 - (now > 0 ? behind / now : 0)) / 2) * (1 - cosTilt));
          for (let c = 0; c < 3; c++) light[at + k + SLOPE + c] = 0;
        }
      }
      marks[i] =
        (walled(texel, right[texel]!) ? WALL_RIGHT : 0) |
        (walled(texel, down[texel]!) ? WALL_DOWN : 0);
    }
    return { light, marks };
  };
}
