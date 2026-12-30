/**
 * A movement for the other side: one leap that was recorded off the left foot, and out of it the one off the right.
 *
 * **The left takes what the right did as it was seen in the model, and not the numbers of its keys.** Two sides of a skeleton that was
 * bound straight differ by three signs, and whoever swaps those has it. A tool that points every bone along itself binds the left with a
 * roll of its own, and there the signs are other ones for every joint. So each side is counted from how it was bound: what a joint has
 * turned since, seen in a mirror, on the joint across. That comes down to one turn before a key and one after it which are the same for
 * all keys of a joint, so there is a key for each key and nothing is sampled again.
 *
 * What it cannot do is a body that is not alike on both sides: hips beside the middle stay where they were built, and a sword stays in
 * the hand it is a joint of.
 */
import { quat } from 'gl-matrix';
import type { AnimationClip, ClipRest, Joint, JointTrack } from '@driftengine/drft';
import { bindPose, invertedMatrix, turnOfMatrix } from './bindPose.ts';

const SPELLINGS: readonly [RegExp, (side: string) => string][] = [
  [/left|right/i, (side) => cased(side, /^l/i.test(side) ? 'right' : 'left')],
  /* `.L`, `_l`, ` L `, `l_`: a letter that stands by itself. */
  [/(?<=^|[._\-\s:|])[lr](?=$|[._\-\s:|\d])/i, (side) => cased(side, /l/i.test(side) ? 'r' : 'l')],
  /* `lShldrBend`: one before a capital. */
  [/(?<=^|[:|])[lr](?=[A-Z])/, (side) => (side === 'l' ? 'r' : 'l')],
];
const cased = (like: string, word: string): string =>
  like === like.toUpperCase()
    ? word.toUpperCase()
    : like[0] === like[0]?.toUpperCase()
      ? `${word[0]?.toUpperCase()}${word.slice(1)}`
      : word;

/** Of every joint the one across, read off their names, and itself where there is none: `LeftArm`, `arm.L`, `arm_l`, `lArm`. */
export function otherSides(joints: readonly Joint[]): Int32Array {
  const at = new Map(joints.map(({ name }, i) => [name, i]));
  return Int32Array.from(joints, ({ name }, i) => {
    for (const [spelled, across] of SPELLINGS) {
      const found = at.get(name.replace(spelled, across));
      if (found !== undefined && found !== i) return found;
    }
    return i;
  });
}

/** What to call it, and which joints are across from which where their names do not say. */
export interface MirrorOptions {
  /** What it is called: `leap` is `leap mirrored` unless said. */
  readonly name?: string;
  /** Of every joint the one across, where the names do not tell. */
  readonly sides?: ArrayLike<number>;
}

/** `clip` with left and right changed, for the skeleton it was made for. */
export function mirrorClip(
  clip: AnimationClip,
  joints: readonly Joint[],
  inverseBind: ArrayLike<number>,
  { name = `${clip.name} mirrored`, sides = otherSides(joints) }: MirrorOptions = {},
): AnimationClip {
  const across = (joint: number): number => (joint < 0 ? joint : (sides[joint] ?? joint));
  for (const [j, { name: own, parent }] of joints.entries()) {
    const other = joints[across(j)] as Joint;
    if (across(parent) === other.parent) continue;
    const on = (i: number): string => joints[i]?.name ?? 'nothing';
    throw new Error(
      `mirrorClip: ${own} hangs on ${on(parent)} and ${other.name} on ${on(other.parent)}, so one is not the other side of the other`,
    );
  }
  const rest = bindPose(joints, inverseBind);
  const placed = joints.map((_, i) => invertedMatrix(inverseBind, i * 16));
  const axis = acrossAxis(placed, sides);
  /** A turn as it is seen in the mirror. */
  const seen = (q: ArrayLike<number>): quat => {
    const out = quat.fromValues(
      -(q[0] as number),
      -(q[1] as number),
      -(q[2] as number),
      q[3] as number,
    );
    out[axis] = q[axis] as number;
    return out;
  };
  const turns = placed.map((m) => quat.fromValues(...turnOfMatrix(m)));
  const still = quat.create();
  /* For each joint, what goes before a key of the one across and what comes after it. */
  const before = joints.map(({ parent }) =>
    parent < 0
      ? still
      : quat.multiply(
          quat.create(),
          quat.conjugate(quat.create(), turns[parent] as quat),
          seen(turns[across(parent)] as quat),
        ),
  );
  const after = joints.map((_, j) =>
    quat.multiply(
      quat.create(),
      quat.conjugate(quat.create(), seen(turns[across(j)] as quat)),
      turns[j] as quat,
    ),
  );

  const turned = ({ values }: JointTrack, j: number): Float32Array => {
    const out = new Float32Array(values.length);
    for (let k = 0; k < values.length; k += 4) {
      const q = seen(values.subarray(k, k + 4));
      quat.multiply(q, before[j] as quat, q);
      quat.multiply(q, q, after[j] as quat);
      out.set(q, k);
    }
    return out;
  };
  /* From where the one across was built, onto where this one was. */
  const moved = ({ values, joint }: JointTrack, j: number): Float32Array => {
    const out = new Float32Array(values.length);
    const off: [number, number, number] = [0, 0, 0];
    for (let k = 0; k < values.length; k += 3) {
      for (let c = 0; c < 3; c += 1)
        off[c] =
          ((values[k + c] as number) - (rest.translation[joint * 3 + c] as number)) *
          (c === axis ? -1 : 1);
      carried(off, before[j] as quat);
      for (let c = 0; c < 3; c += 1)
        out[k + c] = (rest.translation[j * 3 + c] as number) + (off[c] as number);
    }
    return out;
  };
  /* A size along an axis of the one across is one along whichever of this one's lies there. */
  const sized = ({ values }: JointTrack, j: number): Float32Array => {
    const out = new Float32Array(values.length);
    for (let c = 0; c < 3; c += 1) {
      const way: [number, number, number] = [0, 0, 0];
      way[c] = 1;
      carried(way, after[j] as quat, true);
      for (let k = 0; k < values.length; k += 3)
        out[k + c] = way.reduce(
          (sum, share, i) => sum + share * share * (values[k + i] as number),
          0,
        );
    }
    return out;
  };

  const tracks = clip.tracks.map((track): JointTrack => {
    const joint = across(track.joint);
    const values =
      track.path === 'rotation'
        ? turned(track, joint)
        : track.path === 'translation'
          ? moved(track, joint)
          : sized(track, joint);
    return { joint, path: track.path, times: track.times.slice(), values };
  });
  const rests = clip.rests?.map((one): ClipRest => {
    const { fingers } = one;
    const placedOn = { ...one, joint: across(one.joint), on: one.on.map(across) };
    return fingers === undefined
      ? placedOn
      : {
          ...placedOn,
          fingers: fingers.map((v, c) => (c === axis ? -v : v)) as unknown as typeof fingers,
        };
  });
  return { name, durationSec: clip.durationSec, tracks, ...(rests === undefined ? {} : { rests }) };
}

/** Which way is from one side to the other: the axis along which the two of each pair were built farthest apart. */
function acrossAxis(placed: readonly Float64Array[], sides: ArrayLike<number>): 0 | 1 | 2 {
  const apart = [0, 0, 0];
  for (const [j, m] of placed.entries())
    for (let c = 0; c < 3; c += 1)
      apart[c] =
        (apart[c] as number) +
        Math.abs(
          (m[12 + c] as number) - ((placed[sides[j] ?? j] as Float64Array)[12 + c] as number),
        );
  const [x, y, z] = apart as [number, number, number];
  return x >= y && x >= z ? 0 : z >= y ? 2 : 1;
}

/** `v` turned by `q`, or by its opposite, in place. */
function carried(v: [number, number, number], q: quat, isBack = false): void {
  const s = isBack ? -1 : 1;
  const [x, y, z, w] = [q[0] * s, q[1] * s, q[2] * s, q[3]];
  const [a, b, c] = v;
  const tx = 2 * (y * c - z * b);
  const ty = 2 * (z * a - x * c);
  const tz = 2 * (x * b - y * a);
  v[0] = a + w * tx + y * tz - z * ty;
  v[1] = b + w * ty + z * tx - x * tz;
  v[2] = c + w * tz + x * ty - y * tx;
}
