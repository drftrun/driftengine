/**
 * Joints put into anybody's skeleton that keep their skin its size: a wrist that is turned over, a shoulder that is lifted, an elbow and a knee that are folded.
 *
 * A vertex that two joints share goes to the sum of two turns, which is smaller than either: at a hundred and thirty degrees less than half. A wrist is
 * wrung, a shoulder goes thin and an elbow is a hose with a kink. The remedy is as old as skinning: joints between the two that go part of the way, and the skin given to
 * those that are next to each other. It is done by hand for one character at a time, and most skeletons that are bought, scanned or made by a generator
 * come without. This does it for any of them, from where the joints are.
 *
 * - A forearm is wound along its length: not at all at the elbow, half in its middle, and as far as the hand at the wrist.
 * - An upper arm and a thigh are swung at their top and not turned, and turned more and more farther down.
 * - Where two bones meet there is one between them that goes half of the way.
 *
 * **Every joint there was keeps its place in the list**, so clips, limits and what a game says of a joint by its number are as they were. The new ones come after, and
 * `follows` says what each goes along with: `JointFollowers`, after everything that turns a joint. Done once, when a character is loaded or as it is packed.
 *
 * What it gives up is a muscle that swells and a fold in a sleeve. What would make it wrong is a skeleton that has such joints already, whose skin is shared among
 * those and stays as it is.
 */
import type { Joint, JointFollow } from '@driftengine/drft';

import type { PersonJoints } from './alive/standing.ts';
import { jointOf, places, standIn } from './alive/standing.ts';
import { inFrame } from './alive/threes.ts';
import { bindPose } from './bindPose.ts';
import type { Weighted } from './checkSkin.ts';
import type { Pose } from './pose.ts';
import { createPose } from './pose.ts';

/** A skin with its helpers. */
export interface Helped<M> {
  readonly joints: readonly Joint[];
  readonly inverseBind: Float32Array;
  /** The pose it is bound in, with those there were as they were. */
  readonly rest: Pose;
  /** What each of the new ones goes along with, for `JointFollowers`, and to be kept beside the skin. */
  readonly follows: readonly JointFollow[];
  /** The meshes, held by them as well. Everything but what holds a vertex is the very data that was given. */
  readonly meshes: readonly M[];
}

/** Less of a vertex than this is not worth a joint. */
const LITTLE = 1e-3;
/** How far along a forearm it begins to be wound and ends to be, and how far along an upper arm and a thigh they turn with their bone, of 1. */
const WINDS = [0.06, 0.94] as const;
const TURNS = [0.04, 0.6] as const;

type Skinned = Weighted & { readonly positions: ArrayLike<number> };
/** One vertex: how much of it each joint holds. */
type Held = Map<number, number>;

/** `skin` is the skeleton as it was bound, and `person` which joint is which. The meshes are placed in it as it was bound. */
export function helperJoints<M extends Skinned>(
  skin: { readonly joints: readonly Joint[]; readonly inverseBind: Float32Array },
  person: PersonJoints,
  meshes: readonly M[],
): Helped<M> {
  const { joints, inverseBind } = skin;
  const bound = bindPose(joints, inverseBind);
  standIn(joints, bound);
  const at = places.slice(0, joints.length * 3);
  const more: {
    readonly joint: Joint;
    readonly like: number;
    readonly isOwn: boolean;
    readonly follow: Omit<JointFollow, 'joint'>;
  }[] = [];
  /** A new joint where another is: hung beside it, or from it. */
  const add = (
    like: number,
    called: string,
    isOwn: boolean,
    follow: Omit<JointFollow, 'joint'>,
  ): number => {
    const parent = isOwn ? like : (joints[like] as Joint).parent;
    more.push({
      joint: { name: `${(joints[like] as Joint).name}.${called}`, parent },
      like,
      isOwn,
      follow,
    });
    return joints.length + more.length - 1;
  };
  const axis = (from: number, to: number, told: number): readonly [number, number, number] => {
    const way = [0, 1, 2].map((c) => (at[to * 3 + c] as number) - (at[from * 3 + c] as number)) as [
      number,
      number,
      number,
    ];
    const long = Math.hypot(...way) || 1;
    return [...inFrame(told, way[0] / long, way[1] / long, way[2] / long)] as [
      number,
      number,
      number,
    ];
  };

  const vertices = meshes.map((mesh) => read(mesh));
  const holds = (a: number, b?: number): boolean =>
    vertices.some((all) =>
      all.some(
        (held) => (held.get(a) ?? 0) > LITTLE && (b === undefined || (held.get(b) ?? 0) > LITTLE),
      ),
    );

  for (const side of [person.left, person.right]) {
    const [upper, fore, hand, thigh, shin] = [
      side.upperArm,
      side.forearm,
      side.hand,
      side.thigh,
      side.shin,
    ].map((ref) => jointOf(joints, ref)) as [number, number, number, number, number];
    /* The bends first, since what they take is taken from both sides of them. */
    for (const [above, below] of [
      [upper, fore],
      [thigh, shin],
    ] as const) {
      if ((joints[below] as Joint).parent !== above || !holds(above, below)) continue;
      const half = add(below, 'half', false, { of: below, share: 0.5 });
      each(vertices, (held) => between(held, [above], below, half));
    }
    for (const [root, end] of [
      [upper, fore],
      [thigh, shin],
    ] as const) {
      if (!holds(root)) continue;
      const about = axis(root, end, root);
      /* Whatever holds the skin round a shoulder that is no part of the arm: its collar bone, the chest, the other side of a collar. */
      const mine = under(joints, root);
      const others = joints.flatMap((_, j) => (mine.has(j) ? [] : [j]));
      if (others.some((j) => holds(root, j))) {
        const half = add(root, 'half', false, { of: root, share: 0.5, turn: 'swing', axis: about });
        each(vertices, (held) => between(held, others, root, half));
      }
      const swung = add(root, 'swung', true, { of: root, share: 1, turn: 'swing', axis: about });
      /* Half way between that and the bone: with half of what that has undone. */
      const half = add(root, 'wound', true, { of: swung, in: root, share: 0.5 });
      each(vertices, (held, place) =>
        winds(held, root, swung, half, root, part(alongOf(at, root, end, place), TURNS)),
      );
    }
    if (holds(fore)) {
      const about = axis(fore, hand, hand);
      const told = { of: hand, in: fore, turn: 'twist', axis: about } as const;
      const half = add(fore, 'wound', true, { ...told, share: 0.5 });
      const whole = add(fore, 'turned', true, { ...told, share: 1 });
      each(vertices, (held, place) =>
        winds(held, fore, fore, half, whole, part(alongOf(at, fore, hand, place), WINDS)),
      );
    }
  }

  const n = joints.length + more.length;
  const bind = new Float32Array(n * 16);
  bind.set(inverseBind.subarray(0, joints.length * 16));
  const rest = createPose(n);
  for (const key of ['translation', 'rotation', 'scale'] as const) rest[key].set(bound[key]);
  more.forEach(({ like, isOwn }, i) => {
    const j = joints.length + i;
    bind.copyWithin(j * 16, like * 16, like * 16 + 16);
    /* One that hangs from what it is like is where that is, and one beside it is as that hangs. */
    if (isOwn) return;
    rest.translation.copyWithin(j * 3, like * 3, like * 3 + 3);
    rest.rotation.copyWithin(j * 4, like * 4, like * 4 + 4);
    rest.scale.copyWithin(j * 3, like * 3, like * 3 + 3);
  });
  return {
    joints: [...joints, ...more.map(({ joint }) => joint)],
    inverseBind: bind,
    rest,
    follows: more.map(({ follow }, i) => ({ joint: joints.length + i, ...follow })),
    meshes: meshes.map((mesh, m) => written(mesh, vertices[m] as readonly Vertex[])),
  };
}

type Vertex = Held & { place?: readonly [number, number, number] };

function read({ positions, joints, weights, joints2, weights2 }: Skinned): Vertex[] {
  if (joints === undefined || weights === undefined)
    throw new Error('helperJoints: a mesh of it is held by no joint, so there is nothing to help');
  return Array.from({ length: weights.length / 4 }, (_, v) => {
    const held: Vertex = new Map<number, number>();
    for (const [js, ws] of [
      [joints, weights],
      [joints2, weights2],
    ] as const)
      for (let k = v * 4; k < v * 4 + 4; k += 1) {
        const w = ws?.[k] ?? 0;
        if (w > 0) held.set(js?.[k] ?? 0, (held.get(js?.[k] ?? 0) ?? 0) + w);
      }
    held.place = [0, 1, 2].map((c) => positions[v * 3 + c] ?? 0) as [number, number, number];
    return held;
  });
}
/** A mesh held by as many joints a vertex as it was: four, or eight where it has them. */
function written<M extends Skinned>(mesh: M, all: readonly Vertex[]): M {
  const lanes = mesh.joints2 === undefined ? 4 : 8;
  const joints = new Float32Array(all.length * 4);
  const weights = new Float32Array(all.length * 4);
  const joints2 = new Float32Array(lanes === 8 ? all.length * 4 : 0);
  const weights2 = new Float32Array(lanes === 8 ? all.length * 4 : 0);
  all.forEach((held, v) => {
    const most = [...held]
      .filter(([, w]) => w > 0)
      .sort((a, b) => b[1] - a[1])
      .slice(0, lanes);
    const sum = most.reduce((s, [, w]) => s + w, 0) || 1;
    most.forEach(([j, w], k) => {
      const [js, ws] = k < 4 ? [joints, weights] : [joints2, weights2];
      js[v * 4 + (k % 4)] = j;
      ws[v * 4 + (k % 4)] = w / sum;
    });
  });
  return { ...mesh, joints, weights, ...(lanes === 8 ? { joints2, weights2 } : {}) };
}

const each = (
  all: readonly (readonly Vertex[])[],
  does: (held: Held, place: readonly [number, number, number]) => void,
): void => {
  for (const mesh of all) for (const held of mesh) does(held, held.place ?? [0, 0, 0]);
};
const gives = (held: Held, joint: number, much: number): void => {
  if (much > LITTLE) held.set(joint, much);
  else held.delete(joint);
};
/** What two sides of a bend share given to the one between them: all of it where they have half each, and none where either has it alone. */
function between(held: Held, above: readonly number[], below: number, half: number): void {
  const b = held.get(below) ?? 0;
  const a = above.reduce((sum, j) => sum + (held.get(j) ?? 0), 0);
  if (a <= LITTLE || b <= LITTLE) return;
  const t = b / (a + b);
  for (const j of above)
    if (held.has(j))
      gives(held, j, ((held.get(j) as number) / a) * (a + b) * Math.max(0, 1 - 2 * t));
  gives(held, below, (a + b) * Math.max(0, 2 * t - 1));
  gives(held, half, (a + b) * (1 - Math.abs(2 * t - 1)));
}
/** What one joint holds given to three that go round its bone more and more, by how far along that it is: none of the way, half, and all of it. */
function winds(
  held: Held,
  joint: number,
  none: number,
  half: number,
  whole: number,
  t: number,
): void {
  const all = held.get(joint) ?? 0;
  if (all <= 0) return;
  held.delete(joint);
  gives(held, none, all * Math.max(0, 1 - 2 * t));
  gives(held, half, all * (1 - Math.abs(2 * t - 1)));
  gives(held, whole, all * Math.max(0, 2 * t - 1));
}
/** How far along the bone from one joint to another a place is, of 1. */
function alongOf(
  at: ArrayLike<number>,
  from: number,
  to: number,
  place: readonly [number, number, number],
): number {
  let on = 0;
  let long = 0;
  for (let c = 0; c < 3; c += 1) {
    const bone = (at[to * 3 + c] as number) - (at[from * 3 + c] as number);
    on += bone * ((place[c] as number) - (at[from * 3 + c] as number));
    long += bone * bone;
  }
  return long < 1e-12 ? 0 : on / long;
}
const part = (t: number, [from, to]: readonly [number, number]): number =>
  Math.max(0, Math.min(1, (t - from) / (to - from)));
function under(joints: readonly Joint[], top: number): Set<number> {
  const out = new Set([top]);
  joints.forEach(({ parent }, j) => {
    if (out.has(parent)) out.add(j);
  });
  return out;
}
