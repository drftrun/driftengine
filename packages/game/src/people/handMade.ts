/**
 * An animation made by hand, read at a moment: each bone's turn from how it was built, and the root's move.
 *
 * Keys are turned into quaternions once for each animation and kept beside it, so a frame reads them without making
 * anything; between two keys a turn takes the shorter way round, eased as the first of them says.
 */
import { createPose, sampleClip } from '@driftengine/animation';
import type { AnimationClip, Pose } from '@driftengine/animation';
import type {
  AnimationData,
  BoneKey,
  BoneTrack,
  Ease,
  ProjectData,
  Triple,
} from '../project/types.ts';
import { degreesFrom, quaternionFrom } from '../runtime/math.ts';
import { gaitOf, ontoSlope } from './gait.ts';
import { motionNamed, sampleMotion } from './motions.ts';
import { CHANNELS, applyRow, createPlaced, rootOfRow, turnsOfRow } from './posture.ts';
import type { Placed, Row } from './posture.ts';
import { readHuman } from './retarget.ts';
import type { Human } from './retarget.ts';
import { ordinaryRig } from './rig.ts';
import type { Rig } from './rig.ts';
import { JOINTS } from './rig.ts';
import { eased } from '../runtime/timeline.ts';

export type Q = [number, number, number, number];

/** One bone's keys, in order of time: four numbers a key for a turn, three for a move. */
interface Keys {
  readonly at: Float64Array;
  readonly values: Float32Array;
  readonly eases: readonly (Ease | undefined)[];
}

interface Ready {
  readonly turns: ReadonlyMap<string, Keys>;
  readonly moves: ReadonlyMap<string, Keys>;
}

const readied = new WeakMap<AnimationData, Ready>();
const turnOf = new Float32Array(4);

function keysOf(keys: readonly BoneKey[], turn: boolean): Keys {
  const sorted = [...keys].sort((a, b) => a.at - b.at);
  const width = turn ? 4 : 3;
  const values = new Float32Array(sorted.length * width);
  sorted.forEach((key, i) => {
    if (turn) values.set(quaternionFrom(key.value, turnOf), i * 4);
    else values.set(key.value, i * 3);
  });
  /* Each turn on the same side as the one before it, so that the way between them is the short one. */
  if (turn)
    for (let i = 1; i < sorted.length; i += 1) {
      let dot = 0;
      for (let k = 0; k < 4; k += 1)
        dot += (values[i * 4 + k] as number) * (values[(i - 1) * 4 + k] as number);
      if (dot < 0)
        for (let k = 0; k < 4; k += 1) values[i * 4 + k] = -(values[i * 4 + k] as number);
    }
  return {
    at: Float64Array.from(sorted, (key) => key.at),
    values,
    eases: sorted.map((key) => key.ease),
  };
}

function readyOf(data: AnimationData): Ready {
  const known = readied.get(data);
  if (known !== undefined) return known;
  const turns = new Map<string, Keys>();
  const moves = new Map<string, Keys>();
  for (const [bone, track] of Object.entries(data.bones)) {
    if ((track.turn?.length ?? 0) > 0) turns.set(bone, keysOf(track.turn ?? [], true));
    if ((track.move?.length ?? 0) > 0) moves.set(bone, keysOf(track.move ?? [], false));
  }
  const made = { turns, moves };
  readied.set(data, made);
  return made;
}

/** Where in an animation a clock that has run for `seconds` is: round again where it loops, held at its end where not. */
export const momentIn = (data: AnimationData, seconds: number): number =>
  data.loop === true
    ? ((seconds % data.length) + data.length) % data.length
    : Math.max(0, Math.min(data.length, seconds));

/** A bone's value at `t` into `out`: the one key, the first or last one past either end, or the way between two. */
function sample(keys: Keys, t: number, width: 3 | 4, out: number[]): void {
  const { at, values, eases } = keys;
  const last = at.length - 1;
  let i = 0;
  while (i < last && (at[i + 1] as number) <= t) i += 1;
  if (t <= (at[0] as number) || i === last) {
    const k = t <= (at[0] as number) ? 0 : last;
    for (let c = 0; c < width; c += 1) out[c] = values[k * width + c] as number;
    return;
  }
  const span = (at[i + 1] as number) - (at[i] as number);
  const f = eased(span <= 0 ? 1 : (t - (at[i] as number)) / span, eases[i]);
  if (width === 3) {
    for (let c = 0; c < 3; c += 1) {
      const a = values[i * 3 + c] as number;
      out[c] = a + ((values[(i + 1) * 3 + c] as number) - a) * f;
    }
    return;
  }
  slerpInto(values, i * 4, (i + 1) * 4, f, out);
}

/** The turn `f` of the way from one quaternion to the next. */
function slerpInto(values: Float32Array, a: number, b: number, f: number, out: number[]): void {
  let dot = 0;
  for (let c = 0; c < 4; c += 1) dot += (values[a + c] as number) * (values[b + c] as number);
  let wa = 1 - f;
  let wb = f;
  if (dot < 0.9995) {
    const angle = Math.acos(Math.max(-1, Math.min(1, dot)));
    const sin = Math.sin(angle);
    wa = Math.sin((1 - f) * angle) / sin;
    wb = Math.sin(f * angle) / sin;
  }
  let length = 0;
  for (let c = 0; c < 4; c += 1) {
    out[c] = (values[a + c] as number) * wa + (values[b + c] as number) * wb;
    length += (out[c] as number) * (out[c] as number);
  }
  const scale = 1 / Math.sqrt(length || 1);
  for (let c = 0; c < 4; c += 1) out[c] = (out[c] as number) * scale;
}

/**
 * Each named bone's turn at `seconds`, into `turns` by the bone's place in `names`, and the move of the first of them
 * that has one into `move`. A bone with no keys keeps what `turns` held, so a caller fills them with no turn first.
 */
export function turnsAt(
  data: AnimationData,
  seconds: number,
  names: readonly string[],
  turns: Q[],
  move: [number, number, number],
): void {
  const { turns: all, moves } = readyOf(data);
  const t = momentIn(data, seconds);
  for (let j = 0; j < names.length; j += 1) {
    const keys = all.get(names[j] as string);
    if (keys !== undefined) sample(keys, t, 4, turns[j] as Q);
  }
  for (const name of names) {
    const keys = moves.get(name);
    if (keys === undefined) continue;
    sample(keys, t, 3, move);
    return;
  }
}

const own: Q = [0, 0, 0, 1];
const moved: [number, number, number] = [0, 0, 0];

/**
 * A model's own skeleton posed by an animation made for its bones: each keyed joint turned from where it rests, and the
 * root moved from where it rests. `rest` is the pose it was bound in; joints with no keys keep it.
 */
export function poseBones(
  data: AnimationData,
  seconds: number,
  names: readonly string[],
  rest: Pose,
  out: Pose,
): void {
  out.translation.set(rest.translation);
  out.rotation.set(rest.rotation);
  out.scale.set(rest.scale);
  const { turns, moves } = readyOf(data);
  const t = momentIn(data, seconds);
  for (let j = 0; j < names.length; j += 1) {
    const name = names[j] as string;
    const keys = turns.get(name);
    if (keys !== undefined) {
      sample(keys, t, 4, own);
      const r = j * 4;
      const [ax, ay, az, aw] = [
        rest.rotation[r] as number,
        rest.rotation[r + 1] as number,
        rest.rotation[r + 2] as number,
        rest.rotation[r + 3] as number,
      ];
      const [bx, by, bz, bw] = own;
      out.rotation[r] = aw * bx + ax * bw + ay * bz - az * by;
      out.rotation[r + 1] = aw * by - ax * bz + ay * bw + az * bx;
      out.rotation[r + 2] = aw * bz + ax * by - ay * bx + az * bw;
      out.rotation[r + 3] = aw * bw - ax * bx - ay * by - az * bz;
    }
    const step = moves.get(name);
    if (step !== undefined) {
      sample(step, t, 3, moved);
      for (let c = 0; c < 3; c += 1)
        out.translation[j * 3 + c] = (rest.translation[j * 3 + c] as number) + moved[c];
    }
  }
}

/** The animation a name means for a skeleton, where the project has one by that id made for it. */
export function handMadeFor(
  project: ProjectData,
  name: string,
  skeleton: (one: AnimationData) => boolean,
): AnimationData | null {
  const one = name === '' ? undefined : project.animations[name];
  return one !== undefined && skeleton(one) ? one : null;
}

/** No turn at all, for each of a person's bones and for as many as a skeleton has. */
export const noTurns = (count: number): Q[] => Array.from({ length: count }, (): Q => [0, 0, 0, 1]);

/** Each of a person's bones turned as one of the engine's motions has it at a moment, in degrees: a pose to begin from. */
export function motionTurns(name: string, seconds = 0): Record<string, Triple> | null {
  const motion = motionNamed(name);
  if (motion === undefined) return null;
  const row = new Float32Array(CHANNELS);
  sampleMotion(motion, seconds, row);
  const own = turnsOfRow(row);
  return Object.fromEntries(
    JOINTS.map((joint, j) => [
      joint,
      degreesFrom(own[j] as ArrayLike<number>).map(
        (one) => Math.round(one * 10) / 10 || 0,
      ) as Triple,
    ]),
  );
}

/** Keys a straight way between their neighbours already gives, taken out: within a tenth of a degree, or a millimetre. */
function thinned(keys: BoneKey[], near: number): BoneKey[] {
  if (keys.length <= 2) return keys;
  const kept: BoneKey[] = [keys[0] as BoneKey];
  for (let i = 1; i < keys.length - 1; i += 1) {
    const [before, here, after] = [
      kept.at(-1) as BoneKey,
      keys[i] as BoneKey,
      keys[i + 1] as BoneKey,
    ];
    const f = (here.at - before.at) / (after.at - before.at || 1);
    const straight = here.value.every(
      (v, k) =>
        Math.abs(
          v -
            ((before.value[k] as number) +
              ((after.value[k] as number) - (before.value[k] as number)) * f),
        ) <= near,
    );
    if (!straight) kept.push(here);
  }
  kept.push(keys.at(-1) as BoneKey);
  return kept;
}

/** A posture read again and again into keys of a person's bones, and of the root's move. */
function keyed(
  name: string,
  seconds: number,
  loop: boolean,
  step: number,
  read: (t: number, out: Placed) => void,
): AnimationData {
  const rig = ordinaryRig();
  const placed = createPlaced(createPose(JOINTS.length));
  const turns: BoneKey[][] = JOINTS.map(() => []);
  const moves: BoneKey[] = [];
  const count = Math.max(1, Math.round(seconds / step));
  for (let i = 0; i <= count; i += 1) {
    const at = Math.round(((i * seconds) / count) * 1000) / 1000;
    read(at, placed);
    JOINTS.forEach((_, j) => {
      const value = degreesFrom(placed.pose.rotation.subarray(j * 4, j * 4 + 4)).map(
        (v) => Math.round(v * 10) / 10 || 0,
      ) as Triple;
      (turns[j] as BoneKey[]).push({ at, value });
    });
    const [hx, hy, hz] = rig.at[0] as readonly number[] as [number, number, number];
    moves.push({
      at,
      value: [
        Math.round(((placed.pose.translation[0] as number) - hx) * 1000) / 1000 || 0,
        Math.round(((placed.pose.translation[1] as number) - hy) * 1000) / 1000 || 0,
        Math.round(((placed.pose.translation[2] as number) - hz) * 1000) / 1000 || 0,
      ],
    });
  }
  const bones: Record<string, BoneTrack> = {};
  JOINTS.forEach((joint, j) => {
    bones[joint] = { turn: thinned(turns[j] as BoneKey[], 0.1) };
  });
  const moved = thinned(moves, 0.001);
  if (moved.some((key) => key.value.some((v) => v !== 0)))
    bones['hips'] = { ...bones['hips'], move: moved };
  return { name, length: seconds, ...(loop ? { loop } : {}), skeleton: 'person', bones };
}

/** One of the engine's motions as an animation of keys, to change as one's own. Null where there is no such motion. */
export function animationOfMotion(
  motion: string,
  name: string,
  step = 1 / 15,
): AnimationData | null {
  const one = motionNamed(motion);
  if (one === undefined) return null;
  const rig = ordinaryRig();
  const row = new Float32Array(CHANNELS);
  return keyed(name, one.seconds, one.loop, step, (t, out) => {
    sampleMotion(one, t, row);
    applyRow(rig, row, out);
  });
}

/**
 * A clip out of a model whose skeleton is a person's, as an animation of a person's bones: what one skeleton did, done by
 * every other, and changed as one's own.
 */
export function animationOfClip(
  human: Human,
  clip: AnimationClip,
  name: string,
  step = 1 / 15,
): AnimationData {
  const rig = ordinaryRig();
  const pose = createPose(human.rest.rotation.length / 4);
  return keyed(name, Math.max(step, clip.durationSec), true, step, (t, out) => {
    pose.translation.set(human.rest.translation);
    pose.rotation.set(human.rest.rotation);
    pose.scale.set(human.rest.scale);
    sampleClip(clip, Math.min(t, clip.durationSec), pose);
    readHuman(human, pose, rig, out);
  });
}

/** The bones over the hips: what a layer for the upper body moves. */
export const UPPER: ReadonlySet<string> = new Set(
  JOINTS.filter(
    (name) => !/^(hips|left|right)/.test(name) || /(Shoulder|Arm|Hand|Fingers)$/.test(name),
  ),
);

/**
 * Whatever a name means for a person, read at a part of the way through it as turns and a move: an animation made here, or
 * one of the engine's motions, whose walk and run are what they are on ground as steep as `slope`. Answers whether the name meant either; `row` is room for a motion's posture.
 */
export function turnsOfName(
  project: ProjectData,
  rig: Rig,
  name: string,
  part: number,
  row: Row,
  turns: Q[],
  move: [number, number, number],
  slope = 0,
): boolean {
  const made = handMadeFor(project, name, (one) => one.skeleton === 'person');
  if (made !== null) {
    for (const turn of turns) turn.splice(0, 4, 0, 0, 0, 1);
    move.fill(0);
    turnsAt(made, part * made.length, JOINTS, turns, move);
    return true;
  }
  const motion = motionNamed(name);
  if (motion === undefined) return false;
  sampleMotion(motion, part * motion.seconds, row);
  const gait = gaitOf(motion);
  if (gait !== undefined) ontoSlope(gait, part, slope, row);
  turnsOfRow(row).forEach((q, j) => (turns[j] as Q).splice(0, 4, ...q));
  move.splice(0, 3, ...rootOfRow(rig, row));
  return true;
}

/** `amount` of the way from each turn of `into` to the same of `from`, for the bones `only` names, or all. */
export function mixTurns(
  into: Q[],
  from: readonly Q[],
  amount: number,
  only?: ReadonlySet<string>,
): void {
  JOINTS.forEach((name, j) => {
    if (only !== undefined && !only.has(name)) return;
    const a = into[j] as Q;
    const b = from[j] as Q;
    let dot = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
    const sign = dot < 0 ? -1 : 1;
    dot *= sign;
    const angle = Math.acos(Math.min(1, dot));
    const s = Math.sin(angle);
    const [wa, wb] =
      s < 1e-6
        ? [1 - amount, amount]
        : [Math.sin((1 - amount) * angle) / s, Math.sin(amount * angle) / s];
    for (let k = 0; k < 4; k += 1) a[k] = a[k] * wa + b[k] * wb * sign;
    const length = Math.hypot(...a) || 1;
    for (let k = 0; k < 4; k += 1) a[k] = a[k] / length;
  });
}

/** How long whatever a name means for a person lasts, in seconds: an animation made here or a motion; 1 for anything else. */
export function lengthOfName(project: ProjectData, name: string): number {
  const made = handMadeFor(project, name, (one) => one.skeleton === 'person');
  return made?.length ?? motionNamed(name)?.seconds ?? 1;
}

/** How far one morph target goes at a moment, by its keys: as the first or last past either end, or eased between two. */
export function morphAt(
  keys: readonly { at: number; value: number; ease?: Ease }[],
  t: number,
): number {
  const [first] = keys;
  if (first === undefined) return 0;
  let i = 0;
  while (i < keys.length - 1 && (keys[i + 1] as { at: number }).at <= t) i += 1;
  const here = keys[i] as { at: number; value: number; ease?: Ease };
  const next = keys[i + 1];
  if (t <= first.at) return first.value;
  if (next === undefined) return here.value;
  const span = next.at - here.at;
  return (
    here.value + (next.value - here.value) * eased(span <= 0 ? 1 : (t - here.at) / span, here.ease)
  );
}

/** A model's `morphs` field read: `smile=0.5, blink=1` as each name and how far it goes. Kept for each text read. */
const saidMorphs = new Map<string, ReadonlyMap<string, number>>();
export function morphsSaid(text: string): ReadonlyMap<string, number> {
  const known = saidMorphs.get(text);
  if (known !== undefined) return known;
  const made = new Map<string, number>();
  for (const part of text.split(/[,;]/)) {
    const [name, value] = part.split('=').map((one) => one.trim());
    const amount = Number(value);
    if (name !== undefined && name !== '' && Number.isFinite(amount)) made.set(name, amount);
  }
  if (saidMorphs.size > 200) saidMorphs.clear();
  saidMorphs.set(text, made);
  return made;
}
