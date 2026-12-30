/**
 * `--limits body.json`: how far a model's joints go, told beside it for a file whose author said nothing of them, and every clip in it held
 * to that before anything is written.
 *
 * A clip that goes where no joint does stops the bake with the clip, the joint, the frame and by how much. That is the default because the
 * other way was tried: a line that says "shoulder past its end" is not read, and ships.
 *
 * With `solid` the model is made solid as well, dressed as it is, and a hand that is inside of it, or is said to rest on it and is in the air, stops the
 * bake the same way; `mend` puts them right instead, and what it could not is what is refused.
 */
import { readFileSync } from 'node:fs';

import {
  BodyTouch,
  JointFollowers,
  JointLimits,
  Skeleton,
  bakeSolid,
  bindPose,
  checkClip,
  checkSkin,
  checkTouch,
  freeAxes,
  helperJoints,
  personHands,
  personLimits,
  refuseClips,
  settleClip,
} from '@driftengine/animation';
import type { PersonJoints, TouchLimb } from '@driftengine/animation';
import { jointRules, refuseMixed } from '@driftengine/assets';
import type { AnimationClip, ClipRest, DrftSkin, MeshData } from '@driftengine/drft';

/** What the file says. Everything in it may be left out, and joints are told by name. */
export interface BodyRules {
  /** Which joint of the skeleton is which part of a person: their limits are then worked out from where the joints are. */
  readonly person?: PersonJoints;
  /**
   * Put joints into it that keep its skin its size where a wrist is turned over, a shoulder lifted and an elbow folded: see `helperJoints`. Needs `person`. A
   * skeleton that has such joints already has no use for them.
   */
  readonly helpers?: boolean;
  /** A limit a joint, over what a person has: a `JointLimit` without its joint, or null for a joint that is free. */
  readonly limits?: Readonly<Record<string, unknown>>;
  /** Whom a joint follows, as `drift_follows` says it. */
  readonly follows?: Readonly<Record<string, unknown>>;
  /** Meshes that are rigid, by their place in the file. */
  readonly rigid?: readonly number[];
  /** Joints that are past on purpose in a clip, by its name: an arm that is broken in it. */
  readonly free?: Readonly<Record<string, readonly string[]>>;
  /** How many degrees are let by, and for how many frames. 2 and 3 where absent. */
  readonly slack?: number;
  readonly frames?: number;
  /** What is made of a clip that is past: the bake stops, or it says so and goes on. */
  readonly check?: 'refuse' | 'report';
  /** What of it is solid: all of its meshes, or these by their place in the file, which is how hair is left out. */
  readonly solid?:
    | true
    | {
        readonly meshes?: readonly number[];
        readonly cell?: number;
        readonly parts?: readonly string[];
      };
  /** Its hands, for a skeleton that `person` does not say them of, or over what it says. Joints by name, as `TouchLimb` has them. */
  readonly hands?: Readonly<Record<string, TouchLimb>>;
  /** What rests on it, by the name of a clip: which of its hands, on which joints' parts, from when to when. */
  readonly rests?: Readonly<
    Record<
      string,
      readonly {
        readonly hand: string;
        readonly on: readonly string[];
        readonly from: number;
        readonly to: number;
        readonly fingers?: readonly [number, number, number];
      }[]
    >
  >;
  /** How far its flesh and its clothes give, in metres, and how deep is wrong. 0.006 and 0.014 where absent. */
  readonly gives?: number;
  readonly deep?: number;
  /** Put hands that are in it out of it, and those that are said to rest on it on it, before anything is refused. */
  readonly mend?: boolean;
  /** Say what of a mesh is shrunk under this by its skinning, of 1. Nothing is where absent. */
  readonly shrink?: number;
}

export const readRules = (file: string): BodyRules =>
  JSON.parse(readFileSync(file, 'utf8')) as BodyRules;

/** A model's skins and clips with what the rules say of them, after every clip has been looked at. Throws where one is refused. */
export function withRules(
  skins: readonly DrftSkin[],
  clips: readonly AnimationClip[],
  meshes: readonly MeshData[],
  rules: BodyRules | undefined,
  warn: (line: string) => void,
): {
  readonly skins: readonly DrftSkin[];
  readonly clips: readonly AnimationClip[];
  readonly meshes: readonly MeshData[];
} {
  if (rules?.helpers === true) {
    const helped = withHelpers(skins, meshes, rules);
    skins = helped.skins;
    meshes = helped.meshes;
  }
  let moving = clips;
  const held = skins.map((skin) => {
    const { joints } = skin;
    const rest = bindPose(joints, skin.inverseBind);
    const at = (name: string): number => {
      const j = joints.findIndex((one) => one.name === name);
      if (j < 0) throw new Error(`--limits: no joint is called "${name}"`);
      return j;
    };
    const person = rules?.person === undefined ? [] : personLimits(joints, rest, rules.person);
    const said = Object.entries(rules?.limits ?? {});
    const over = new Set(said.map(([name]) => at(name)));
    for (const name of Object.keys(rules?.follows ?? {})) at(name);
    const own = jointRules(joints, (j) => {
      const { name } = joints[j] as (typeof joints)[number];
      return { drift_limit: rules?.limits?.[name], drift_follows: rules?.follows?.[name] };
    });
    const known = new Map((skin.limits ?? []).map((one) => [one.joint, one] as const));
    for (const one of person) known.set(one.joint, one);
    for (const j of over) known.delete(j);
    for (const one of own.limits ?? []) known.set(one.joint, one);
    const limits = [...known.values()].sort((a, b) => a.joint - b.joint);
    /* What the rules say of the joints there were, and what those that were put in go along with. */
    const follows =
      own.follows === undefined || rules?.helpers !== true
        ? (own.follows ?? skin.follows)
        : [...own.follows, ...(skin.follows ?? [])];
    for (const mesh of rules?.rigid ?? []) {
      const one = meshes[mesh];
      if (one === undefined)
        throw new Error(`--limits: mesh ${mesh} is rigid, and there are ${meshes.length}`);
      refuseMixed(
        one,
        joints.map(({ name }) => name),
        `mesh ${mesh}`,
      );
    }
    const kept = new JointLimits(joints, rest, limits, 'report');
    const checked = { rest, slack: rules?.slack ?? 2, frames: rules?.frames ?? 3 };
    let solid = skin.solid;
    let hands: BodyTouch | null = null;
    if (rules?.solid !== undefined) {
      const { meshes: which, cell, parts } = rules.solid === true ? {} : rules.solid;
      solid = bakeSolid(
        meshes.filter(
          (mesh, i) => mesh.joints !== undefined && (which === undefined || which.includes(i)),
        ),
        {
          cell,
          parents: joints.map(({ parent }) => parent),
          parts: parts?.map(at),
          names: joints.map(({ name }) => name),
        },
      );
      const limbs: Record<string, TouchLimb> = {
        ...(rules.person === undefined ? {} : personHands(joints, rest, rules.person)),
        ...rules.hands,
      };
      const limited = new JointLimits(joints, rest, limits, 'hard');
      hands = new BodyTouch(new Skeleton(joints, skin.inverseBind), solid, limbs, {
        limits: limited,
        gives: rules.gives,
      });
    }
    if (hands !== null) {
      const touch = hands;
      const looked = { ...checked, deep: rules?.deep };
      moving = moving.map((clip) => {
        const said = rules?.rests?.[clip.name];
        const told =
          said === undefined ? clip : { ...clip, rests: said.map((one) => restOf(one, touch, at)) };
        return rules?.mend === true ? settleClip(told, touch, looked) : told;
      });
    }
    const found = moving.flatMap((clip) => [
      ...(limits.length === 0
        ? []
        : checkClip(clip, kept, { ...checked, except: rules?.free?.[clip.name] ?? [] })),
      ...(hands === null ? [] : checkTouch(clip, hands, { ...checked, deep: rules?.deep })),
    ]);
    /* A model that says its own limits and is baked without a file of them is told of, and not stopped for what its author never asked. */
    if (rules !== undefined && rules.check !== 'report') refuseClips(found);
    for (const { says } of found) warn(`  not what this body does: ${says}`);
    /* A limit that leaves one way free is a slip of whoever wrote it, and nothing else says so. A joint with none may be meant. */
    const limited = new Set(limits.map(({ joint }) => joint));
    for (const { joint, says } of freeAxes(joints, limits))
      if (limited.has(joint)) warn(`  nobody limited it: ${says}`);
    if (rules?.shrink !== undefined) {
      const skeleton = new Skeleton(joints, skin.inverseBind);
      const followers = new JointFollowers(joints, rest, follows ?? []);
      meshes.forEach((mesh, i) => {
        const [worst, ...others] = checkSkin(mesh, skeleton, rest, moving, {
          followers,
          under: rules.shrink,
        });
        if (worst === undefined) return;
        const by = worst.held.map(([name, w]) => `${name} ${Math.round(w * 100)}%`).join(', ');
        warn(
          `  shrunk: mesh ${i} to ${worst.least.toFixed(2)} in "${worst.clip}" at ${worst.seconds.toFixed(2)} s, where it is held by ${by}; ${others.length} more sets of weights under ${rules.shrink}`,
        );
      });
    }
    return {
      ...skin,
      ...(limits.length === 0 ? {} : { limits }),
      ...(follows === undefined ? {} : { follows }),
      ...(solid === undefined ? {} : { solid }),
    };
  });
  return { skins: held, clips: moving, meshes };
}

/** A model whose one skin has its helper joints, and its meshes held by them. */
function withHelpers(
  skins: readonly DrftSkin[],
  meshes: readonly MeshData[],
  { person }: BodyRules,
): { readonly skins: readonly DrftSkin[]; readonly meshes: readonly MeshData[] } {
  const [skin, ...others] = skins;
  if (person === undefined)
    throw new Error(
      '--limits: `helpers` needs `person`, which says what joint is which part of one',
    );
  if (skin === undefined || others.length > 0)
    throw new Error(
      `--limits: \`helpers\` is for a model of one skin, and this has ${skins.length}`,
    );
  const skinned = meshes.filter((mesh) => mesh.joints !== undefined);
  const helped = helperJoints(skin, person, skinned);
  let next = 0;
  return {
    skins: [
      {
        ...skin,
        joints: helped.joints,
        inverseBind: helped.inverseBind,
        follows: [...(skin.follows ?? []), ...helped.follows],
      },
    ],
    meshes: meshes.map((mesh) =>
      mesh.joints === undefined ? mesh : (helped.meshes[next++] as MeshData),
    ),
  };
}

type SaidRest = NonNullable<BodyRules['rests']>[string][number];
function restOf(
  { hand, on, ...rest }: SaidRest,
  touch: BodyTouch,
  at: (name: string) => number,
): ClipRest {
  if (!touch.names.includes(hand))
    throw new Error(
      `--limits: "${hand}" is said to rest, and its hands are ${touch.names.join(' and ') || 'not said'}`,
    );
  return { ...rest, joint: touch.jointsOf(hand)[2], on: on.map(at) };
}
