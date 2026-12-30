/**
 * A leg bent to put its foot somewhere: two bones and a triangle, and a heel that comes up where they do not reach.
 *
 * It works on the numbers of the pose that was read last and on two places written here by whoever asks, so a foot costs no more
 * than its own sums. `solveTwoBone` is the same triangle for any limb of any skeleton, and resolves the whole skeleton four times
 * to do it, which is right for one hand now and then and not for two feet of everybody on every frame.
 */
import type { Joint } from '@driftengine/drft';

import { sizeOf } from '../ikMath.ts';
import type { Pose } from '../pose.ts';
import { smooth } from './footing.ts';
import type { SideJoints } from './standing.ts';
import {
  aboutInto,
  joinInto,
  jointOf,
  ontoInto,
  places,
  turnInto,
  turns,
  within,
  withinInto,
} from './standing.ts';

/** The joints of a leg by their places in the skeleton, and what its thigh hangs from, or -1. */
export interface LegJoints {
  readonly thigh: number;
  readonly shin: number;
  readonly foot: number;
  readonly toe: number;
  readonly above: number;
  /** Which way its knee goes, as its thigh has it: see `foldOf`. Without it a knee goes on on the side it is, wherever that is. */
  readonly fold?: Float64Array | undefined;
}

/** Which way a knee goes, as its thigh has it, three numbers: ahead, of a skeleton that stands as it was built and was read last. */
export function foldOf(thigh: number): Float64Array {
  const [x, y, z, w] = [0, 1, 2, 3].map((c) => turns[thigh * 4 + c] as number) as [
    number,
    number,
    number,
    number,
  ];
  const out = new Float64Array(3);
  turnInto(out, 0, [-x, -y, -z, w], 0, 0, 0, 1);
  return out;
}

/** One leg of a person, by their places in the skeleton. */
export function legOf(joints: readonly Joint[], side: SideJoints): LegJoints {
  const [thigh, shin, foot, toe] = [side.thigh, side.shin, side.foot, side.toe].map((one) =>
    jointOf(joints, one),
  ) as [number, number, number, number];
  return { thigh, shin, foot, toe, above: (joints[thigh] as Joint).parent };
}

/**
 * A knee is this much of its leg ahead at least, for which way it goes. **A leg that is nearly straight says nothing of that**, and one that two movements were mixed in may have its knee a finger's breadth behind: bent on from there it went on backwards, and then
 * round by the side to the front, a hand's breadth in each of two pictures.
 */
const AHEAD = 0.01;
/** And so far off that line at the most a leg is so straight that its knee says little of where it points, the same way told: seven centimetres of a grown one's. */
const NEARLY = 0.085;
/** How far a heel comes up round the ball of its foot to let a leg reach, in radians. Past it the foot comes along. */
const HEEL = 0.5;

/** Where the ball of the foot and the ankle over it are to go, from the body. */
export const ball = new Float64Array(3);
export const ankle = new Float64Array(3);
const work = new Float64Array(16);

/**
 * A leg bent so that its ball is at `ball` and its ankle at `ankle`, the knee on the side it was and the foot turned by `round`.
 * One that is out straight before it is there lifts its heel, as a leg does. Answers whether it came to its place.
 *
 * `tilt` is how its sole is laid over beside that, four numbers: `ball` and `ankle` are where they are with it laid so.
 *
 * `eases` is over how much of its length a leg comes to being straight, which it then never quite is: 0 where it is to be. **A leg that is out straight has its knee anywhere**: drawn in by a centimetre it bends by a hand's breadth, and one
 * that goes in and out of being straight from picture to picture snaps its knee to and fro.
 */
export function bendLeg(
  f: LegJoints,
  pose: Pose,
  round: number,
  tilt = UNTILTED,
  eases = 0,
): boolean {
  const h = f.thigh * 3;
  const n = f.shin * 3;
  const e = f.foot * 3;
  const hx = places[h] as number;
  const hy = places[h + 1] as number;
  const hz = places[h + 2] as number;
  const tx = (places[n] as number) - hx;
  const ty = (places[n + 1] as number) - hy;
  const tz = (places[n + 2] as number) - hz;
  const lx = (places[e] as number) - (places[n] as number);
  const ly = (places[e + 1] as number) - (places[n + 1] as number);
  const lz = (places[e + 2] as number) - (places[n + 2] as number);
  const a = sizeOf(tx, ty, tz);
  const b = sizeOf(lx, ly, lz);
  const whole = (a + b) * 0.9995;
  const most =
    eases > 0
      ? eased(
          sizeOf((ankle[0] as number) - hx, (ankle[1] as number) - hy, (ankle[2] as number) - hz),
          whole,
          eases,
        )
      : whole;
  /* From the ball of the foot to its ankle, as it would be with its sole as it was. */
  const ox = (ankle[0] as number) - (ball[0] as number);
  const oy = (ankle[1] as number) - (ball[1] as number);
  const oz = (ankle[2] as number) - (ball[2] as number);
  const long = sizeOf(ox, oy, oz) || 1;
  const reached = heelUp(hx, hy, hz, most, long);

  let wx = (ankle[0] as number) - hx;
  let wy = (ankle[1] as number) - hy;
  let wz = (ankle[2] as number) - hz;
  const far = sizeOf(wx, wy, wz) || 1;
  wx /= far;
  wy /= far;
  wz /= far;
  const d = within(far, Math.abs(a - b) + 1e-6, most);
  /*
   * The way the knee points now, and nothing else: one place it is told from. Only a leg so straight that this says next to nothing has a hair of the way the foot points beside it, more and more the straighter it is. Added to every leg, one that was bent to where it was already had its knee aside by half a centimetre, all at once in the picture something first came to it.
   */
  const lx2 = tx + lx;
  const ly2 = ty + ly;
  const lz2 = tz + lz;
  const on = (tx * lx2 + ty * ly2 + tz * lz2) / (lx2 * lx2 + ly2 * ly2 + lz2 * lz2 || 1);
  const off = sizeOf(tx - lx2 * on, ty - ly2 * on, tz - lz2 * on);
  const hair = 1 - smooth(off / ((a + b) * NEARLY));
  const toward = ((a + b) * 0.01 * hair) / long;
  let px = (tx - lx) / 2 - ox * toward;
  let py = (ty - ly) / 2;
  let pz = (tz - lz) / 2 - oz * toward;
  const along = px * wx + py * wy + pz * wz;
  px -= wx * along;
  py -= wy * along;
  pz -= wz * along;
  if (f.fold !== undefined) {
    turnInto(
      ahead,
      0,
      turns,
      f.thigh * 4,
      f.fold[0] as number,
      f.fold[1] as number,
      f.fold[2] as number,
    );
    const off = (ahead[0] as number) * wx + (ahead[1] as number) * wy + (ahead[2] as number) * wz;
    const ax = (ahead[0] as number) - wx * off;
    const ay = (ahead[1] as number) - wy * off;
    const az = (ahead[2] as number) - wz * off;
    const long2 = sizeOf(ax, ay, az);
    const least = (a + b) * AHEAD;
    const is = long2 < 0.1 ? least : (px * ax + py * ay + pz * az) / long2;
    if (is < least) {
      /* Ahead by that much, and as much to the side as there is of it ahead already. */
      const side = Math.max(0, is) / least;
      px = (px - (ax * is) / long2) * side + (ax * least) / long2;
      py = (py - (ay * is) / long2) * side + (ay * least) / long2;
      pz = (pz - (az * is) / long2) * side + (az * least) / long2;
    }
  }
  const wide = sizeOf(px, py, pz) || 1;
  const up = (a * a + d * d - b * b) / (2 * d);
  const out = Math.sqrt(Math.max(0, a * a - up * up)) / wide;
  const kx = wx * up + px * out;
  const ky = wy * up + py * out;
  const kz = wz * up + pz * out;

  /* Each bone turned the short way from where it was, and the foot with its sole as it was but for its heel. */
  ontoInto(work, 0, tx, ty, tz, kx, ky, kz);
  joinInto(work, 0, work, 0, turns, f.thigh * 4);
  ontoInto(work, 4, lx, ly, lz, wx * d - kx, wy * d - ky, wz * d - kz);
  joinInto(work, 4, work, 4, turns, f.shin * 4);
  aboutInto(work, 8, 0, 1, 0, round);
  joinInto(work, 8, tilt, 0, work, 8);
  joinInto(work, 12, work, 8, turns, f.toe * 4);
  joinInto(work, 8, work, 8, turns, f.foot * 4);
  ontoInto(
    raised,
    0,
    ox,
    oy,
    oz,
    (ankle[0] as number) - (ball[0] as number),
    (ankle[1] as number) - (ball[1] as number),
    (ankle[2] as number) - (ball[2] as number),
  );
  joinInto(work, 8, raised, 0, work, 8);
  if (f.above >= 0) withinInto(pose.rotation, f.thigh * 4, turns, f.above * 4, work, 0);
  else for (let c = 0; c < 4; c += 1) pose.rotation[f.thigh * 4 + c] = work[c] as number;
  withinInto(pose.rotation, f.shin * 4, work, 0, work, 4);
  withinInto(pose.rotation, f.foot * 4, work, 4, work, 8);
  withinInto(pose.rotation, f.toe * 4, work, 8, work, 12);
  return reached;
}
/** How far a leg goes for something so far off: all the way, until near its end, and from there less and less. */
function eased(far: number, whole: number, eases: number): number {
  const over = far - whole * (1 - eases);
  return over <= 0 ? whole : whole * (1 - eases * Math.exp(-over / (whole * eases)));
}
const raised = new Float64Array(4);
const ahead = new Float64Array(3);
const UNTILTED = new Float64Array([0, 0, 0, 1]);

/** An ankle its hip cannot reach brought round the ball of its foot until it can. Answers whether a heel goes that far. */
function heelUp(hx: number, hy: number, hz: number, most: number, long: number): boolean {
  const ax = (ankle[0] as number) - hx;
  const ay = (ankle[1] as number) - hy;
  const az = (ankle[2] as number) - hz;
  if (ax * ax + ay * ay + az * az <= most * most) return true;
  let ux = hx - (ball[0] as number);
  let uy = hy - (ball[1] as number);
  let uz = hz - (ball[2] as number);
  const far = sizeOf(ux, uy, uz) || 1;
  ux /= far;
  uy /= far;
  uz /= far;
  const ox = (ankle[0] as number) - (ball[0] as number);
  const oy = (ankle[1] as number) - (ball[1] as number);
  const oz = (ankle[2] as number) - (ball[2] as number);
  const along = ox * ux + oy * uy + oz * uz;
  const vx = ox - ux * along;
  const vy = oy - uy * along;
  const vz = oz - uz * along;
  const aside = sizeOf(vx, vy, vz);
  if (aside < 1e-6) return false;
  const now = Math.acos(within(along / long, -1, 1));
  const want = Math.acos(within((far * far + long * long - most * most) / (2 * far * long), -1, 1));
  const by = Math.min(now - want, HEEL);
  const c = Math.cos(now - by) * long;
  const s = (Math.sin(now - by) * long) / aside;
  ankle[0] = (ball[0] as number) + ux * c + vx * s;
  ankle[1] = (ball[1] as number) + uy * c + vy * s;
  ankle[2] = (ball[2] as number) + uz * c + vz * s;
  return now - want <= HEEL && far - long <= most;
}
