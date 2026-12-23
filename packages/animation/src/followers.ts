/**
 * Joints that go along with others: "half of the arm in the chest", worked out from a pose once everything that turns it has.
 *
 * What it cures is linear skinning, which adds up shapes and not turns. A pad weighted between an arm and a collar bone is half its size
 * when the two are 130 degrees apart, and a wrist turned right over is wrung to a ribbon. A joint that has gone half the way has
 * all of its size, and whatever is held by it alone keeps its own.
 *
 * After limits and reaching and before the skeleton is posed. One may follow another that follows, where it comes after it.
 */
import type { Joint, JointFollow } from '@driftengine/drft';
import { quat, vec3 } from 'gl-matrix';

import type { Pose } from './pose.ts';

/** One of them, with everything that can be worked out beforehand. */
interface Follower {
  readonly joint: number;
  readonly share: number;
  readonly kind: 'all' | 'twist' | 'swing';
  readonly axis: vec3;
  /** Down to the joint it is told in and down to the one it hangs from, from where the two part; and from the first of them to `of`. */
  readonly told: readonly number[];
  readonly hung: readonly number[];
  readonly down: readonly number[];
  /** Both at rest: what it goes along with undone, and its own turn in the joint it is told in. */
  readonly undone: quat;
  readonly rest: quat;
}

/**
 * What turns the joints of one skeleton that go along with others: `apply` after its limits are and before it is drawn. What a file says of them is
 * `DrftSkin.follows`, and one that says nothing needs none of this.
 */
export class JointFollowers {
  private readonly all: readonly Follower[];

  /** `rest` is the pose the skeleton was bound in. Throws where one follows what is not there, or a joint that is not below what it is told in. */
  constructor(joints: readonly Joint[], rest: Pose, follows: readonly JointFollow[]) {
    const name = (j: number): string => `"${joints[j]?.name ?? j}"`;
    const turn = (chain: readonly number[]): quat => {
      const q = quat.create();
      for (const j of chain) quat.multiply(q, q, read(rest.rotation, j));
      return q;
    };
    this.all = [...follows]
      .sort((a, b) => a.joint - b.joint)
      .map(({ joint, of, in: told, share = 0.5, turn: kind = 'all', axis }) => {
        const [mine, its] = [joints[joint], joints[of]];
        if (mine === undefined || its === undefined)
          throw new Error(
            `joint ${joint} follows joint ${of}, and this skeleton has ${joints.length}`,
          );
        const from = told ?? its.parent;
        /** Every joint from the top of the skeleton down to one. */
        const above = (to: number): number[] => {
          const out: number[] = [];
          for (let j = to; j >= 0; j = (joints[j] as Joint).parent) out.unshift(j);
          return out;
        };
        const [toOf, toIn, toMine] = [above(of), above(from), above(mine.parent)];
        if (toOf.includes(joint))
          throw new Error(`${name(joint)} follows ${name(of)}, which hangs from it`);
        if (of === from || (from >= 0 && !toOf.includes(from)))
          throw new Error(
            `${name(joint)} is told in ${name(from)}, and ${name(of)} is not below it`,
          );
        const parts = toIn.findIndex((j, i) => j !== toMine[i]);
        const same = parts < 0 ? toIn.length : parts;
        const [down, inIt, hung] = [toOf.slice(toIn.length), toIn.slice(same), toMine.slice(same)];
        if (kind !== 'all' && axis === undefined)
          throw new Error(
            `${name(joint)} follows a ${kind} of ${name(of)}, and is not told about what`,
          );
        const about = vec3.fromValues(axis?.[0] ?? 1, axis?.[1] ?? 0, axis?.[2] ?? 0);
        if (!(vec3.length(about) > 1e-9))
          throw new Error(`${name(joint)} follows a ${kind} about a direction with no length`);
        const bound = turn(down);
        /* The axis is told in `of`, and what is worked with is told in what both are told in. */
        vec3.transformQuat(about, vec3.normalize(about, about), bound);
        return {
          joint,
          share,
          kind,
          axis: about,
          down,
          told: inIt,
          hung,
          undone: quat.conjugate(quat.create(), bound),
          rest: chained(
            quat.conjugate(quat.create(), turn(inIt)),
            turn(hung),
            read(rest.rotation, joint),
          ),
        };
      });
  }

  /** Turn every follower as far as it goes, in place. Where they are and how large is left as it was. Allocates nothing. */
  apply(pose: Pose): void {
    const { rotation } = pose;
    for (let i = 0; i < this.all.length; i += 1) {
      const one = this.all[i] as Follower;
      /* How far it has turned from rest, in the joint it is told in. */
      along(rotation, one.down, GONE);
      quat.multiply(GONE, GONE, one.undone);
      if (GONE[3] < 0) quat.scale(GONE, GONE, -1);
      if (one.kind !== 'all') {
        const about = GONE[0] * one.axis[0] + GONE[1] * one.axis[1] + GONE[2] * one.axis[2];
        const size = Math.sqrt(about * about + GONE[3] * GONE[3]);
        if (size < 1e-9) quat.identity(TWIST);
        else {
          const k = about / size;
          quat.set(TWIST, one.axis[0] * k, one.axis[1] * k, one.axis[2] * k, GONE[3] / size);
        }
        if (one.kind === 'twist') quat.copy(GONE, TWIST);
        else quat.multiply(GONE, GONE, quat.conjugate(TWIST, TWIST));
      }
      part(GONE, one.share);
      quat.multiply(GONE, GONE, one.rest);
      along(rotation, one.told, HUNG);
      quat.multiply(GONE, HUNG, GONE);
      along(rotation, one.hung, HUNG);
      quat.multiply(GONE, quat.conjugate(HUNG, HUNG), GONE);
      quat.normalize(GONE, GONE);
      const at = one.joint * 4;
      for (let c = 0; c < 4; c += 1) rotation[at + c] = GONE[c] as number;
    }
  }
}

const chained = (...turns: quat[]): quat =>
  turns.reduce((a, b) => quat.multiply(quat.create(), a, b));
const read = (r: ArrayLike<number>, j: number): quat =>
  quat.fromValues(
    r[j * 4] as number,
    r[j * 4 + 1] as number,
    r[j * 4 + 2] as number,
    r[j * 4 + 3] as number,
  );

/** Every turn of a chain, one after another, into `out`. */
function along(r: Float32Array, chain: readonly number[], out: quat): void {
  quat.identity(out);
  for (let i = 0; i < chain.length; i += 1) {
    const at = (chain[i] as number) * 4;
    quat.set(ONE, r[at] as number, r[at + 1] as number, r[at + 2] as number, r[at + 3] as number);
    quat.multiply(out, out, ONE);
  }
}

/** So much of a turn, in place: told as its axis and its angle, so that a share over one or under nought is one too. */
function part(q: quat, share: number): void {
  const size = Math.sqrt(q[0] * q[0] + q[1] * q[1] + q[2] * q[2]);
  if (size < 1e-9) return;
  const half = Math.atan2(size, q[3]) * share;
  const k = Math.sin(half) / size;
  quat.set(q, q[0] * k, q[1] * k, q[2] * k, Math.cos(half));
}

/* Module scope, claimed once: a crowd is posed every frame. */
const GONE = quat.create();
const TWIST = quat.create();
const HUNG = quat.create();
const ONE = quat.create();
