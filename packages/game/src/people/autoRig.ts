/**
 * A person's skeleton for a model of somebody that has none, and how much each of its corners follows each bone.
 *
 * The model stands upright, facing +z, as glTF and most tools save a character. The joints of the engine's own person are
 * laid in its bounds at its height; each arm is laid along where the mesh's arm really goes, so a model with its arms out
 * and one with its arms down are both fitted; each foot is put over the lowest corners on its side. A corner follows the
 * nearest bones, more the nearer it is, and never one of the other side of the body.
 *
 * What it gives up: a model lying down, on all fours or facing elsewhere is fitted wrongly; fingers are one bone a hand;
 * and weights by distance bend a sleeve less cleanly than weights painted by hand. The skeleton bears the person's names,
 * so every motion of the engine and every animation made for people is done by the model at once.
 */
import type { DrftSkin, MeshData } from '@driftengine/drft';
import { JOINTS, PARENT, makeRig } from './rig.ts';

type V = [number, number, number];

const index = (name: string): number => (JOINTS as readonly string[]).indexOf(name);
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const size = (a: V): number => Math.hypot(a[0], a[1], a[2]);

/** How far a point is from a segment. */
function toSegment(p: V, a: V, b: V): number {
  const ab = sub(b, a);
  const length = ab[0] * ab[0] + ab[1] * ab[1] + ab[2] * ab[2];
  const t =
    length <= 0
      ? 0
      : Math.max(
          0,
          Math.min(
            1,
            ((p[0] - a[0]) * ab[0] + (p[1] - a[1]) * ab[1] + (p[2] - a[2]) * ab[2]) / length,
          ),
        );
  return size(sub(p, add(a, ab, t)));
}

/** Each corner of every mesh, as points. */
function* corners(meshes: readonly MeshData[]): Generator<V> {
  for (const mesh of meshes)
    for (let i = 0; i < mesh.positions.length; i += 3)
      yield [
        mesh.positions[i] as number,
        mesh.positions[i + 1] as number,
        mesh.positions[i + 2] as number,
      ];
}

/** Where each of a person's joints goes in this model. */
export function placeJoints(meshes: readonly MeshData[]): V[] | null {
  const low: V = [Infinity, Infinity, Infinity];
  const high: V = [-Infinity, -Infinity, -Infinity];
  for (const p of corners(meshes))
    for (let k = 0; k < 3; k += 1) {
      low[k] = Math.min(low[k] as number, p[k] as number);
      high[k] = Math.max(high[k] as number, p[k] as number);
    }
  const height = high[1] - low[1];
  if (!(height > 0)) return null;
  const middle: V = [(low[0] + high[0]) / 2, low[1], (low[2] + high[2]) / 2];
  const rig = makeRig({ height, shoulders: 1, hips: 1, legs: 1, arms: 1, head: 1 });
  const at: V[] = rig.at.map((p) => add(middle, [p[0] as number, p[1] as number, p[2] as number]));
  const part = (name: string): V => at[index(name)] as V;
  for (const [side, s] of [
    ['left', 1],
    ['right', -1],
  ] as const) {
    /* The arm: from the top of it to the corner of the mesh furthest from it, out past the shoulder and above the hips. */
    const top = part(`${side}UpperArm`);
    const lengths = [
      size(sub(part(`${side}LowerArm`), top)),
      size(sub(part(`${side}Hand`), part(`${side}LowerArm`))),
      size(sub(part(`${side}Fingers`), part(`${side}Hand`))),
    ] as const;
    const whole = lengths[0] + lengths[1] + lengths[2];
    let tip: V | null = null;
    let far = 0;
    /* An arm hangs outside the thigh, and nothing but the leg is near the knee's height: outside the widest the leg is
       there is arm, or the air. */
    let out = 0;
    for (const p of corners(meshes))
      if (p[1] > low[1] + height * 0.2 && p[1] < low[1] + height * 0.33)
        out = Math.max(out, s * (p[0] - middle[0]));
    for (const p of corners(meshes)) {
      if (s * (p[0] - middle[0]) <= out || p[1] < low[1] + height * 0.3) continue;
      const d = size(sub(p, top));
      if (d > far && d < whole * 1.6) {
        far = d;
        tip = p;
      }
    }
    if (tip !== null && far > whole * 0.25) {
      const way = sub(tip, top).map((v) => v / far) as V;
      /* The fingertips are the furthest corner, past the last joint: the bones are shared out as a person's are. */
      const scale = (far * 0.92) / whole;
      at[index(`${side}LowerArm`)] = add(top, way, lengths[0] * scale);
      at[index(`${side}Hand`)] = add(top, way, (lengths[0] + lengths[1]) * scale);
      at[index(`${side}Fingers`)] = add(top, way, whole * scale);
    }
    /* The foot: over the lowest corners on its side, and the knee half way up to the hip. */
    let count = 0;
    const sole: V = [0, 0, 0];
    for (const p of corners(meshes))
      if (p[1] < low[1] + height * 0.06 && s * (p[0] - middle[0]) > 0) {
        sole[0] += p[0];
        sole[2] += p[2];
        count += 1;
      }
    if (count > 0) {
      const [x, z] = [sole[0] / count, sole[2] / count];
      const hip = part(`${side}UpperLeg`);
      for (const name of ['Foot', 'Toe'] as const) {
        const one = part(`${side}${name}`);
        const was = part(`${side}Foot`);
        at[index(`${side}${name}`)] = [x + (one[0] - was[0]), one[1], z + (one[2] - was[2])];
      }
      const foot = part(`${side}Foot`);
      at[index(`${side}LowerLeg`)] = [
        (hip[0] + foot[0]) / 2,
        part(`${side}LowerLeg`)[1],
        (hip[2] + foot[2]) / 2,
      ];
    }
  }
  return at;
}

/** A point of a skeleton being made: its name, the one it hangs from (-1 for none), and where it is in the model. */
export interface Mark {
  readonly name: string;
  readonly parent: number;
  readonly at: readonly [number, number, number];
}

/** A person's skeleton laid in a model, as marks somebody can move and add to before it is bound. Null where it has no height. */
export function personMarks(meshes: readonly MeshData[]): Mark[] | null {
  const at = placeJoints(meshes);
  return at === null
    ? null
    : JOINTS.map((name, j) => ({ name, parent: PARENT[j] as number, at: at[j] as V }));
}

/** The segment each bone covers: from its joint to its child's, or on from the joint where it has none. */
function bonesOf(marks: readonly Mark[], height: number): (readonly [V, V])[] {
  const at = (j: number): V => (marks[j] as Mark).at as V;
  const named = (name: string): number => marks.findIndex((one) => one.name === name);
  return marks.map(({ name, parent }, j) => {
    const child = marks.findIndex((one) => one.parent === j && !/(Upper|Shoulder)/.test(one.name));
    const to = child >= 0 ? child : marks.findIndex((one) => one.parent === j);
    const here = at(j);
    if (name === 'head') return [here, add(here, [0, height * 0.13, 0])];
    if (name === 'hips' && named('spine') >= 0)
      return [add(here, [0, -height * 0.06, 0]), at(named('spine'))];
    if (to >= 0) return [here, at(to)];
    if (parent < 0) return [here, here];
    return [here, add(here, sub(here, at(parent)), 0.5)];
  });
}
const sideOf = (name: string): number =>
  name.startsWith('left') ? 1 : name.startsWith('right') ? -1 : 0;

/**
 * The model's meshes with every corner bound to the bones nearest it, and the skeleton: a person's, standing where the
 * model stands. Null where the model has no height to fit one to.
 */
export function autoRig(
  meshes: readonly MeshData[],
  given?: readonly Mark[],
): { readonly meshes: MeshData[]; readonly skin: DrftSkin } | null {
  const marks = given ?? personMarks(meshes);
  if (marks === null || marks.length === 0) return null;
  /* Parents first, as a skeleton has to be: a mark hangs from one before it. */
  if (marks.some((one, j) => one.parent >= j)) return null;
  let low = Infinity;
  let high = -Infinity;
  for (const p of corners(meshes)) {
    low = Math.min(low, p[1]);
    high = Math.max(high, p[1]);
  }
  const height = high - low;
  const bones = bonesOf(marks, height);
  const hips = marks.find((one) => one.name === 'hips') ?? (marks[0] as Mark);
  const middle = hips.at[0];
  const sides = marks.map((one) => sideOf(one.name));
  const soft = height * 0.01;
  const near = new Float64Array(marks.length);
  const weighted = meshes.map((mesh): MeshData => {
    const count = mesh.positions.length / 3;
    const joints = new Float32Array(count * 4);
    const weights = new Float32Array(count * 4);
    for (let v = 0; v < count; v += 1) {
      const p: V = [
        mesh.positions[v * 3] as number,
        mesh.positions[v * 3 + 1] as number,
        mesh.positions[v * 3 + 2] as number,
      ];
      const side = Math.abs(p[0] - middle) < height * 0.015 ? 0 : Math.sign(p[0] - middle);
      for (let j = 0; j < marks.length; j += 1) {
        const [a, b] = bones[j] as readonly [V, V];
        near[j] = side !== 0 && sides[j] === -side ? Infinity : toSegment(p, a, b);
      }
      /* The three nearest, each by the inverse fourth power of how far it is: a corner follows its own bone, and is
         shared only where two meet. */
      let total = 0;
      for (let k = 0; k < 3; k += 1) {
        let best = -1;
        for (let j = 0; j < marks.length; j += 1)
          if (near[j] !== Infinity && (best < 0 || (near[j] as number) < (near[best] as number)))
            best = j;
        if (best < 0) break;
        const w = 1 / ((near[best] as number) + soft) ** 4;
        joints[v * 4 + k] = best;
        weights[v * 4 + k] = w;
        total += w;
        near[best] = Infinity;
      }
      for (let k = 0; k < 4; k += 1)
        weights[v * 4 + k] = (weights[v * 4 + k] as number) / (total || 1);
    }
    return { ...mesh, joints, weights };
  });
  const inverseBind = new Float32Array(marks.length * 16);
  marks.forEach(({ at: p }, j) => {
    inverseBind.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -p[0], -p[1], -p[2], 1], j * 16);
  });
  return {
    meshes: weighted,
    skin: { joints: marks.map(({ name, parent }) => ({ name, parent })), inverseBind },
  };
}
