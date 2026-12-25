/**
 * Two people, one tall and one a child, doing what a few poses say: a wave, sitting down, a kick, a walk.
 *
 * DriftAnimator makes each movement once for each body, out of the same poses, and it is played as any clip is. With the switch
 * on it is done the way recorded people did it: the recordings are fetched then, and not before. What a body could not do of it is
 * said under the picture. With the other switch they turn from side to side as they do it, kept alive as they are drawn: a body
 * that breathes and stirs, feet that stand until they have to step, arms that come after, and a head that goes on looking at whoever
 * watches.
 */
import {
  Crowd,
  makeMovement,
  movementClip,
  openRecordings,
  personRig,
} from '@driftengine/animator';
import type { MovementAsked, Part, PersonRig } from '@driftengine/animator';
import {
  AwakeHead,
  LimbWeight,
  QuietBody,
  Skeleton,
  SteadyFeet,
  createPose,
  sampleClip,
} from '@driftengine/animation';
import type { AnimationClip, PersonJoints, SideJoints } from '@driftengine/animation';
import { MeshBuilder, computeLightMatrix, createEnvironment, srgbColor } from '@driftengine/core';
import type { Vec3 } from '@driftengine/core';
import { createReadout } from '../common/readout';
import { controls, flag, openStage } from '../common/stage';
import people from '@driftengine/animator/recordings/karate.people?url';

const CLEAR = srgbColor(0.6, 0.64, 0.7);
const stage = await openStage({
  directionalShadows: true,
  outputTransform: 'aces',
  sceneSamples: 4,
});
const { renderer, camera } = stage;

// #region rig
/** Somebody as they were built: each joint's name, what it hangs from and where it is, the left side as the right. */
const MIDDLE: [Part | 'spine', string, Vec3][] = [
  ['hips', '', [0, 0.92, 0]],
  ['spine', 'hips', [0, 1.04, 0]],
  ['chest', 'spine', [0, 1.2, 0]],
  ['neck', 'chest', [0, 1.42, -0.01]],
  ['head', 'neck', [0, 1.52, 0.01]],
];
const SIDE: [string, string, Vec3][] = [
  ['clavicle', 'chest', [0.03, 1.38, 0]],
  ['upperArm', 'clavicle', [0.18, 1.36, 0]],
  ['forearm', 'upperArm', [0.25, 1.1, 0]],
  ['hand', 'forearm', [0.3, 0.86, 0.02]],
  ['knuckle', 'hand', [0.31, 0.78, 0.03]],
  ['thigh', 'hips', [0.09, 0.88, 0]],
  ['shin', 'thigh', [0.1, 0.47, 0]],
  ['foot', 'shin', [0.11, 0.08, -0.03]],
  ['toe', 'foot', [0.12, 0.025, 0.1]],
];

function person(size: number): PersonRig {
  const all = [
    ...MIDDLE,
    ...(['L', 'R'] as const).flatMap((side) =>
      SIDE.map(([name, up, [x, y, z]]): [string, string, Vec3] => [
        `${name}.${side}`,
        up === 'chest' || up === 'hips' ? up : `${up}.${side}`,
        [side === 'L' ? x : -x, y, z],
      ]),
    ),
  ];
  const names = all.map(([name]) => name);
  return personRig({
    joints: all.map(([name, up]) => ({ name, parent: names.indexOf(up) })),
    at: all.flatMap(([, , at]) => at.map((x) => x * size)),
    /* Every joint here is called what it is, but for the spine, which is nobody's part. */
    part: Object.fromEntries(names.map((name, j) => [name, j])) as Record<Part, number>,
  });
}
// #endregion

// #region poses
/** What each movement is, for whoever does it: metres are for legs of 0.8 and carried to any others. */
const GUARD = {
  hips: [0, 0.83, 0],
  pelvis: [-35, 4, 0],
  chest: [-28, 12, 0],
  leftHand: { at: [0.05, 1.3, 0.4], elbow: [0.5, -1, 0], palm: 20, grip: 1 },
  rightHand: { at: [-0.08, 1.28, 0.2], elbow: [-0.5, -1, -0.2], palm: 20, grip: 1 },
  leftFoot: { at: [0.1, 0.27], turn: -8, heel: 4 },
  rightFoot: { at: [-0.12, -0.2], turn: -50, heel: 20, knee: [-0.7, 0, 0.7] },
} as const;
const MOVEMENTS: Record<string, Pick<MovementAsked, 'poses' | 'loop' | 'landing'>> = {
  wave: {
    poses: [
      { at: 0, pose: {} },
      {
        at: 20,
        pose: {
          chest: [0, -2, -4],
          rightHand: { at: [-0.4, 1.6, 0.18], elbow: [-1, -0.4, 0], grip: 0 },
        },
      },
      { at: 32, pose: { rightHand: { at: [-0.28, 1.64, 0.2] } } },
      { at: 44, pose: { rightHand: { at: [-0.46, 1.58, 0.18] } } },
      { at: 56, pose: { rightHand: { at: [-0.28, 1.64, 0.2] } } },
      { at: 90, pose: { chest: [0, 0, 0], rightHand: { fromShoulder: [0.07, -0.5, 0.06] } } },
    ],
  },
  sit: {
    poses: [
      { at: 0, pose: {} },
      { at: 24, pose: { hips: [0, 0.68, -0.2], pelvis: [0, 24, 0], chest: [0, 38, 0] } },
      { at: 48, pose: { hips: [0, 0.48, -0.38], pelvis: [0, -4, 0], chest: [0, 6, 0] } },
      { at: 100, pose: {} },
    ],
  },
  kick: {
    landing: { limb: 'foot', side: 'R', frame: 18 },
    poses: [
      { at: 0, pose: GUARD },
      {
        at: 10,
        pose: { hips: [0, 0.86, 0], rightFoot: { air: [-0.1, 0.7, 0.3], knee: [-0.1, 0.8, 1] } },
      },
      {
        at: 18,
        pose: {
          hips: [0, 0.86, 0.1],
          pelvis: [20, -18, 0],
          leftFoot: { turn: 20 },
          rightFoot: { air: [0, 1.02, 0.96], knee: [0, 0.7, 1], hang: -10 },
        },
      },
      { at: 22, pose: {} },
      { at: 60, pose: GUARD },
    ],
  },
};
// #endregion

const rigs = [person(1.04), person(0.66)];
const PLACES: Vec3[] = [
  [-0.55, 0, 0],
  [0.6, 0, 0.1],
];

/** A body of simple pieces, each bound to the joint it hangs from. */
function figureOf(
  rig: PersonRig,
  size: number,
  cloth: Vec3,
): ReturnType<typeof renderer.createMesh> {
  const skin: Vec3 = [0.8, 0.6, 0.46];
  const dark: Vec3 = [0.2, 0.22, 0.27];
  const at = (name: string): Vec3 => {
    const j = rig.joints.findIndex((one) => one.name === name);
    return [0, 1, 2].map((c) => rig.at[j * 3 + c] as number) as Vec3;
  };
  const body = new MeshBuilder();
  const set = (name: string): MeshBuilder =>
    body.setJoint(rig.joints.findIndex((one) => one.name === name));
  /** A limb as a row of balls, so that it needs no turning to lie along its bone. */
  const limb = (a: string, b: string, wide: number, color: Vec3): void => {
    const [from, to] = [at(a), at(b)];
    for (let i = 0; i <= 24; i += 1)
      set(a).addSphere(
        [0, 1, 2].map(
          (c) => (from[c] as number) + ((to[c] as number) - (from[c] as number)) * (i / 24),
        ) as Vec3,
        wide * size * (1 - 0.0075 * i),
        color,
        0,
        12,
        8,
      );
  };
  limb('hips', 'spine', 0.13, dark);
  limb('spine', 'chest', 0.125, cloth);
  limb('chest', 'neck', 0.135, cloth);
  limb('neck', 'head', 0.055, skin);
  const [hx, hy, hz] = at('head');
  set('head').addSphere([hx, hy + 0.11 * size, hz + 0.01], 0.115 * size, skin, 0, 18, 12);
  set('head').addSphere([hx, hy + 0.1 * size, hz + 0.125 * size], 0.018 * size, skin, 0, 8, 6);
  for (const s of ['L', 'R']) {
    limb(`clavicle.${s}`, `upperArm.${s}`, 0.065, cloth);
    limb(`upperArm.${s}`, `forearm.${s}`, 0.052, cloth);
    limb(`forearm.${s}`, `hand.${s}`, 0.04, skin);
    limb(`hand.${s}`, `knuckle.${s}`, 0.038, skin);
    limb(`thigh.${s}`, `shin.${s}`, 0.08, dark);
    limb(`shin.${s}`, `foot.${s}`, 0.055, dark);
    limb(`foot.${s}`, `toe.${s}`, 0.042, [0.35, 0.2, 0.16]);
  }
  return renderer.createMesh(body.build());
}

// #region parts
/** Which joint is which part, by name, for what keeps a body alive. */
const sideOf = (s: 'L' | 'R'): SideJoints => ({
  upperArm: `upperArm.${s}`,
  forearm: `forearm.${s}`,
  hand: `hand.${s}`,
  thigh: `thigh.${s}`,
  shin: `shin.${s}`,
  foot: `foot.${s}`,
  toe: `toe.${s}`,
});
const PARTS: PersonJoints = { neck: 'neck', head: 'head', left: sideOf('L'), right: sideOf('R') };
// #endregion

const actors = rigs.map((rig, i) => {
  const inverseBind = new Float32Array(rig.joints.length * 16);
  const bind = createPose(rig.joints.length);
  rig.joints.forEach(({ parent }, j) => {
    const at = [0, 1, 2].map((c) => rig.at[j * 3 + c] as number);
    inverseBind.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, ...at.map((x) => -x), 1], j * 16);
    bind.translation.set(
      at.map((x, c) => x - (parent < 0 ? 0 : (rig.at[parent * 3 + c] as number))),
      j * 3,
    );
  });
  const [x, , z] = PLACES[i] as Vec3;
  return {
    rig,
    skeleton: new Skeleton(rig.joints, inverseBind),
    /* Standing as they were built is what their feet are measured from. */
    quiet: new QuietBody(rig.joints, PARTS, bind, { seed: i }),
    feet: new SteadyFeet(rig.joints, PARTS, bind),
    weight: new LimbWeight(rig.joints, PARTS),
    head: new AwakeHead(rig.joints, PARTS, i),
    pose: bind,
    mesh: figureOf(rig, i === 0 ? 1.04 : 0.66, i === 0 ? [0.24, 0.42, 0.5] : [0.66, 0.34, 0.2]),
    model: new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, 0, z, 1]),
    clip: null as AnimationClip | null,
    crowd: null as Crowd | null,
  };
});

// #region make
/** Work one movement out for both of them, with the recordings or without. */
async function make(name: string, natural: boolean): Promise<string[]> {
  if (natural && actors.some((one) => one.crowd === null)) {
    const recordings = await openRecordings(await (await fetch(people)).arrayBuffer());
    for (const one of actors) one.crowd = new Crowd(recordings, one.rig);
  }
  const asked = MOVEMENTS[name] as (typeof MOVEMENTS)[string];
  const wrong: string[] = [];
  for (const one of actors) {
    const crowd = natural && one.crowd !== null ? one.crowd : undefined;
    const { movement, findings } = makeMovement({ ...asked, rig: one.rig, crowd });
    one.clip = movementClip(movement, name);
    wrong.push(...findings.map((found) => found.says));
  }
  return wrong;
}
// #endregion

let doing = flag('do', 'kick');
let natural = flag('people', 'off') === 'on';
let alive = flag('alive', 'off') === 'on';
let time = 0;
/** When the last picture was drawn. */
let drawn = 0;
let said = '';
async function again(): Promise<void> {
  said = 'WORKING IT OUT';
  const wrong = await make(doing, natural);
  said =
    wrong.length === 0
      ? natural
        ? 'AS PEOPLE DID IT'
        : 'THE POSES ALONE'
      : `${wrong.length} THINGS A BODY CANNOT DO`;
  for (const one of wrong) console.info(one);
  time = drawn = 0;
}
await again();
controls([
  {
    key: 'do',
    label: 'do',
    value: doing,
    options: Object.keys(MOVEMENTS).map((one) => ({ text: one, value: one })),
    change: (value) => {
      doing = value;
      void again();
    },
  },
  {
    key: 'people',
    label: 'recorded people',
    value: natural ? 'on' : 'off',
    options: ['off', 'on'].map((one) => ({ text: one, value: one })),
    change: (value) => {
      natural = value === 'on';
      void again();
    },
  },
  {
    key: 'alive',
    label: 'turned, and alive',
    value: alive ? 'on' : 'off',
    options: ['off', 'on'].map((one) => ({ text: one, value: one })),
    change: (value) => (alive = value === 'on'),
  },
]);

/** Turn a body to its left where it stands. */
function turn(model: Float32Array, by: number): void {
  model[0] = model[10] = Math.cos(by);
  model[8] = Math.sin(by);
  model[2] = -Math.sin(by);
}

const IDENTITY = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
const ground = renderer.createMesh(
  new MeshBuilder().addBox([0, -0.1, 0], [40, 0.1, 40], [0.42, 0.44, 0.46]).build(),
);
const env = createEnvironment({
  directionalDir: [0.5, 0.8, 0.5],
  directionalColor: [1.8, 1.7, 1.55],
  ambient: [0.34, 0.37, 0.43],
  ambientGround: [0.15, 0.14, 0.13],
});
const lightMatrix = new Float32Array(16);
env.lightViewProj = lightMatrix;
env.shadowStrength = 0.75;
env.shadowDepthSpan = computeLightMatrix(
  env.directionalDir,
  0,
  1,
  0,
  3,
  renderer.shadowMapSize,
  lightMatrix,
);
const readout = createReadout(renderer, 1);

// #region now
/* What is known of a body on a frame, made once: on its feet, of ordinary weight, and looking at whoever watches. */
const STANDS = { on: true, left: 0, told: null };
const STIRS = { amount: 1, worn: 0, stands: true, firm: 0 };
const WEIGHS = { amount: 1, loose: 0, firm: 0 };
const LOOKS = { awake: 1, follows: 1, to: camera.position };
// #endregion

stage.run({
  simulate(dt) {
    time += dt;
  },
  render() {
    camera.fovYDeg = 32;
    camera.position[0] = 2.9;
    camera.position[1] = 1.35;
    camera.position[2] = 2.6;
    camera.lookAt(0, 0.82, 0.25);
    // #region play
    /* Played as any clip is, with a rest before it begins again. */
    for (const { clip, pose, skeleton } of actors) {
      if (clip === null) continue;
      sampleClip(clip, Math.min(time % (clip.durationSec + 0.6), clip.durationSec - 1e-4), pose);
      skeleton.applyPose(pose);
    }
    // #endregion
    // #region alive
    /* The body goes where the game has it, and the pose is put right over it: what never stops, feet, limbs, the head. */
    const dt = time - drawn;
    drawn = time;
    for (const { pose, model, skeleton, quiet, feet, weight, head } of actors) {
      turn(model, alive ? Math.sin(time * 1.6) * 0.9 : 0);
      if (!alive) continue;
      quiet.step(pose, dt, STIRS);
      feet.step(pose, model, dt, STANDS);
      weight.step(pose, model, dt, WEIGHS);
      head.step(pose, model, dt, LOOKS);
      skeleton.applyPose(pose);
    }
    // #endregion
    renderer.beginShadowPass(lightMatrix, 'static');
    renderer.drawShadowCasters((sink) => {
      sink.mesh(ground, IDENTITY);
      for (const one of actors) sink.skinnedMesh(one.mesh, one.model, one.skeleton.palette);
    });
    renderer.endShadowPass();
    renderer.beginFrame(CLEAR);
    renderer.bindMeshPass(camera, env);
    renderer.drawMesh(ground, IDENTITY);
    for (const one of actors) {
      renderer.setSkinPalette(one.skeleton.palette);
      renderer.drawMesh(one.mesh, one.model);
    }
    renderer.setSkinPalette(null);
    readout.set(0, said);
    readout.draw(time);
    renderer.endFrame();
  },
});
