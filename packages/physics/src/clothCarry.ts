/**
 * What of a character's motion its cloth is moved by as if it were part of them, and not left to follow.
 *
 * The character moved by `next × previous⁻¹`: a rotation about its old origin and a move of that
 * origin. Cloth is moved by `1 − angularInertia` of the first and `1 − linearInertia` of the
 * second, its velocity turned by the same share — so inertia 1 leaves the cloth in the world and 0
 * moves it as if it were simulated in the character's space. **A blend of the rotated point, not a
 * fraction of the angle**, which is exact at the two ends and, for the few degrees a character turns
 * in a step, indistinguishable between them; it needs no trigonometry, so it is the same bits on
 * every engine. Both matrices rigid.
 *
 * **Carried with the cloth is where its body was**, limbs, skin and all: what is between the two at the start of a step is what was between them at the end of
 * the last, and what the body does from there on is what the cloth has to follow. See `clothMotion.ts`.
 */
import { turnOf } from './clothPose.ts';

/** A step's carry, filled by `readCarry` and read by everything that is carried. */
export interface ClothCarry {
  /** Whether anything is carried at all. */
  isCarried: boolean;
  /** The character's turn in the step, row r column c at r + c·3, and how much of it is carried. */
  readonly turn: Float64Array;
  share: number;
  /** What it is about, and the share of the move. */
  readonly origin: Float64Array;
  readonly shift: Float64Array;
  /** The carried share of the turn as a quaternion, for what is turned and not only moved. */
  readonly quaternion: Float64Array;
}

/** One that carries nothing yet, for `readCarry` to fill in every step. */
export const clothCarry = (): ClothCarry => ({
  isCarried: false,
  turn: Float64Array.from([1, 0, 0, 0, 1, 0, 0, 0, 1]),
  share: 0,
  origin: new Float64Array(3),
  shift: new Float64Array(3),
  quaternion: Float64Array.from([0, 0, 0, 1]),
});

const FRAME = new Float32Array(16);
const TURN = new Float32Array(4);

/** What is carried of a character that went from `previous` to `next`, two model matrices. */
export function readCarry(
  out: ClothCarry,
  previous: Float32Array,
  next: Float32Array,
  linearInertia: number,
  angularInertia: number,
): void {
  const share = 1 - angularInertia;
  const move = 1 - linearInertia;
  out.isCarried = share !== 0 || move !== 0;
  out.share = share;
  if (!out.isCarried) return;
  const { turn, origin, shift, quaternion } = out;
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      let sum = 0;
      for (let k = 0; k < 3; k++)
        sum += (next[k * 4 + row] as number) * (previous[k * 4 + col] as number);
      turn[row + col * 3] = sum;
      FRAME[row + col * 4] = sum;
    }
    origin[row] = previous[12 + row] as number;
    shift[row] = ((next[12 + row] as number) - (previous[12 + row] as number)) * move;
  }
  turnOf(FRAME, TURN, 0);
  /* From no turn at all to the whole of it, the short way. */
  const way = (TURN[3] as number) < 0 ? -share : share;
  const x = (TURN[0] as number) * way;
  const y = (TURN[1] as number) * way;
  const z = (TURN[2] as number) * way;
  const w = 1 - share + (TURN[3] as number) * way;
  const long = Math.sqrt(x * x + y * y + z * z + w * w);
  quaternion[0] = x / long;
  quaternion[1] = y / long;
  quaternion[2] = z / long;
  quaternion[3] = w / long;
}

/** Three floats at `at` as a place that is carried. */
export function carryPlace(points: Float32Array, at: number, carry: ClothCarry): void {
  const { turn: r, origin, shift, share } = carry;
  const x = (points[at] as number) - (origin[0] as number);
  const y = (points[at + 1] as number) - (origin[1] as number);
  const z = (points[at + 2] as number) - (origin[2] as number);
  points[at] =
    (points[at] as number) +
    ((r[0] as number) * x + (r[3] as number) * y + (r[6] as number) * z - x) * share +
    (shift[0] as number);
  points[at + 1] =
    (points[at + 1] as number) +
    ((r[1] as number) * x + (r[4] as number) * y + (r[7] as number) * z - y) * share +
    (shift[1] as number);
  points[at + 2] =
    (points[at + 2] as number) +
    ((r[2] as number) * x + (r[5] as number) * y + (r[8] as number) * z - z) * share +
    (shift[2] as number);
}

/** And as a direction, which is turned alone. */
export function carryWay(ways: Float32Array, at: number, { turn: r, share }: ClothCarry): void {
  const x = ways[at] as number;
  const y = ways[at + 1] as number;
  const z = ways[at + 2] as number;
  ways[at] = x + ((r[0] as number) * x + (r[3] as number) * y + (r[6] as number) * z - x) * share;
  ways[at + 1] =
    y + ((r[1] as number) * x + (r[4] as number) * y + (r[7] as number) * z - y) * share;
  ways[at + 2] =
    z + ((r[2] as number) * x + (r[5] as number) * y + (r[8] as number) * z - z) * share;
}

/** And four floats as how something is turned. */
export function carryTurn(turns: Float32Array, at: number, { quaternion: q }: ClothCarry): void {
  const [ax, ay, az, aw] = [q[0] as number, q[1] as number, q[2] as number, q[3] as number];
  const x = turns[at] as number;
  const y = turns[at + 1] as number;
  const z = turns[at + 2] as number;
  const w = turns[at + 3] as number;
  turns[at] = aw * x + ax * w + ay * z - az * y;
  turns[at + 1] = aw * y - ax * z + ay * w + az * x;
  turns[at + 2] = aw * z + ax * y - ay * x + az * w;
  turns[at + 3] = aw * w - ax * x - ay * y - az * z;
}

/** Every free particle, and what it was doing. */
export function carryParticles(
  position: Float32Array,
  velocity: Float32Array,
  inverseMass: Float32Array,
  carry: ClothCarry,
): void {
  if (!carry.isCarried) return;
  for (let i = 0; i < inverseMass.length; i++) {
    if ((inverseMass[i] as number) === 0) continue;
    carryPlace(position, i * 3, carry);
    carryWay(velocity, i * 3, carry);
  }
}
