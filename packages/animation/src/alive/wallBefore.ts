/**
 * What a foot may not go through: a wall, the leg of a table, the side of a car.
 *
 * A stride knows nothing of what is before it. Whoever stops at a wall has the foot that was ahead in it to the instep, and one who goes on walking against it has each foot in it by turns. So a wall is looked for from under the hip to the end of the toes, and a foot that would come nearer than a shoe's breadth comes no nearer, softly from a hand's breadth off, since one that stops in one picture is a kick.
 *
 * What it gives up is a knee: a leg that is folded because its foot has no room may have that in the wall. It looks at one height, a hand over the shin, because what is lower is ground, which `UnevenGround` puts a foot on. **What would make it wrong** is a wall told of at every step of a stair: whoever answers says what is in their world at the height they are asked at and nothing else.
 */
import { sizeOf } from '../ikMath.ts';
import { overBy } from '../settling.ts';

/**
 * What stands in the way over the ground: from `x, y, z` along `dx, dz`, which is of length one, and no farther than `far`, all in the world. Answers how far off that is, `Infinity` where nothing is, and writes which way it looks into `looks`, an x and a z. A ray that a game casts into its world is all of it.
 */
export type WallAt = (
  x: number,
  y: number,
  z: number,
  dx: number,
  dz: number,
  far: number,
  looks: Float64Array,
) => number;

/** How high over the sole it looks, how near the line through the middle of a shoe comes, from how much farther off it is slowed, and how far that line goes ahead of the ball and behind it. All in metres for legs of 0.8. */
const HIGH = 0.45;
const CLEAR = 0.06;
const SOFTLY = 0.12;
const TOE = 0.045;
const HEEL = 0.15;
/** How fast a foot is taken aside for one that is there all at once, and let go of again, in metres a second. */
const AWAY = 7;
const BACK = 1.5;

const looks = new Float64Array(2);

/** What keeps one foot out of walls, from picture to picture. */
export class WallBefore {
  /** How far over the ground the foot is off where it would be, in the world. */
  x = 0;
  z = 0;

  /** Nothing is remembered: it stands where it was put, or is somewhere else. */
  forget(): void {
    this.x = this.z = 0;
  }

  /**
   * How far a foot that would have its ball at `toX, toZ`, pointing along `alongX, alongZ`, is to be from there, into `x` and `z`. `fromX, y, fromZ` is under its hip at the height of the ground, `k` how large they are, and `stands` whether it stands there by now.
   */
  keeps(
    wall: WallAt,
    fromX: number,
    y: number,
    fromZ: number,
    toX: number,
    toZ: number,
    alongX: number,
    alongZ: number,
    k: number,
    dtSec: number,
    stands: boolean,
  ): void {
    /* One that stands is not slowed: it goes only for a wall that comes to it. */
    const isOnWay = !stands || this.x !== 0 || this.z !== 0;
    const soon = isOnWay ? SOFTLY : 0;
    let off = deepIn(
      wall,
      fromX,
      y,
      fromZ,
      toX + alongX * TOE * k,
      toZ + alongZ * TOE * k,
      k,
      soon,
    );
    const [byX, byZ] = [looks[0] as number, looks[1] as number];
    const heel = deepIn(
      wall,
      fromX,
      y,
      fromZ,
      toX - alongX * HEEL * k,
      toZ - alongZ * HEEL * k,
      k,
      soon,
    );
    if (heel < off) {
      looks[0] = byX;
      looks[1] = byZ;
    } else off = heel;
    const x = off * (looks[0] as number) - this.x;
    const z = off * (looks[1] as number) - this.z;
    const far = sizeOf(x, 0, z);
    const isAway = off > sizeOf(this.x, 0, this.z);
    const share = Math.min(1, ((isAway ? AWAY : BACK) * k * dtSec) / Math.max(far, 1e-9));
    this.x += x * share;
    this.z += z * share;
  }
}

/** How far a toe that is there has to go along what the wall looks along, with `softly` of room before it, and which way that is into `looks`. */
function deepIn(
  wall: WallAt,
  fromX: number,
  y: number,
  fromZ: number,
  toeX: number,
  toeZ: number,
  k: number,
  softly: number,
): number {
  const dx = toeX - fromX;
  const dz = toeZ - fromZ;
  const far = sizeOf(dx, 0, dz);
  looks.fill(0);
  if (far < 1e-4) return 0;
  const wide = softly * k;
  /* Past the toes as well, by what a wall that is met aslant is nearer than along the way. */
  const at = wall(
    fromX,
    y + HIGH * k,
    fromZ,
    dx / far,
    dz / far,
    far + 3 * (CLEAR * k + wide),
    looks,
  );
  if (!(at < Infinity)) return 0;
  const long = sizeOf(looks[0] as number, 0, looks[1] as number);
  if (long < 1e-6) return 0;
  looks[0] = (looks[0] as number) / long;
  looks[1] = (looks[1] as number) / long;
  const past = -(
    (at - far) *
    ((dx / far) * (looks[0] as number) + (dz / far) * (looks[1] as number))
  );
  /* `past` is how far before it the toe is, less than nought within. */
  return overBy(CLEAR * k - past, Math.max(wide, 1e-9));
}
