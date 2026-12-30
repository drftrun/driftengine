/**
 * How far the joints of a skeleton go, kept: an elbow that does not fold backwards, a chest that is not wrung round its hips.
 *
 * **Nothing here happens by itself.** A skeleton with limits is posed as one without, until somebody makes a `JointLimits` of
 * them and applies it, because a game may break a bone on purpose and a rig may be no body at all. Each joint is `off`, looked
 * at (`report`), eased toward its end (`soft`) or stopped there (`hard`), and any of them may be changed at any moment.
 *
 * **Applied to a pose that is finished**: after its layers are blended and its limbs have reached, and before it is drawn. Two
 * poses that a body can do blend into one it may not be able to, so an answer given before is not one after.
 *
 * A hinge is a ball whose bone is the line it turns about, which may twist and hardly swing, so both are one piece of arithmetic.
 * A swing is measured in sines of half its angle and its room is an ellipse in those, a different quarter of one each way:
 * the same region `@driftengine/physics` holds a ragdoll to, where nothing may ask for an angle. A twist is held between two ends, or
 * between two that depend on where the bone points, for a joint that has `twists`. What that gives up is a room with a corner in it.
 */
import type { Joint, JointDirection, JointLimit } from '@driftengine/drft';
import { quat, vec3 } from 'gl-matrix';

import type { JointRef } from './alive/standing.ts';
import { jointOf } from './alive/standing.ts';
import type { Numbers, Pose } from './pose.ts';

/** `off` does not look, `report` only says how far, `soft` gives more and more toward the end, and `hard` stops at it. */
export type LimitMode = 'off' | 'report' | 'soft' | 'hard';
const MODES: readonly LimitMode[] = ['off', 'report', 'soft', 'hard'];

const REPORT = 1;
const SOFT = 2;

const DEG = 180 / Math.PI;
/** Half of an angle in degrees, in radians. */
const HALF = Math.PI / 360;
/** Under this many degrees past its end a joint is at it: what single precision loses over a chain is less. */
const AT = 0.01;
/** Where a swing has no length to it, and so no way it goes. */
const NONE = 1e-7;

/** What one limit comes to: numbers a joint, in arrays of their own so that a crowd is not a heap of objects. */
const FRAMES = 8;
const ENDS = 6;

/**
 * What keeps one skeleton's poses to how far its joints go. `apply` after everything that poses it and before it is drawn; `setMode` for all
 * of it or for one joint, whenever a game likes; `past` for how far each was over before anything was done about it. One a body: what it
 * holds is numbers, and nothing is made while a game runs.
 */
export class JointLimits {
  readonly joints: readonly Joint[];
  /** How far past its limit each joint was when `apply` last looked, in degrees, before anything was done about it. */
  readonly past: Float32Array;
  /** How many degrees before its end a `soft` joint begins to give. */
  ease = 10;

  /** The joints that have a limit, and for each its two frames and its six ends. */
  private readonly which: Int32Array;
  private readonly frames: Float64Array;
  private readonly ends: Float64Array;
  /** Where a joint's limit is in those, or -1. */
  private readonly place: Int32Array;
  private readonly modes: Uint8Array;
  private readonly hinges: Uint8Array;
  /** Those that fold: see `BallLimit.folds`. */
  private readonly folding: Uint8Array;
  /** The twists of those that depend on where their bone points, as sines of half angles: all of `from`, and then all of `to`. */
  private readonly grids: readonly (Float64Array | null)[];

  /**
   * `rest` is the pose the skeleton was bound in, which limits are told from. Throws where a limit is of a joint there is not, of
   * one that has another, or says nothing: a limit that is quietly dropped is a body that breaks with nobody told.
   */
  constructor(
    joints: readonly Joint[],
    rest: Pose,
    limits: readonly JointLimit[],
    mode: LimitMode = 'soft',
  ) {
    this.joints = joints;
    this.past = new Float32Array(joints.length);
    this.which = new Int32Array(limits.length);
    this.frames = new Float64Array(limits.length * FRAMES);
    this.ends = new Float64Array(limits.length * ENDS);
    this.place = new Int32Array(joints.length).fill(-1);
    this.modes = new Uint8Array(joints.length);
    this.hinges = Uint8Array.from(limits, ({ kind }) => (kind === 'hinge' ? 1 : 0));
    this.folding = Uint8Array.from(limits, (one) =>
      one.kind === 'ball' && one.folds === true ? 1 : 0,
    );
    this.grids = limits.map((limit) => gridOf(limit, joints[limit.joint]?.name ?? ''));
    limits.forEach((limit, i) => {
      const name = joints[limit.joint]?.name;
      if (name === undefined)
        throw new Error(
          `a limit is of joint ${limit.joint}, and this skeleton has ${joints.length}`,
        );
      if (this.place[limit.joint] !== -1) throw new Error(`"${name}" is limited twice`);
      this.which[i] = limit.joint;
      this.place[limit.joint] = i;
      framesOf(limit, name, rest.rotation, this.frames, i * FRAMES);
      endsOf(limit, name, this.ends, i * ENDS);
    });
    this.setMode(mode);
  }

  /** How the limits are kept: of one joint, by its name or its place, or of all of them. */
  setMode(mode: LimitMode, joint?: JointRef): void {
    const is = MODES.indexOf(mode);
    if (joint === undefined) this.modes.fill(is);
    else this.modes[jointOf(this.joints, joint)] = is;
  }

  modeOf(joint: JointRef): LimitMode {
    return MODES[this.modes[jointOf(this.joints, joint)] as number] as LimitMode;
  }

  /** Whether a joint has a limit at all, whatever is made of it. */
  has(joint: number): boolean {
    return (this.place[joint] ?? -1) >= 0;
  }

  /** Whether a joint is kept to its limit, and not only looked at. What a solver asks of the ones it turns. */
  keeps(joint: number): boolean {
    return this.has(joint) && (this.modes[joint] as number) > REPORT;
  }

  /** How far a joint folds the wrong way, less than nought, and how far the right one, in degrees: see `fold`. */
  foldsFrom(joint: number): number {
    const i = this.placeOf(joint);
    const { ends } = this;
    return this.hinges[i] === 1
      ? (ends[i * ENDS + 4] as number)
      : -2 * DEG * Math.asin(ends[i * ENDS + 1] as number);
  }
  foldsTo(joint: number): number {
    const i = this.placeOf(joint);
    const { ends } = this;
    return this.hinges[i] === 1
      ? (ends[i * ENDS + 5] as number)
      : 2 * DEG * Math.asin(ends[i * ENDS] as number);
  }

  /**
   * A joint folded so far and no other way, in place: a hinge about its line, and a ball from the middle of its room `toward` its first
   * way, with its twist as it is, where that is within what it may be. How an elbow or a knee is bent by somebody who works out
   * how much.
   */
  fold(joint: number, degrees: number, rotation: Numbers, at = 0): void {
    const i = this.placeOf(joint);
    const { frames } = this;
    const half = degrees * HALF;
    if (this.hinges[i] === 1) {
      says(frames, i * FRAMES, 0, 0, 1, half, rotation, at);
      return;
    }
    told(frames, i * FRAMES, rotation, at);
    this.twistsAt(i, Math.sin(half), 0);
    const from = ENDS_AT[0];
    const to = ENDS_AT[1];
    const twist = along(2 * DEG * Math.atan2(T[0], T[3]), from, to);
    const kept = Math.max(from, Math.min(to, twist));
    says(frames, i * FRAMES, 0, Math.sin(half), Math.cos(half), kept * HALF, rotation, at);
  }

  /**
   * How a joint is turned, told as an elbow is: how far it is folded, `toward` its first way; how far its bone is out of the plane of that, to `middle x toward`; and how far it is turned over about itself then. In degrees, into `out`, from the middle of its room. Of any ball, whether or not its limit is told so.
   */
  foldOf(joint: number, rotation: ArrayLike<number>, at = 0, out: number[] = [0, 0, 0]): number[] {
    told(this.frames, this.placeOf(joint) * FRAMES, rotation, at);
    folded();
    for (let c = 0; c < 3; c += 1) out[c] = F[c] as number;
    return out;
  }

  /** One that folds, against its turn: each of the three by itself. */
  private keepFold(i: number, r: Numbers, at: number, mode: number, weight: number): number {
    const { frames, ends } = this;
    const e = i * ENDS;
    told(frames, i * FRAMES, r, at);
    folded();
    let past = 0;
    let isMoved = false;
    for (let c = 0; c < 3; c += 1) {
      /* Its ends are kept as the sines of half of them, but for the twist. */
      const from =
        c === 2 ? (ends[e + 4] as number) : -2 * DEG * Math.asin(ends[e + 1 + c * 2] as number);
      const to = c === 2 ? (ends[e + 5] as number) : 2 * DEG * Math.asin(ends[e + c * 2] as number);
      const is = along(F[c] as number, from, to);
      past = Math.max(past, is - to, from - is);
      const middle = (from + to) / 2;
      const half = (to - from) / 2;
      const ease = mode === SOFT ? Math.min(this.ease, half / 2) : 0;
      const off = eased(Math.abs(is - middle), half, ease);
      const kept = is + (middle + (is < middle ? -off : off) - is) * weight;
      if (Math.abs(kept - is) > NONE) isMoved = true;
      F[c] = kept;
    }
    if (mode > REPORT && weight > 0 && isMoved) {
      const [a, b, c] = [F[0] * HALF, -F[1] * HALF, F[2] * HALF];
      /* About z, then y, then x: the fold, how far out of it, and turned over. */
      const [sa, ca, sb, cb, sc, cc] = [
        Math.sin(a),
        Math.cos(a),
        Math.sin(b),
        Math.cos(b),
        Math.sin(c),
        Math.cos(c),
      ];
      quat.set(
        R,
        ca * cb * sc - sa * sb * cc,
        ca * sb * cc + sa * cb * sc,
        sa * cb * cc - ca * sb * sc,
        ca * cb * cc + sa * sb * sc,
      );
      put(frames, i * FRAMES, r, at);
    }
    return past > AT ? past : 0;
  }

  /** How far a joint twists with its bone swung so, in sines of half its angle: into `ENDS_AT`, in degrees. */
  private twistsAt(i: number, toward: number, aside: number): void {
    const grid = this.grids[i] ?? null;
    if (grid === null) {
      ENDS_AT[0] = this.ends[i * ENDS + 4] as number;
      ENDS_AT[1] = this.ends[i * ENDS + 5] as number;
      return;
    }
    const cells = grid.length / 2;
    const side = Math.sqrt(cells);
    const row = Math.min(side - 1, Math.max(0, ((toward + 1) / 2) * (side - 1)));
    const column = Math.min(side - 1, Math.max(0, ((aside + 1) / 2) * (side - 1)));
    const r = Math.min(side - 2, Math.floor(row));
    const c = Math.min(side - 2, Math.floor(column));
    const v = row - r;
    const u = column - c;
    const o = r * side + c;
    for (let k = 0; k < 2; k += 1) {
      const at = o + k * cells;
      const low = (grid[at] as number) * (1 - u) + (grid[at + 1] as number) * u;
      const high = (grid[at + side] as number) * (1 - u) + (grid[at + side + 1] as number) * u;
      ENDS_AT[k] = 2 * DEG * Math.asin(low * (1 - v) + high * v);
    }
  }

  private placeOf(joint: number): number {
    const i = this.place[joint] ?? -1;
    if (i < 0) throw new Error(`"${this.joints[joint]?.name ?? joint}" has no limit to fold in`);
    return i;
  }

  /**
   * Keep a pose, in place, and answer how many of its joints were past their limits. `weight` is how much of what is wrong is put
   * right, for a body that comes to itself or lets go. Allocates nothing.
   */
  apply(pose: Pose, weight = 1): number {
    const { which, modes, past } = this;
    let wrong = 0;
    for (let i = 0; i < which.length; i += 1) {
      const j = which[i] as number;
      const mode = modes[j] as number;
      if (mode === 0) {
        past[j] = 0;
        continue;
      }
      const far = this.keep(i, pose.rotation, j * 4, mode, weight);
      past[j] = far;
      if (far > 0) wrong += 1;
    }
    return wrong;
  }

  /** How far past its limit a joint would be, turned so in the one it hangs from, in degrees. Nought where it has none. */
  pastOf(joint: number, rotation: ArrayLike<number>, at = 0): number {
    const i = this.place[joint] ?? -1;
    return i < 0 ? 0 : this.keep(i, rotation as Numbers, at, 1, 0);
  }

  /** One joint's turn kept, in place, in the mode it is in or in another: what a solver asks between two of its steps. */
  hold(joint: number, rotation: Numbers, at = 0, mode: LimitMode = this.modeOf(joint)): number {
    const i = this.place[joint] ?? -1;
    return i < 0 || mode === 'off' ? 0 : this.keep(i, rotation, at, MODES.indexOf(mode), 1);
  }

  /** One limit against one turn: how far past it is, in degrees, and in the last two modes put right by `weight`. */
  private keep(i: number, r: Numbers, at: number, mode: number, weight: number): number {
    if (this.folding[i] === 1) return this.keepFold(i, r, at, mode, weight);
    const { frames, ends } = this;
    const e = i * ENDS;
    told(frames, i * FRAMES, r, at);
    /* First a twist about the bone and then a swing of it. Swung right over there is no telling them apart: no twist, then. */
    const c = Math.sqrt(T[0] * T[0] + T[3] * T[3]);
    const ts = c < NONE ? 0 : T[0] / c;
    const tc = c < NONE ? 1 : T[3] / c;
    const sy = T[1] * tc - T[2] * ts;
    const sz = T[1] * ts + T[2] * tc;
    /* What quarter of its room it is in, and the nearest edge of that. */
    const a = ends[sz > 0 ? e : e + 1] as number;
    const b = ends[sy < 0 ? e + 2 : e + 3] as number;
    /* Which is asked only of one that is past it or that slows before it: most joints are well inside, in most frames. */
    const isInside = (sz / a) ** 2 + (sy / b) ** 2 <= 1;
    const out = isInside && mode !== SOFT ? -1 : nearest(a, b, Math.abs(sz), Math.abs(sy));
    /* How far it twists where it points, or where it will once it is brought back to its edge. */
    if (out > 0) this.twistsAt(i, sz > 0 ? E[0] : -E[0], sy < 0 ? E[1] : -E[1]);
    else this.twistsAt(i, sz, -sy);
    const from = ENDS_AT[0];
    const to = ENDS_AT[1];
    const twist = along(2 * DEG * Math.atan2(ts, tc), from, to);
    const past = Math.max(out > 0 ? between(sy, sz, c) : 0, twist - to, from - twist);
    if (mode > REPORT && weight > 0) {
      const ease = mode === SOFT ? this.ease : 0;
      /* As wide each way as there is room for, so that a stiff way stays stiff beside one that gives. */
      const way = E[2] * E[2];
      const give = giving(a, ease) * way + giving(b, ease) * (1 - way);
      const edge = eased(out, 0, give);
      const middle = (from + to) / 2;
      const half = (to - from) / 2;
      const off = eased(Math.abs(twist - middle), half, Math.min(ease, half / 2));
      const t = twist + (middle + (twist < middle ? -off : off) - twist) * weight;
      if (edge < out || Math.abs(t - twist) > NONE) {
        const far = edge < out ? weight : 0;
        const x = Math.abs(sz);
        const y = Math.abs(sy);
        const nz = (x + (Math.max(0, E[0] + E[2] * edge) - x) * far) * (sz < 0 ? -1 : 1);
        const ny = (y + (Math.max(0, E[1] + E[3] * edge) - y) * far) * (sy < 0 ? -1 : 1);
        const w = Math.sqrt(Math.max(0, 1 - ny * ny - nz * nz));
        says(frames, i * FRAMES, ny, nz, w, t * HALF, r, at);
      }
    }
    return past > AT ? past : 0;
  }
}

/**
 * The nearest edge of a quarter of an ellipse to a point of it, into `E`: where it is, and the way out through it. Answers how far
 * past it the point is, less than nought inside.
 *
 * **The nearest, and not the one straight back toward the middle**, which is the same in a round room and wrong in a narrow one: an
 * elbow folded right up and leaning a little to its side would be unfolded for it. Six steps, each to where a circle that
 * fits the edge there would put it, against the point itself worked out by bisection: a twentieth of a degree off at the most.
 */
function nearest(a: number, b: number, x: number, y: number): number {
  let cx = Math.SQRT1_2;
  let cy = Math.SQRT1_2;
  for (let step = 0; step < 6; step += 1) {
    const ex = (((a * a - b * b) * cx) / a) * cx * cx;
    const ey = (((b * b - a * a) * cy) / b) * cy * cy;
    const r = Math.sqrt((a * cx - ex) ** 2 + (b * cy - ey) ** 2);
    const q = Math.sqrt((x - ex) ** 2 + (y - ey) ** 2);
    /* In the very middle every edge is as near, and where it began is one of them. */
    if (q < 1e-12) break;
    cx = Math.min(1, Math.max(0, (((x - ex) * r) / q + ex) / a));
    cy = Math.min(1, Math.max(0, (((y - ey) * r) / q + ey) / b));
    const length = Math.sqrt(cx * cx + cy * cy);
    if (length === 0) {
      cx = Math.SQRT1_2;
      cy = Math.SQRT1_2;
      break;
    }
    cx /= length;
    cy /= length;
  }
  const steep = Math.sqrt((cx / a) ** 2 + (cy / b) ** 2);
  E[0] = a * cx;
  E[1] = b * cy;
  E[2] = cx / a / steep;
  E[3] = cy / b / steep;
  const far = Math.sqrt((x - E[0]) ** 2 + (y - E[1]) ** 2);
  return (x / a) ** 2 + (y / b) ** 2 > 1 ? far : -far;
}

/** The last so many degrees of a room whose edge is `a`, or half of it where it has not as many, in sines as it is told. */
function giving(a: number, ease: number): number {
  const half = Math.asin(a);
  return a - Math.sin(half - Math.min(ease * HALF, half / 2));
}

/** How far a swing is from the edge in `E`, in degrees, by the straight line between the two. */
function between(sy: number, sz: number, c: number): number {
  const w = Math.sqrt(Math.max(0, 1 - E[0] * E[0] - E[1] * E[1]));
  const line = Math.sqrt((Math.abs(sz) - E[0]) ** 2 + (Math.abs(sy) - E[1]) ** 2 + (c - w) ** 2);
  return 4 * DEG * Math.asin(Math.min(1, line / 2));
}

/** A twist told the way that is nearest to where it may be: past an end by the short way round to it, and so perhaps over 180. */
function along(twist: number, from: number, to: number): number {
  if (twist > to) return twist - to <= from - (twist - 360) ? twist : twist - 360;
  if (twist < from) return from - twist <= twist + 360 - to ? twist : twist + 360;
  return twist;
}

/** So far where there is room for `most`: as it is until `ease` before it, then more and more slowly toward it. */
function eased(far: number, most: number, ease: number): number {
  if (far <= most - ease) return far;
  return ease < NONE ? most : most - ease + ease * Math.tanh((far - most + ease) / ease);
}

/** Into `T`: a joint's turn from the middle of its room, its bone as x and `toward` as y, on the side where its last is not less than nought. */
function told(f: Float64Array, o: number, r: ArrayLike<number>, at: number): void {
  quat.set(A, -(f[o] as number), -(f[o + 1] as number), -(f[o + 2] as number), f[o + 3] as number);
  quat.set(R, r[at] as number, r[at + 1] as number, r[at + 2] as number, r[at + 3] as number);
  quat.multiply(R, A, R);
  quat.set(B, f[o + 4] as number, f[o + 5] as number, f[o + 6] as number, f[o + 7] as number);
  quat.multiply(R, R, B);
  const sign = R[3] < 0 ? -1 : 1;
  for (let c = 0; c < 4; c += 1) T[c] = (R[c] as number) * sign;
}

/** What is in `T` as an elbow is told, into `F`: how far it is folded, how far its bone is out of that, and how far it is turned over then, in degrees. */
function folded(): void {
  const [x, y, z, w] = T;
  /* Where the bone goes. */
  const ahead = 1 - 2 * (y * y + z * z);
  const toward = 2 * (x * y + z * w);
  const aside = 2 * (x * z - y * w);
  const fold = Math.atan2(toward, ahead);
  const out = Math.asin(Math.max(-1, Math.min(1, aside)));
  /* What is left once both are taken back is about the bone. */
  const [sa, ca, sb, cb] = [
    Math.sin(fold / 2),
    Math.cos(fold / 2),
    Math.sin(out / 2),
    Math.cos(out / 2),
  ];
  const [ux, uw] = [ca * x + sa * y, ca * w + sa * z];
  const [uy, uz] = [ca * y - sa * x, ca * z - sa * w];
  F[0] = fold * DEG;
  F[1] = out * DEG;
  F[2] = 2 * DEG * Math.atan2(cb * ux + sb * uz, cb * uw - sb * uy);
  if (F[2] > 180) F[2] -= 360;
  else if (F[2] < -180) F[2] += 360;
}

/** The other way about: a swing and half a twist in those axes, as the joint's turn in the one above it. */
function says(
  f: Float64Array,
  o: number,
  sy: number,
  sz: number,
  sw: number,
  half: number,
  out: Numbers,
  at: number,
): void {
  const ts = Math.sin(half);
  const tc = Math.cos(half);
  quat.set(R, sw * ts, sy * tc + sz * ts, sz * tc - sy * ts, sw * tc);
  put(f, o, out, at);
}

/** What is in `R`, told in a joint's own axes, as its turn in the one above it. */
function put(f: Float64Array, o: number, out: Numbers, at: number): void {
  quat.set(A, f[o] as number, f[o + 1] as number, f[o + 2] as number, f[o + 3] as number);
  quat.multiply(R, A, R);
  quat.set(
    B,
    -(f[o + 4] as number),
    -(f[o + 5] as number),
    -(f[o + 6] as number),
    f[o + 7] as number,
  );
  quat.multiply(R, R, B);
  quat.normalize(R, R);
  for (let c = 0; c < 4; c += 1) out[at + c] = R[c] as number;
}

/**
 * A limit's two frames, into `out`: what a joint's turn is multiplied by on either side to be told from the middle of its room.
 *
 * `r = rest d`, and the bone at rest is brought to the middle by the shortest turn there is, `k`, so that a twist is counted
 * from what an arm that is simply lifted there has. Then with `F` the axes at the middle, `conj(F) d conj(k) F` is wanted.
 */
function framesOf(
  limit: JointLimit,
  name: string,
  rest: ArrayLike<number>,
  out: Float64Array,
  o: number,
): void {
  const bone = direction(limit.axis, name, 'axis');
  const ball = limit.kind === 'ball';
  const middle = ball && limit.about !== undefined ? direction(limit.about, name, 'about') : bone;
  /* A hinge is as stiff every way, so any way across its line will do. */
  const across = ball
    ? direction(limit.toward, name, 'toward')
    : Math.abs(bone[0]) < 0.9
      ? vec3.fromValues(1, 0, 0)
      : vec3.fromValues(0, 1, 0);
  vec3.scaleAndAdd(across, across, middle, -vec3.dot(across, middle));
  if (vec3.length(across) < 1e-4)
    throw new Error(`the limit of "${name}" is counted toward where its bone already points`);
  vec3.normalize(across, across);
  const side = vec3.cross(vec3.create(), middle, across);
  /* quat.setAxes takes a view, a right and an up; the matrix says which is which without a riddle. */
  const axes = quat.fromMat3(quat.create(), [
    ...(middle as unknown as [number, number, number]),
    ...(across as unknown as [number, number, number]),
    ...(side as unknown as [number, number, number]),
  ]);
  quat.normalize(axes, axes);
  const j = limit.joint * 4;
  const bound = quat.fromValues(
    rest[j] as number,
    rest[j + 1] as number,
    rest[j + 2] as number,
    rest[j + 3] as number,
  );
  const lift = quat.rotationTo(quat.create(), bone, middle);
  out.set(quat.multiply(quat.create(), bound, axes), o);
  out.set(quat.multiply(quat.create(), quat.conjugate(lift, lift), axes), o + 4);
}

/** Its ends, into `out`: the four of its swing as sines of half their angle, and its twist from and to in degrees. */
function endsOf(limit: JointLimit, name: string, out: Float64Array, o: number): void {
  const hinge = limit.kind === 'hinge';
  const play = hinge ? (limit.play ?? 0) : 0;
  const swing = hinge ? [play, play, play, play] : limit.swing;
  const [from, to] = hinge ? [limit.from, limit.to] : limit.twist;
  if (![...swing, from, to].every(Number.isFinite) || swing.some((one) => one < 0 || one > 180))
    throw new Error(`the limit of "${name}" swings ${swing.join(', ')}: each is from 0 to 180`);
  if (from > to || from < -180 || to > 180)
    throw new Error(
      `the limit of "${name}" goes from ${from} to ${to}: up, and within 180 of rest`,
    );
  /* A way with no room at all is a hair's breadth, so that what is measured in it is a number. */
  swing.forEach((one, c) => (out[o + c] = Math.max(Math.sin(one * HALF), 1e-6)));
  out[o + 4] = from;
  out[o + 5] = to;
}

/** A joint's twists by where it points, as sines of half angles, or null where they are the same everywhere. */
function gridOf(limit: JointLimit, name: string): Float64Array | null {
  if (limit.kind === 'hinge' || limit.twists === undefined) return null;
  const { side, from, to } = limit.twists;
  const cells = side * side;
  if (!Number.isInteger(side) || side < 2 || from.length !== cells || to.length !== cells)
    throw new Error(
      `the twists of "${name}" are ${side} a side with ${from.length} and ${to.length} in them: two or more, and as many as that squared`,
    );
  for (let i = 0; i < cells; i += 1) {
    const [a, b] = [from[i] as number, to[i] as number];
    if (!(a >= -180 && b <= 180 && a <= b))
      throw new Error(`the twists of "${name}" go from ${a} to ${b}: up, and within 180 of rest`);
  }
  return Float64Array.from([...from, ...to], (one) => Math.sin(one * HALF));
}

function direction(told: JointDirection, name: string, what: string): vec3 {
  const v = vec3.fromValues(told[0], told[1], told[2]);
  const length = vec3.length(v);
  if (!(length > 1e-9) || !Number.isFinite(length))
    throw new Error(`the limit of "${name}" has no direction for its ${what}`);
  return vec3.scale(v, v, 1 / length);
}

/* Module scope, claimed once: a crowd is kept every frame. */
const T = new Float64Array(4) as Float64Array & [number, number, number, number];
const E = new Float64Array(4) as Float64Array & [number, number, number, number];
const F = new Float64Array(3) as Float64Array & [number, number, number];
const ENDS_AT = new Float64Array(2) as Float64Array & [number, number];
const A = quat.create();
const B = quat.create();
const R = quat.create();
