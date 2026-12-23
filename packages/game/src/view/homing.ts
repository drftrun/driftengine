/**
 * Clothes that come home. Whoever was thrown on their back, or had a leg over their head, may stand up with a skirt caught over a hip, and there it
 * stayed. So once they stand again what they wear is drawn to where it belongs and let go, within half a second: a shake of the coat.
 *
 * Told from how they stand and not from where the cloth is, which is on the device and is not read back. What that gives up is a shake for whoever
 * needed none, which moves nothing that hangs where it should.
 */
import { indexOf } from '../people/rig.ts';

/** Below so much of standing they are down, or a knee is as high as a hip, and above so much they stand. */
const DOWN = 0.2;
const STANDS = 0.6;
/** So long they stand first, and so long it takes, in seconds. */
const FIRST = 0.15;
const TAKES = 0.6;
/** So near home everything is drawn, as a share of how far it may stray. */
const NEAREST = 0.04;

const HIPS = indexOf('hips') * 16;
const THIGHS = (['left', 'right'] as const).map((side) => [
  indexOf(`${side}UpperLeg`) * 16,
  indexOf(`${side}LowerLeg`) * 16,
]) as [number, number][];

/** How much somebody stands: 1 with their hips and their thighs upright, 0 with either level, and below that upside down. */
export function standing(joints: ArrayLike<number>, at: ArrayLike<number>): number {
  const up = (x: number, y: number, z: number): number =>
    ((at[1] as number) * x + (at[5] as number) * y + (at[9] as number) * z) /
    (Math.sqrt(x * x + y * y + z * z) || 1);
  let least = up(
    joints[HIPS + 4] as number,
    joints[HIPS + 5] as number,
    joints[HIPS + 6] as number,
  );
  for (const [hip, knee] of THIGHS)
    least = Math.min(
      least,
      up(
        (joints[hip + 12] as number) - (joints[knee + 12] as number),
        (joints[hip + 13] as number) - (joints[knee + 13] as number),
        (joints[hip + 14] as number) - (joints[knee + 14] as number),
      ),
    );
  return least;
}

export class Homing {
  private wasDown = false;
  private stood = 0;

  /** How far from home their clothes may be in this frame, of all they may. */
  update(stands: number, dt: number): number {
    if (stands < DOWN) this.wasDown = true;
    if (!this.wasDown) return 1;
    this.stood = stands > STANDS ? this.stood + dt : 0;
    const done = (this.stood - FIRST) / TAKES;
    if (done >= 1) {
      this.wasDown = false;
      this.stood = 0;
      return 1;
    }
    /* Drawn in by two thirds of it and let go in the rest. */
    const share = done <= 0 ? 0 : done < 2 / 3 ? done * 1.5 : 3 - done * 3;
    return 1 - (1 - NEAREST) * share * share * (3 - 2 * share);
  }
}
