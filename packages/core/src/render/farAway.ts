/**
 * Things that are far away, each a card with the picture of the side of it that is looked at: a wood on a hill, a town across a bay, a crowd in a stand. `driftengine far` takes the pictures, and their relief is a map, so the sun goes
 * round a card's tree as it does round the tree.
 *
 * ```ts
 * const wood = new FarAway({ most: 4000, sheet });
 * for (const tree of trees) wood.put(tree.x, tree.y, tree.z, tree.turn, tree.size);
 * // whenever the eye has moved, or a part of them each frame
 * wood.look(camera.position);
 * renderer.uploadInstanced(batch, wood.data);
 * renderer.setMaterial({ albedo, normal, cutout: 0.5 });
 * renderer.drawInstanced(batch, wood.data);
 * ```
 *
 * What it gives up is the moment one picture gives way to the next: with eight round it that is every forty-five degrees, seen from near and not from where a tree is forty texels high. What would make it wrong is one somebody walks up
 * to: its mesh takes over well before a card is as large as its picture.
 */
import type { MeshInstances } from './instances.ts';

/** What a sheet of pictures says of itself: `driftengine far` writes it beside them. */
export interface FarSheet {
  /** How many round it, and from which heights in degrees, a row for each. */
  readonly round: number;
  readonly heights: readonly number[];
  /** The middle of the thing in its own space, and how far it reaches from there. */
  readonly middle: readonly [number, number, number];
  readonly reach: number;
}

/** Cards for things that are far away, each with the picture of the side that is looked at. */
export class FarAway {
  /** For `uploadInstanced` and `drawInstanced`, of `markMesh`: a card a metre square. */
  readonly data: MeshInstances & { readonly uvRegions: Float32Array };
  private readonly sheet: FarSheet;
  /** Five numbers each: where its middle is, how it is turned and how large it is. */
  private readonly stand: Float32Array;

  constructor({ most, sheet }: { readonly most: number; readonly sheet: FarSheet }) {
    this.sheet = sheet;
    this.data = {
      models: new Float32Array(most * 16),
      tints: new Float32Array(most * 3).fill(1),
      uvRegions: new Float32Array(most * 4),
      capacity: most,
      count: 0,
    };
    this.stand = new Float32Array(most * 5);
  }

  /** One stands here, turned so many radians about the upright. Answers its number. */
  put(x: number, y: number, z: number, turn = 0, size = 1): number {
    const { data, stand, sheet } = this;
    if (data.count === data.capacity)
      throw new Error(`FarAway: there is room for ${data.capacity}, and this is one more`);
    const i = data.count++;
    const [mx, my, mz] = sheet.middle;
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    stand.set(
      [x + (mx * c + mz * s) * size, y + my * size, z + (mz * c - mx * s) * size, turn, size],
      i * 5,
    );
    return i;
  }

  /** Turn them to the eye, each with the picture of the side it sees. `every` and `which` for a part of them at a time: every fourth, and which of the four. */
  look(eye: ArrayLike<number>, every = 1, which = 0): void {
    const { data, stand, sheet } = this;
    const { round, heights, reach } = sheet;
    const { models, uvRegions } = data;
    for (let i = which % every; i < data.count; i += every) {
      const o = i * 5;
      const [x, y, z, turn, size] = [
        stand[o],
        stand[o + 1],
        stand[o + 2],
        stand[o + 3],
        stand[o + 4],
      ] as [number, number, number, number, number];
      const [dx, dy, dz] = [(eye[0] as number) - x, (eye[1] as number) - y, (eye[2] as number) - z];
      const flat = Math.hypot(dx, dz);
      const long = Math.hypot(flat, dy) || 1;
      const around = Math.atan2(dx, dz);
      const column =
        (((Math.round(((around - turn) / (Math.PI * 2)) * round) % round) + round) % round) / round;
      const up = (Math.atan2(dy, flat) * 180) / Math.PI;
      let row = 0;
      for (let k = 1; k < heights.length; k += 1)
        if (Math.abs((heights[k] as number) - up) < Math.abs((heights[row] as number) - up))
          row = k;
      uvRegions[i * 4] = 1 / round;
      uvRegions[i * 4 + 1] = 1 / heights.length;
      uvRegions[i * 4 + 2] = column;
      uvRegions[i * 4 + 3] = row / heights.length;
      const wide = reach * 2 * size;
      const [fx, fy, fz] = [dx / long, dy / long, dz / long];
      const [rx, rz] = flat > 1e-6 ? [dz / flat, -dx / flat] : [1, 0];
      const m = i * 16;
      models[m] = rx * wide;
      models[m + 1] = 0;
      models[m + 2] = rz * wide;
      models[m + 4] = fy * rz * wide;
      models[m + 5] = (fz * rx - fx * rz) * wide;
      models[m + 6] = -fy * rx * wide;
      models[m + 8] = fx * wide;
      models[m + 9] = fy * wide;
      models[m + 10] = fz * wide;
      models[m + 12] = x;
      models[m + 13] = y;
      models[m + 14] = z;
      models[m + 15] = 1;
    }
  }
}
