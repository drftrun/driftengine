/** A body as one mesh: its layers cut into triangles, coloured, and tied to the joints that carry them. */
import type { HairLocks } from '@driftengine/hair';
import type { BodySolid, MeshData } from '@driftengine/drft';
import { linearColor } from '../runtime/math.ts';
import { bodyOf, eyesOf } from './body.ts';
import { distanceTo, surfaceOf } from './field.ts';
import { JOINTS, indexOf, makeRig } from './rig.ts';
import type { Rig } from './rig.ts';
import type { Look } from './look.ts';
import type { Drape } from './drape.ts';
import { supportOf } from './support.ts';
import type { ZoneRun } from './zones.ts';

/** What it takes to draw somebody's hair hair by hair, in the space their body stands in. */
export interface Comb {
  readonly locks: HairLocks;
  /** The brows, the lashes and a beard, which stay what they are. */
  readonly brows: MeshData | null;
  /** The middle of their skull and how far its skin is from there. */
  readonly skull: readonly [x: number, y: number, z: number, reach: number];
  /** What a hair of theirs is coloured, in light. */
  readonly color: readonly [number, number, number];
}

/** A person that was made: where their joints are, and their mesh, held by them. */
export interface Figure {
  readonly rig: Rig;
  readonly mesh: MeshData;
  /** Which of its triangles are skin, which are shirt: see `zones.ts`. */
  readonly zones: readonly ZoneRun[];
  /** Them as something solid, where that was asked for. */
  readonly solid?: BodySolid;
  /** What hangs of a coat or a skirt of theirs, where it is of some cloth: see `Look.hangs`. */
  readonly drape?: Drape;
  /** What a real person has and a simple one has not (`real/figure.ts`). */
  readonly real?: {
    /** Every joint of theirs: the ones everybody has, then their fingers' ends, their eyes, their lids and their hair. */
    readonly names: readonly string[];
    readonly inverseBind: Float32Array;
    /** Cards of strands, to be drawn with the picture of them. */
    readonly hair: MeshData | null;
    /** What casts their shadow: the lightest of them, a little inside the rest. */
    readonly shade: MeshData;
    /** What their hair is grown from, where that was asked for and they have any. */
    readonly comb?: Comb;
    /** What their face does, where that was asked for: which point of the shared body each corner of `mesh` is, and how far each of the head's goes, a shape at a time (`real/does.ts`). */
    readonly does?: {
      readonly pointOf: readonly number[];
      readonly first: number;
      readonly moves: readonly Float32Array[];
      readonly points: Float32Array;
      readonly mouth: MeshData;
    };
  };
}

const LEFT_LEG = [indexOf('leftUpperLeg'), indexOf('leftLowerLeg'), indexOf('leftFoot')];
const RIGHT_LEG = [indexOf('rightUpperLeg'), indexOf('rightLowerLeg'), indexOf('rightFoot')];

/** The joints of somebody who looks so: what their figure is built on, and what a body that falls limp is built from. */
export function rigOfLook(look: Look): Rig {
  return makeRig({
    height: look.height,
    shoulders: look.shoulders * (1.04 - look.figure * 0.1),
    hips: 0.94 + look.figure * 0.16,
    legs: look.legs,
    arms: look.arms,
    head: look.head,
  });
}

/** Make a person who looks so, out of nothing: half a second of arithmetic, so make them before they are needed. */
export function figureOf(look: Look): Figure {
  const rig = rigOfLook(look);
  const body = bodyOf(rig, look);
  const { unit } = rig;
  const positions: number[] = [];
  const normals: number[] = [];
  const colors: number[] = [];
  const roughness: number[] = [];
  const joints: number[] = [];
  const weights: number[] = [];
  const indices: number[] = [];
  const zones: ZoneRun[] = [];
  const cloth = body.layers.filter((layer) => layer.covers === true);
  const near = new Float32Array(JOINTS.length);
  const paint: [number, number, number] = [0, 0, 0];

  /** Which joints carry a point: the nearest parts of the body, and more of them where two are as near. */
  const tie = (x: number, y: number, z: number): void => {
    near.fill(Infinity);
    for (const part of body.parts) {
      const d = distanceTo(part, x, y, z);
      if (d < (near[part.joint] as number)) near[part.joint] = d;
    }
    /* What is on one leg's side of the middle is that leg's, or the inside of a thigh follows the other one half the
       way. Where the two meet, under the body, it is still both of theirs. */
    const under = Math.max(0, Math.min(1, (body.crotch - y) / (0.03 * unit)));
    const aside = Math.max(0, Math.min(1, Math.abs(x) / (0.012 * unit)));
    if (under * aside > 0)
      for (const j of x > 0 ? RIGHT_LEG : LEFT_LEG)
        near[j] = (near[j] as number) + 0.12 * unit * under * aside;
    const order = [...near.keys()]
      .sort((a, b) => (near[a] as number) - (near[b] as number))
      .slice(0, 4);
    const least = near[order[0] as number] as number;
    const soft = unit * ((order[0] as number) <= indexOf('chest') ? 0.026 : 0.014);
    const shares = order.map((j) => Math.exp(-((near[j] as number) - least) / soft));
    const sum = shares.reduce((a, b) => a + b, 0);
    order.forEach((j, i) => {
      joints.push(j);
      weights.push((shares[i] as number) / sum);
    });
  };

  for (const layer of body.layers) {
    const made = surfaceOf(layer.field, layer.low, layer.high, layer.cell, body.focus, layer.shade);
    const first = positions.length / 3;
    const count = made.positions.length / 3;
    const hidden = new Uint8Array(count);
    const from = indices.length;
    for (let i = 0; i < count; i += 1) {
      const x = made.positions[i * 3] as number;
      const y = made.positions[i * 3 + 1] as number;
      const z = made.positions[i * 3 + 2] as number;
      if (layer.skin === true) {
        body.focus(x, y, z, unit * 0.01);
        hidden[i] = cloth.some((one) => one.field(x, y, z) < -0.0032 * unit) ? 1 : 0;
      }
      linearColor(typeof layer.color === 'string' ? layer.color : layer.color(x, y, z), paint);
      colors.push(...paint);
      roughness.push(layer.roughness);
      if (layer.joint === undefined) tie(x, y, z);
      else {
        joints.push(indexOf(layer.joint), 0, 0, 0);
        weights.push(1, 0, 0, 0);
      }
    }
    for (const one of made.positions) positions.push(one);
    for (const one of made.normals) normals.push(one);
    for (let i = 0; i < made.indices.length; i += 3) {
      const [a, b, c] = [
        made.indices[i] as number,
        made.indices[i + 1] as number,
        made.indices[i + 2] as number,
      ];
      if (hidden[a] === 1 && hidden[b] === 1 && hidden[c] === 1) continue;
      indices.push(first + a, first + b, first + c);
    }
    zones.push({ zone: layer.zone, from, count: indices.length - from });
  }

  const eyes = eyesOf(rig);
  const seeing = indices.length;
  const [across, round] = [10, 14];
  const ring: readonly (readonly [number, string])[] = [
    [0.27, '#0c0c10'],
    [0.64, look.eyes],
    [Math.PI, '#d9d5cd'],
  ];
  for (const at of eyes.at) {
    const first = positions.length / 3;
    /* Circles round the way it looks, so that the pupil and the iris are round whatever size they are. */
    const steps = [0, 0.27, 0.2701, 0.64, 0.6401, 0.9, 1.25, 1.7, 2.3, Math.PI];
    for (const angle of steps) {
      linearColor((ring.find(([to]) => angle <= to) ?? ring[2])?.[1], paint);
      for (let i = 0; i <= round; i += 1) {
        const turn = (i / round) * Math.PI * 2;
        const n = [
          Math.sin(angle) * Math.cos(turn),
          Math.sin(angle) * Math.sin(turn),
          Math.cos(angle),
        ] as const;
        positions.push(
          at[0] + n[0] * eyes.radius,
          at[1] + n[1] * eyes.radius,
          at[2] + n[2] * eyes.radius,
        );
        normals.push(...n);
        colors.push(...paint);
        roughness.push(0.12);
        joints.push(indexOf('head'), 0, 0, 0);
        weights.push(1, 0, 0, 0);
      }
    }
    for (let s = 0; s < across - 1; s += 1)
      for (let i = 0; i < round; i += 1) {
        const a = first + s * (round + 1) + i;
        const b = a + round + 1;
        indices.push(a, b, a + 1, a + 1, b, b + 1);
      }
  }

  zones.push({ zone: 'eyes', from: seeing, count: indices.length - seeing });
  const mesh = {
    positions: new Float32Array(positions),
    normals: new Float32Array(normals),
    colors: new Float32Array(colors),
    emissive: new Float32Array(positions.length / 3),
    roughness: new Float32Array(roughness),
    joints: new Float32Array(joints),
    weights: new Float32Array(weights),
    indices: new Uint32Array(indices),
  };
  return { rig: { ...rig, support: supportOf(mesh, rig.at) }, zones, mesh };
}
