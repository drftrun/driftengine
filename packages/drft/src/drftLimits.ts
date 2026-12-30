import type {
  BallLimit,
  DrftSkin,
  JointDirection,
  JointFollow,
  JointLimit,
  TwistGrid,
} from './animationData.ts';
import { DrftError } from './drftFormat.ts';

/**
 * `LIMT`: how far the joints of one skin go, and which of them go along with others.
 *
 * **A chunk of its own and ahead of its `SKIN`**, whose names run to its end and leave nowhere to put more. Ahead, because a streaming
 * reader hands a skin over as it lands and has to have what belongs to it by then. A reader from before 1.28 skips it by its length
 * and opens the same skeleton, whose joints are then free, as every skeleton's were.
 *
 * Every number is an f32, so an angle comes back as the nearest one there is. A grid of twists that two joints share is written once.
 */

/** u32 joint, u32 kind, i32 grid, f32x3 axis, f32x3 about, f32x3 toward, f32x6 ends, u32 whether it folds. The last came later: a reader of the first 72 takes it for a ball that does not. */
const LIMIT_BYTES = 76;
const LIMIT_LEAST = 72;
/** u32 joint, u32 of, i32 in, u32 turn, f32 share, f32x3 axis. */
const FOLLOW_BYTES = 32;
const TURNS = ['all', 'twist', 'swing'] as const;

/** One skin's limits and followers as `LIMT`'s payload, or null where it has neither, which writes no chunk. */
export function buildLimits(skin: DrftSkin, ordinal: number): Uint8Array | null {
  const { limits = [], follows = [], joints } = skin;
  if (limits.length === 0 && follows.length === 0) return null;
  const grids: TwistGrid[] = [];
  const gridOf = (limit: JointLimit): number => {
    if (limit.kind === 'hinge' || limit.twists === undefined) return -1;
    const { twists } = limit;
    const cells = twists.side * twists.side;
    if (twists.from.length !== cells || twists.to.length !== cells)
      throw new DrftError(`LIMT: a grid of ${twists.side} a side has ${twists.from.length} in it`);
    const same = grids.findIndex(
      (one) =>
        one === twists ||
        (one.side === twists.side &&
          one.from.every((x, i) => x === twists.from[i]) &&
          one.to.every((x, i) => x === twists.to[i])),
    );
    return same >= 0 ? same : grids.push(twists) - 1;
  };
  const told = limits.map((limit) => ({ limit, grid: gridOf(limit) }));
  const gridBytes = grids.reduce((sum, { side }) => sum + 4 + side * side * 8, 0);
  const bytes = new Uint8Array(
    24 + limits.length * LIMIT_BYTES + follows.length * FOLLOW_BYTES + gridBytes,
  );
  const view = new DataView(bytes.buffer);
  const known = (joint: number, what: string): number => {
    if (joints[joint] === undefined)
      throw new DrftError(`LIMT: ${what} joint ${joint}, and the skin has ${joints.length}`);
    return joint;
  };
  [ordinal, limits.length, LIMIT_BYTES, follows.length, FOLLOW_BYTES, grids.length].forEach(
    (x, i) => view.setUint32(i * 4, x, true),
  );
  let at = 24;
  const floats = (o: number, values: readonly number[]): void =>
    values.forEach((x, i) => view.setFloat32(o + i * 4, x, true));
  for (const { limit, grid } of told) {
    view.setUint32(at, known(limit.joint, 'a limit is of'), true);
    view.setUint32(at + 4, limit.kind === 'hinge' ? 0 : 1, true);
    view.setInt32(at + 8, grid, true);
    floats(at + 12, limit.axis);
    if (limit.kind === 'hinge') floats(at + 48, [limit.from, limit.to, limit.play ?? 0]);
    else {
      floats(at + 24, limit.about ?? limit.axis);
      floats(at + 36, limit.toward);
      floats(at + 48, [...limit.swing, ...limit.twist]);
      view.setUint32(at + 72, limit.folds === true ? 1 : 0, true);
    }
    at += LIMIT_BYTES;
  }
  for (const { joint, of, in: told_, share = 0.5, turn = 'all', axis } of follows) {
    view.setUint32(at, known(joint, 'what follows is'), true);
    view.setUint32(at + 4, known(of, 'what is followed is'), true);
    view.setInt32(at + 8, told_ === undefined ? -1 : known(told_, 'it is told in'), true);
    view.setUint32(at + 12, TURNS.indexOf(turn), true);
    view.setFloat32(at + 16, share, true);
    floats(at + 20, axis ?? [0, 0, 0]);
    at += FOLLOW_BYTES;
  }
  for (const { side, from, to } of grids) {
    view.setUint32(at, side, true);
    floats(at + 4, from);
    floats(at + 4 + side * side * 4, to);
    at += 4 + side * side * 8;
  }
  return bytes;
}

/** `LIMT` read back: which skin it is of, and what it says of it. */
export interface DrftLimits {
  readonly skin: number;
  readonly limits: readonly JointLimit[];
  readonly follows: readonly JointFollow[];
}

export function readLimits(buffer: ArrayBuffer, offset: number, byteLength: number): DrftLimits {
  if (byteLength < 24) throw new DrftError('LIMT is too short to hold its header');
  const view = new DataView(buffer, offset, byteLength);
  const [skin, limitCount, limitStride, followCount, followStride, gridCount] = Array.from(
    { length: 6 },
    (_, i) => view.getUint32(i * 4, true),
  ) as [number, number, number, number, number, number];
  /* Strides are read and not assumed, as `NODE` reads its own: a later minor version may widen either. */
  if (limitStride < LIMIT_LEAST || followStride < FOLLOW_BYTES)
    throw new DrftError(`LIMT entries of ${limitStride} and ${followStride} bytes are too short`);
  const gridsAt = 24 + limitCount * limitStride + followCount * followStride;
  if (gridsAt > byteLength) throw new DrftError('LIMT names more joints than it holds');
  const row = (at: number, count: number): number[] =>
    Array.from({ length: count }, (_, i) => view.getFloat32(at + i * 4, true));
  const way = (at: number): JointDirection => row(at, 3) as unknown as JointDirection;

  const grids: TwistGrid[] = [];
  let at = gridsAt;
  for (let i = 0; i < gridCount; i += 1) {
    const side = at + 4 <= byteLength ? view.getUint32(at, true) : 0;
    const cells = side * side;
    if (side < 2 || at + 4 + cells * 8 > byteLength)
      throw new DrftError(`LIMT ends inside its twists: ${i} of ${gridCount} are whole`);
    grids.push({ side, from: row(at + 4, cells), to: row(at + 4 + cells * 4, cells) });
    at += 4 + cells * 8;
  }

  const limits: JointLimit[] = [];
  for (let i = 0; i < limitCount; i += 1) {
    const o = 24 + i * limitStride;
    const joint = view.getUint32(o, true);
    const kind = view.getUint32(o + 4, true);
    const grid = view.getInt32(o + 8, true);
    const axis = way(o + 12);
    const ends = row(o + 48, 6) as [number, number, number, number, number, number];
    if (kind === 0) {
      const [from, to, play] = ends;
      limits.push({ joint, kind: 'hinge', axis, from, to, ...(play === 0 ? {} : { play }) });
      continue;
    }
    if (kind !== 1) throw new DrftError(`LIMT: limit ${i} is of kind ${kind}, which is none`);
    const about = way(o + 24);
    const twists = grid < 0 ? undefined : grids[grid];
    if (grid >= 0 && twists === undefined)
      throw new DrftError(`LIMT: limit ${i} names twists ${grid}, and there are ${gridCount}`);
    const ball: BallLimit = {
      joint,
      kind: 'ball',
      axis,
      ...(about.every((x, c) => x === axis[c]) ? {} : { about }),
      toward: way(o + 36),
      swing: [ends[0], ends[1], ends[2], ends[3]],
      twist: [ends[4], ends[5]],
      ...(twists === undefined ? {} : { twists }),
      ...(limitStride >= LIMIT_BYTES && view.getUint32(o + 72, true) === 1 ? { folds: true } : {}),
    };
    limits.push(ball);
  }

  const follows: JointFollow[] = [];
  for (let i = 0; i < followCount; i += 1) {
    const o = 24 + limitCount * limitStride + i * followStride;
    const told = view.getInt32(o + 8, true);
    const turn = TURNS[view.getUint32(o + 12, true)];
    if (turn === undefined) throw new DrftError(`LIMT: follower ${i} takes a turn that is none`);
    follows.push({
      joint: view.getUint32(o, true),
      of: view.getUint32(o + 4, true),
      ...(told < 0 ? {} : { in: told }),
      share: view.getFloat32(o + 16, true),
      ...(turn === 'all' ? {} : { turn, axis: way(o + 20) }),
    });
  }
  return { skin, limits, follows };
}

/** A skin with what its `LIMT` says of it, or as it is where there is none. Throws where that names a joint the skin has not. */
export function withLimits(skin: DrftSkin, told: DrftLimits | undefined): DrftSkin {
  if (told === undefined) return skin;
  const { limits, follows } = told;
  const count = skin.joints.length;
  for (const j of [
    ...limits.map(({ joint }) => joint),
    ...follows.flatMap((f) => [f.joint, f.of, f.in ?? 0]),
  ])
    if (j >= count) throw new DrftError(`LIMT names joint ${j}, and its skin has ${count}`);
  return {
    ...skin,
    ...(limits.length === 0 ? {} : { limits }),
    ...(follows.length === 0 ? {} : { follows }),
  };
}
