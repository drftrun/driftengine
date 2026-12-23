/**
 * One person, and everything that is done to a body: they stand with their hands on their hips, walk, and reach for a ball; they are knocked down and get up
 * again; an arm of theirs hangs, or comes off.
 *
 * `CharacterBody` runs all of it in the one order that works. The game says what they do and what reaches where, and their joints go only as far as
 * joints do, their hands stay out of them, and whatever is loose is the world's until they take it back.
 */
import {
  BodyTouch,
  CharacterBody,
  JointLimits,
  Skeleton,
  createPose,
  cutSkin,
  personHands,
} from '@driftengine/animation';
import type { Lying } from '@driftengine/animation';
import {
  BODY_STATIC,
  DollStates,
  MeshBuilder,
  PhysicsWorld,
  boxShape,
  computeLightMatrix,
  createEnvironment,
  ragdollFromBones,
  srgbColor,
} from '@driftengine/core';
import type { MeshHandle } from '@driftengine/core';
import {
  JOINTS,
  PARENT,
  PERSON_PARTS,
  SKELETON_JOINTS,
  createPlaced,
  figureOf,
  limitsOfRig,
  personLook,
  playMotion,
  restOfRig,
  solidOf,
} from '@driftengine/game';
import { createReadout } from '../common/readout';
import { controls, flag, openStage } from '../common/stage';

const CLEAR = srgbColor(0.6, 0.64, 0.7);
const stage = await openStage({
  directionalShadows: true,
  outputTransform: 'aces',
  sceneSamples: 4,
});
const { renderer, camera } = stage;
const at = (joint: (typeof JOINTS)[number]): number => JOINTS.indexOf(joint);

// #region person
/** Somebody made out of nothing, and how far each of their joints goes, worked out from where the joints are. */
const figure = figureOf(personLook({ topColor: '#2f6f73', bottomsColor: '#2b2d36' }));
const { rig, mesh } = figure;
const rest = restOfRig(rig);
const skeleton = new Skeleton(SKELETON_JOINTS, rig.inverseBind);
const limits = new JointLimits(SKELETON_JOINTS, rest, limitsOfRig(rig), 'hard');
// #endregion

// #region world
const world = new PhysicsWorld({ allowSleep: false });
world.addBody({ type: BODY_STATIC, shape: boxShape(20, 0.5, 20), y: -0.5, friction: 0.8 });
/** Their ragdoll, built from the same joints and kept to the same limits, and which of its joints gave. */
skeleton.applyPose(rest);
const doll = ragdollFromBones(world, PARENT, skeleton.world, {
  density: 985,
  limits: limitsOfRig(rig),
});
const states = new DollStates(doll);
// #endregion

// #region body
const hands = personHands(SKELETON_JOINTS, rest, PERSON_PARTS);
const body = new CharacterBody(skeleton, {
  rest,
  limits,
  doll,
  states,
  /* Solid, dressed as they are: a second of work, once. */
  touch: new BodyTouch(skeleton, solidOf(figure), hands, { limits }),
  limbs: { right: { ...hands.right, pole: [-1, -0.6, -0.6] } },
});
// #endregion

// #region pieces
/** The skin cut where the arm comes off, on the same skeleton, and what closes the cut. */
const cut = cutSkin(mesh, PARENT, at('leftUpperArm'));
cut.caps?.colors.set(cut.caps.colors.map((_, i) => [0.72, 0.66, 0.58][i % 3] ?? 0));
const whole = [renderer.createMesh(mesh)];
const inTwo = [cut.mesh, ...(cut.caps === null ? [] : [cut.caps])].map((one) =>
  renderer.createMesh(one),
);
// #endregion

type Does = 'stand' | 'walk' | 'reach';
type Happens = 'nothing' | 'knocked down' | 'an arm hangs' | 'an arm comes off';
let does = flag('do', 'stand') as Does;
let happens = flag('happens', 'nothing') as Happens;
let isNew = true;

/** Where they stand, and which way they look. */
const stands = { x: 0, z: 0, yaw: 0 };
const model = new Float32Array(16);
function place(): void {
  const [c, s] = [Math.cos(stands.yaw), Math.sin(stands.yaw)];
  model.set([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, stands.x, 0, stands.z, 1]);
}
place();

// #region events
/** What happens to them, once: the world is told, and the body does the rest. */
let lies = 0;
/** How long they have been getting up, and how long it takes them. */
let rose = Infinity;
const UP_IN = 1.5;
function strike(): void {
  isNew = false;
  if (happens === 'knocked down') {
    /* From the front, on top of however they were moving, so that they land on their back. */
    const hard = does === 'walk' ? -3.2 : -2;
    body.fall(world, { push: [hard * Math.sin(stands.yaw), 0.5, hard * Math.cos(stands.yaw)] });
    lies = 2.4;
  }
  states.set(world, at('leftUpperArm'), happens === 'an arm comes off' ? 'severed' : 'whole');
  states.set(world, at('leftLowerArm'), happens === 'an arm hangs' ? 'broken' : 'whole');
  if (happens === 'an arm hangs') body.loosen(world, 'leftUpperArm');
  if (happens === 'nothing') body.rise(0.6);
}
const lying: Lying = { x: 0, y: 0, z: 0, yaw: 0, faceUp: false };
function getUp(): void {
  /* Stood where they lie and as they will look, and brought up from there: how they lie is remembered in the world. */
  body.lies('head', lying);
  stands.x = lying.x;
  stands.z = lying.z;
  stands.yaw = lying.yaw;
  place();
  /* From how they lie into the motion that gets somebody up off their back, which is under way by the time it is all theirs. */
  body.rise(0.45);
  rose = 0;
}
// #endregion

controls([
  {
    key: 'do',
    label: 'they',
    value: does,
    options: ['stand', 'walk', 'reach'].map((one) => ({ text: one, value: one })),
    change: (value) => {
      does = value as Does;
    },
  },
  {
    key: 'happens',
    label: 'and then',
    value: happens,
    options: ['nothing', 'knocked down', 'an arm hangs', 'an arm comes off'].map((one) => ({
      text: one,
      value: one,
    })),
    change: (value) => {
      happens = value as Happens;
      isNew = true;
    },
  },
]);

const placed = createPlaced(createPose(JOINTS.length));
const ball: [number, number, number] = [0, 1.3, 0.5];
const TICK = 1 / 60;
let time = 0;
let shown = 0;

// #region frame
/** What they are animated into this frame, what of them reaches and what rests, and then all of it shown. */
function pose(now: number, dt: number): void {
  const isRising = rose < UP_IN;
  if (isRising) playMotion(rig, 'rise', ((rose += dt) / UP_IN) * 0.75, placed);
  else playMotion(rig, does === 'walk' ? 'walk' : 'stand', now, placed);
  body.pose.translation.set(placed.pose.translation);
  body.pose.rotation.set(placed.pose.rotation);
  if (does === 'reach' && !isRising) body.reach('right', ball, { ease: 0.04 });
  if (does === 'stand' && !isRising) {
    /* Brought about there first, elbows out: what rests is laid down from where it is. */
    for (const [joint, turn] of ELBOWS_OUT) body.pose.rotation.set(turn, joint * 4);
    body.rest('left', ON_LEFT_HIP);
    body.rest('right', ON_RIGHT_HIP);
  }
  body.show(model, dt);
}
/** Both arms with their elbows out, as an animator would leave them. */
const ELBOWS_OUT: readonly (readonly [number, number[]])[] = [
  [at('leftUpperArm'), [0.43, -0.29, 0.02, 0.86]],
  [at('leftLowerArm'), [-0.55, -0.4, 0.01, 0.73]],
  [at('rightUpperArm'), [0.43, 0.29, -0.02, 0.86]],
  [at('rightLowerArm'), [-0.55, 0.4, -0.01, 0.73]],
];
/** What each hand lies on, the part it is meant for first, and which way its fingers point: to their left, up and ahead. */
const ON_LEFT_HIP = { on: ['hips', 'leftUpperLeg', 'spine'], fingers: [-0.45, -0.75, 0.5] };
const ON_RIGHT_HIP = { on: ['hips', 'rightUpperLeg', 'spine'], fingers: [0.45, -0.75, 0.5] };
// #endregion

const ground = renderer.createMesh(
  new MeshBuilder().addBox([0, -0.1, 0], [20, 0.1, 20], [0.42, 0.44, 0.46]).build(),
);
const sphere = renderer.createMesh(
  new MeshBuilder().addSphere([0, 0, 0], 0.045, [0.9, 0.35, 0.15], 0, 20, 14).build(),
);
const IDENTITY = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
const ballAt = new Float32Array(IDENTITY);
const env = createEnvironment({
  directionalDir: [0.45, 0.8, 0.55],
  directionalColor: [1.8, 1.7, 1.55],
  ambient: [0.34, 0.37, 0.43],
  ambientGround: [0.15, 0.14, 0.13],
});
const lightMatrix = new Float32Array(16);
/** What the camera looks at. */
const seen: [number, number, number] = [0, 0.92, 0];
env.lightViewProj = lightMatrix;
env.shadowStrength = 0.75;
const readout = createReadout(renderer, 1);
const SAID = {
  up: 'ALL THEIRS',
  hanging: 'PART OF THEM HANGS',
  down: 'DOWN',
  rising: 'GETTING UP',
};

stage.run({
  simulate(dt) {
    time += dt;
    if (does === 'walk' && body.state !== 'down' && rose >= UP_IN) {
      stands.yaw += dt * 0.55;
      stands.x += Math.sin(stands.yaw) * dt * 1.15;
      stands.z += Math.cos(stands.yaw) * dt * 1.15;
      place();
    }
    ball[0] = stands.x - 0.12 + 0.42 * Math.sin(time * 0.9);
    ball[1] = 1.25 + 0.45 * Math.sin(time * 1.3);
    ball[2] = stands.z + 0.34 + 0.12 * Math.cos(time * 0.7);
    if (isNew && time > 0.2) strike();
    if (lies > 0 && (lies -= dt) <= 0) getUp();
    // #region tick
    body.beforeStep(world, dt);
    world.step(dt);
    body.afterStep(world);
    // #endregion
  },
  render(alpha) {
    const now = time + alpha * TICK;
    const dt = Math.max(0, now - shown);
    pose(now, dt);
    shown = now;
    camera.fovYDeg = 34;
    /* After their hips, wherever those are. */
    const hips = body.lies('head', lying);
    for (const [k, to] of [hips.x, Math.min(0.92, hips.y), hips.z].entries())
      seen[k] = (seen[k] ?? 0) + (to - (seen[k] ?? 0)) * Math.min(1, dt * 5);
    camera.position[0] = seen[0] + 1.5;
    camera.position[1] = 1.5;
    camera.position[2] = seen[2] + 3.4;
    camera.lookAt(seen[0], 0.35 + seen[1] * 0.62, seen[2]);
    env.shadowDepthSpan = computeLightMatrix(
      env.directionalDir,
      seen[0],
      1,
      seen[2],
      3,
      renderer.shadowMapSize,
      lightMatrix,
    );
    ballAt.set(ball, 12);
    const skin: readonly MeshHandle[] =
      states.stateOf(at('leftUpperArm')) === 'severed' ? inTwo : whole;
    renderer.beginShadowPass(lightMatrix, 'static');
    renderer.drawShadowCasters((sink) => {
      sink.mesh(ground, IDENTITY);
      if (does === 'reach') sink.mesh(sphere, ballAt);
      for (const one of skin) sink.skinnedMesh(one, model, skeleton.palette);
    });
    renderer.endShadowPass();
    renderer.beginFrame(CLEAR);
    renderer.bindMeshPass(camera, env);
    renderer.drawMesh(ground, IDENTITY);
    if (does === 'reach') renderer.drawMesh(sphere, ballAt);
    renderer.setSkinPalette(skeleton.palette);
    for (const one of skin) renderer.drawMesh(one, model);
    renderer.setSkinPalette(null);
    readout.set(0, SAID[body.state]);
    readout.draw(time);
    renderer.endFrame();
  },
});
