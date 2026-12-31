/**
 * The skin of a hand against the skin of whom it is on, both as they are drawn: every corner bent by all the joints that hold it.
 *
 * A body made solid is them as they were built, a part at a time, and each part turns whole. That is right for keeping an arm out of a chest and wrong by a centimetre or two
 * where a palm lies: behind a shoulder whose arm has come down there is a bump that nobody draws, and over it a hand hovered.
 *
 * Only what is near the palm is asked, chosen once in the middle of a hold: some thousand triangles and not fifty. What would make it wrong is a hand that slides farther than `near` in one hold.
 */
import type { MeshData } from '@driftengine/drft';

import type { Skeleton } from '../skeleton.ts';
import { BentSkin } from './bentSkin.ts';

interface Bent {
  readonly skeleton: Skeleton;
  readonly at: Float32Array;
}
/** Corners of a mesh, by what bends them. */
interface Corners {
  readonly from: MeshData;
  readonly which: readonly number[];
}

/** How many places of a hand or an arm are asked, and how far from the skin it is still told how far, in metres: farther than that is that far. */
const PLACES = 120;
const REACH = 0.05;

export class DrawnSkin {
  private readonly hand: readonly Corners[];
  private near: { readonly corners: readonly Corners[]; readonly skin: BentSkin } | null = null;

  constructor(
    private readonly mine: Bent,
    mySkin: readonly MeshData[],
    private readonly other: Bent,
    private readonly theirs: readonly MeshData[],
    isHand: (joint: number) => boolean,
    /** How far round the middle of it their triangles are taken, in metres. */
    private readonly around: number,
  ) {
    const all = mySkin.map((from): Corners => {
      const { joints, weights } = from;
      const which: number[] = [];
      for (const i of new Set(from.indices)) {
        let share = 0;
        for (let q = 0; q < 4; q += 1)
          if (isHand(joints?.[i * 4 + q] ?? -1)) share += weights?.[i * 4 + q] ?? 0;
        if (share > 0.6) which.push(i);
      }
      return { from, which };
    });
    const many = all.reduce((sum, { which }) => sum + which.length, 0);
    const step = Math.max(1, Math.floor(many / PLACES));
    this.hand = all.map(({ from, which }) => ({
      from,
      which: which.filter((_, k) => k % step === 0),
    }));
  }

  /** Take what of them is near this hand, as both are posed now. */
  choose(): void {
    const places = this.hand.map((one) => bent(one, this.mine));
    const middle = [0, 0, 0];
    let many = 0;
    for (const at of places)
      for (let i = 0; i < at.length; i += 1) {
        middle[i % 3] = (middle[i % 3] as number) + (at[i] as number);
        many += 1 / 3;
      }
    if (many < 1) return;
    const corners: Corners[] = [];
    const indices: number[] = [];
    let first = 0;
    for (const from of this.theirs) {
      const count = from.positions.length / 3;
      const at = bent({ from, which: Array.from({ length: count }, (_, i) => i) }, this.other);
      const isNear = (i: number): boolean =>
        Math.hypot(
          ...[0, 1, 2].map((c) => (at[i * 3 + c] as number) - (middle[c] as number) / many),
        ) < this.around;
      const place = new Map<number, number>();
      for (let t = 0; t < from.indices.length; t += 3) {
        const three = [...from.indices.subarray(t, t + 3)];
        if (!three.some(isNear)) continue;
        for (const i of three) {
          if (!place.has(i)) place.set(i, first + place.size);
          indices.push(place.get(i) as number);
        }
      }
      corners.push({ from, which: [...place.keys()] });
      first += place.size;
    }
    this.near =
      indices.length === 0
        ? null
        : { corners, skin: new BentSkin(together(corners, this.other), indices) };
  }

  /** How deep the hand is in them now, in metres and less than nought where it hovers, or null where nothing of them is near it. */
  deep(): number | null {
    if (this.near === null) return null;
    const { corners, skin } = this.near;
    skin.bends(together(corners, this.other));
    let most = -Infinity;
    for (const one of this.hand) {
      const at = bent(one, this.mine);
      for (let i = 0; i < at.length; i += 3)
        most = Math.max(
          most,
          -skin.far(at[i] as number, at[i + 1] as number, at[i + 2] as number, REACH),
        );
    }
    return most;
  }
}

/** Where the corners of several meshes are in the world, one after another. */
function together(corners: readonly Corners[], whose: Bent): Float32Array {
  const parts = corners.map((one) => bent(one, whose));
  const all = new Float32Array(parts.reduce((sum, { length }) => sum + length, 0));
  let o = 0;
  for (const part of parts) {
    all.set(part, o);
    o += part.length;
  }
  return all;
}

/** Where some corners are in the world, bent as their skeleton is posed. */
function bent({ from, which }: Corners, { skeleton: { palette }, at }: Bent): Float32Array {
  const { positions, joints, weights } = from;
  const out = new Float32Array(which.length * 3);
  which.forEach((i, k) => {
    const v = [0, 0, 0];
    for (let q = 0; q < 4; q += 1) {
      const w = weights?.[i * 4 + q] ?? 0;
      if (w === 0) continue;
      const m = (joints?.[i * 4 + q] ?? 0) * 16;
      for (let r = 0; r < 3; r += 1)
        v[r] =
          (v[r] as number) +
          w *
            ((palette[m + r] as number) * (positions[i * 3] as number) +
              (palette[m + 4 + r] as number) * (positions[i * 3 + 1] as number) +
              (palette[m + 8 + r] as number) * (positions[i * 3 + 2] as number) +
              (palette[m + 12 + r] as number));
    }
    for (let r = 0; r < 3; r += 1)
      out[k * 3 + r] =
        (at[r] as number) * (v[0] as number) +
        (at[4 + r] as number) * (v[1] as number) +
        (at[8 + r] as number) * (v[2] as number) +
        (at[12 + r] as number);
  });
  return out;
}
