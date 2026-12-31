/** Two who have to do with each other, for every two bodies of a plan: `pairs` in it. And both of them in one picture. */
import { fitPair } from '@driftengine/animation';
import type { PairFitted, PairHold, PairLand, PairSide } from '@driftengine/animation';
import type { AnimationClip, MeshData } from '@driftengine/drft';
import { createPose, sampleHeld } from '@driftengine/animation';
import { EMPTY } from '../model/steps.ts';
import type { Model } from '../model/step.ts';
import { Refusal } from '../task.ts';
import type { Body } from './body.ts';
import type { MadeClip, Wanted } from './make.ts';

/** A pair as a plan asks for it. */
export interface WantedPair {
  readonly one: Wanted;
  readonly two: Wanted;
  /** Where the second stands as it begins: to the first's left, ahead of them, and how far turned to the left, in metres and degrees. */
  readonly place: readonly [number, number, number];
  readonly holds?: readonly PairHold[];
  /** Blows of one that land on the other: with what, and when. */
  readonly lands?: readonly PairLand[];
  readonly ease?: number;
  /** How heavy each is beside the other. */
  readonly weights?: readonly [number, number];
  /** Which body does which part, by name. Every two of them, both ways about, where left out. */
  readonly who?: readonly (readonly [string, string])[];
}

export function fittedPair(
  name: string,
  wanted: WantedPair,
  bodies: readonly [Body, Body],
  clips: readonly [MadeClip, MadeClip],
): PairFitted & { readonly wrong: readonly string[] } {
  const sides = bodies.map((body, i): PairSide => {
    if (body.touch === null)
      throw new Refusal(`${body.file} has no body on its skeleton, so nobody can hold it`);
    return {
      clip: (clips[i] as MadeClip).clip,
      skeleton: body.touch.skeleton,
      rest: body.rest,
      person: body.person,
      touch: body.touch,
      limits: body.limits,
      drawn: body.model.meshes.filter(
        (mesh, m): mesh is MeshData =>
          'joints' in mesh &&
          mesh.joints !== undefined &&
          !/hair|eye|lash|brow|teeth|mouth|tongue|beard/i.test(
            body.model.materials?.[m]?.name ?? '',
          ),
      ),
      weight: wanted.weights?.[i] ?? 1,
    };
  }) as [PairSide, PairSide];
  const [left, ahead, turned] = wanted.place;
  const fitted = fitPair(...sides, {
    place: [left, ahead, (turned * Math.PI) / 180],
    ...(wanted.holds === undefined ? {} : { holds: wanted.holds }),
    ...(wanted.lands === undefined ? {} : { lands: wanted.lands }),
    ...(wanted.ease === undefined ? {} : { ease: wanted.ease }),
    rate: clips[0].notes.rate,
  });
  const joints = bodies.map(({ person, joints: all }): ArmNames => {
    const named = (ref: number | string): string =>
      typeof ref === 'string' ? ref : (all[ref]?.name ?? '');
    const arm = ({ hand, forearm }: Body['person']['left']) => ({
      hand: named(hand),
      forearm: named(forearm),
    });
    return { left: arm(person.left), right: arm(person.right) };
  }) as [ArmNames, ArmNames];
  return { ...fitted, wrong: pairFaults(name, wanted, fitted, joints) };
}

/** What the joints of somebody's arms are called, which is what they are let by with. */
type ArmNames = Readonly<
  Record<'left' | 'right', { readonly hand: string; readonly forearm: string }>
>;
/** A hand is off what it holds by more than this, or an arm in whom it holds, before anybody is told, in metres. */
const OFF = 0.03;
/** And a leg, which leans on another's as their trunks do: those are let into each other by three and a half centimetres. */
const LEG = 0.045;
const WHO = ['first', 'second'] as const;

/** What is wrong with two who were fitted, in sentences. What is meant so is let by with the `except` of whose it is, by the joint that is named. */
export function pairFaults(
  name: string,
  { holds = [], lands = [], one, two }: Pick<WantedPair, 'holds' | 'lands' | 'one' | 'two'>,
  {
    off,
    landed = [],
    inside,
    legs,
    after,
  }: Pick<PairFitted, 'off' | 'inside' | 'legs' | 'after'> & Partial<Pick<PairFitted, 'landed'>>,
  joints: readonly [ArmNames, ArmNames],
): string[] {
  const isMeant = (by: 0 | 1, joint: string): boolean =>
    ((by === 0 ? one : two).except ?? []).includes(joint);
  const wrong = off.flatMap((far, i) => {
    const hold = holds[i];
    return far > OFF && hold !== undefined
      ? [
          `${name}: the ${hold.hand} hand of the ${WHO[hold.by]} is ${Math.round(far * 1000)} mm from the ${String(hold.on)} it holds`,
        ]
      : [];
  });
  landed.forEach((far, i) => {
    const land = lands[i];
    if (land === undefined || isMeant(land.by, String(land.joint))) return;
    const blow = `the "${String(land.joint)}" of the ${WHO[land.by]} at ${land.at.toFixed(2)} s`;
    if (Number.isNaN(far))
      wrong.push(`${name}: ${blow} lands on nobody as it was recorded, and is left as it is`);
    else if (far > OFF)
      wrong.push(`${name}: ${blow} is ${Math.round(far * 1000)} mm from where it landed`);
  });
  /* A hand that arrived says nothing of its arm. */
  inside.forEach(({ hand, arm }, i) => {
    const hold = holds[i];
    if (hold === undefined) return;
    const own = joints[hold.by][hold.hand];
    const [deep, what] = [
      [arm, 'forearm'],
      [hand, 'hand'],
    ]
      .filter(([, part]) => !isMeant(hold.by, own[part as 'forearm' | 'hand']))
      .sort(([a], [b]) => (b as number) - (a as number))[0] ?? [0, ''];
    if ((deep as number) > OFF)
      wrong.push(
        `${name}: the ${hold.hand} ${what} of the ${WHO[hold.by]} is ${Math.round((deep as number) * 1000)} mm in whom it holds`,
      );
  });
  for (const { by, leg, after: deep, joint, when } of legs)
    if (deep > LEG && !isMeant(by, joint))
      wrong.push(
        `${name}: the ${leg} leg of the ${WHO[by]} is ${Math.round(deep * 1000)} mm in the ${WHO[1 - by]} at ${when.toFixed(2)} s, by its "${joint}"`,
      );
  if (after > 0.06) wrong.push(`${name}: they are ${Math.round(after * 1000)} mm in each other`);
  return wrong;
}

/** Somebody as they stand at a second of a clip, with no bones in them any more. */
export function posed(
  { model, touch, rest }: Body,
  clip: AnimationClip,
  seconds: number,
  place: readonly [number, number, number],
  aside: number,
): MeshData[] {
  const { skeleton } = touch!;
  const pose = createPose(skeleton.joints.length);
  pose.translation.set(rest.translation);
  pose.rotation.set(rest.rotation);
  pose.scale.set(rest.scale);
  sampleHeld(clip, seconds, pose);
  skeleton.applyPose(pose);
  const { palette } = skeleton;
  const [c, s] = [Math.cos(place[2]), Math.sin(place[2])];
  return model.meshes.flatMap((mesh) => {
    if (!('positions' in mesh)) return [];
    const { positions, normals, joints, weights } = mesh;
    if (joints === undefined || weights === undefined) return [];
    const [at, out] = [new Float32Array(positions.length), new Float32Array(normals.length)];
    for (let v = 0; v < positions.length / 3; v += 1) {
      const [p, n] = [
        [0, 0, 0],
        [0, 0, 0],
      ];
      for (let q = 0; q < 4; q += 1) {
        const w = weights[v * 4 + q]!;
        if (w === 0) continue;
        const m = joints[v * 4 + q]! * 16;
        for (let r = 0; r < 3; r += 1) {
          p[r]! +=
            w *
            (palette[m + r]! * positions[v * 3]! +
              palette[m + 4 + r]! * positions[v * 3 + 1]! +
              palette[m + 8 + r]! * positions[v * 3 + 2]! +
              palette[m + 12 + r]!);
          n[r]! +=
            w *
            (palette[m + r]! * normals[v * 3]! +
              palette[m + 4 + r]! * normals[v * 3 + 1]! +
              palette[m + 8 + r]! * normals[v * 3 + 2]!);
        }
      }
      at.set(
        [c * p[0]! + s * p[2]! + place[0] + aside, p[1]!, c * p[2]! - s * p[0]! + place[1]],
        v * 3,
      );
      out.set([c * n[0]! + s * n[2]!, n[1]!, c * n[2]! - s * n[0]!], v * 3);
    }
    const {
      joints: _,
      weights: __,
      joints2: ___,
      weights2: ____,
      morphTargets: _____,
      morphTargetCount: ______,
      morphNames: _______,
      morphNormals: ________,
      tangents: _________,
      ...rest2
    } = mesh;
    return [{ ...rest2, positions: at, normals: out }];
  });
}

/** How far each two are turned to be seen, in radians. */
const ASIDE = 1.2;

/** Both of them at so many moments, side by side, as one model that stands still. */
export function pairModel(
  bodies: readonly [Body, Body],
  clips: readonly [AnimationClip, AnimationClip],
  place: readonly [number, number, number],
  moments = 4,
): Model {
  const turned: readonly [number, number, number] = [
    place[0],
    place[1],
    (place[2] * Math.PI) / 180,
  ];
  const meshes = Array.from({ length: moments }, (_, i) => {
    const at = (clips[0].durationSec * i) / Math.max(1, moments - 1);
    const aside = -(i - (moments - 1) / 2) * 1.35;
    return [
      ...posed(bodies[0], clips[0], at, [0, 0, 0], aside),
      ...posed(bodies[1], clips[1], at, turned, aside),
    ];
  }).flat();
  /* Each two seen from their side, or whoever stands nearer hides what they do. */
  const [c, s] = [Math.cos(ASIDE), Math.sin(ASIDE)];
  for (const [i, mesh] of meshes.entries()) {
    const of = Math.floor(i / (meshes.length / moments));
    const [x, z] = [-(of - (moments - 1) / 2) * 1.35, place[1] / 2];
    for (const [values, dx, dz] of [
      [mesh.positions, x, z],
      [mesh.normals, 0, 0],
    ] as const)
      for (let v = 0; v < values.length; v += 3) {
        const [a, b] = [values[v]! - dx, values[v + 2]! - dz];
        values[v] = c * a + s * b + dx;
        values[v + 2] = c * b - s * a;
      }
  }
  return { ...EMPTY, meshes };
}
