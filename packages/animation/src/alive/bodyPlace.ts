/**
 * Where the body that is being worked on stands: its own turn, size and place on this frame, and places taken from it to the world and back.
 *
 * One body at a time, so one of each, as `standing.ts` has one pose: whoever asks says where it stands with `standAt` and is done with it
 * before anybody else asks. What would make it wrong is a body worked on in the middle of another.
 */
import { turnInto, turnOfMatrix } from './standing.ts';

export const body = new Float64Array(4);
export const centre = new Float64Array(3);
/** How large it is, the same every way. */
export let size = 1;
/** What `inWorld`, `inBody` and `asBody` answer into. */
export const spot = new Float64Array(3);
const back = new Float64Array(4);

/** The body stands where this matrix has it. */
export function standAt(m: ArrayLike<number>): void {
  size = turnOfMatrix(m, body);
  for (let c = 0; c < 3; c += 1) centre[c] = m[12 + c] as number;
}

/** A place of the body in the world, into `spot`. */
export function inWorld(x: number, y: number, z: number): void {
  turnInto(spot, 0, body, 0, x * size, y * size, z * size);
  for (let c = 0; c < 3; c += 1) spot[c] = (spot[c] as number) + (centre[c] as number);
}
/** A place in the world as the body has it. */
export function inBody(from: ArrayLike<number>): void {
  asBody(
    (from[0] as number) - (centre[0] as number),
    (from[1] as number) - (centre[1] as number),
    (from[2] as number) - (centre[2] as number),
  );
}
/** A way in the world as the body has it. */
export function asBody(x: number, y: number, z: number): void {
  back[0] = -(body[0] as number);
  back[1] = -(body[1] as number);
  back[2] = -(body[2] as number);
  back[3] = body[3] as number;
  turnInto(spot, 0, back, 0, x / size, y / size, z / size);
}
