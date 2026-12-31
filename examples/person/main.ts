/**
 * Three people and what a clip does not say of them: one goes up and down stairs with a hand on the rail, one hangs from a ledge, goes along it and gets up on to it, and one stands on a slope and is struck.
 *
 * Every one of them is given a movement that was made on a flat floor with nobody near. `PersonBody` does the rest in the order that works: feet on the ground as it is, hips down for the lower of them, a hand where it
 * was sent, a blow that runs through all of them, and nothing of them in the ground. The one at the ledge is `OnEdge`, which is told where the edge is and not where the body is.
 */
import { OnEdge, PersonBody, Skeleton, createPose } from '@driftengine/animation';
import type { Edge, GroundAt } from '@driftengine/animation';
import {
  MeshBuilder,
  computeLightMatrix,
  createEnvironment,
  forTools,
  srgbColor,
} from '@driftengine/core';
import type { ToolView } from '@driftengine/core';
import {
  JOINTS,
  PERSON_PARTS,
  SKELETON_JOINTS,
  createPlaced,
  figureOf,
  personLook,
  playGait,
  playMotion,
  restOfRig,
} from '@driftengine/game';
import { openStage } from '../common/stage';

const stage = await openStage({
  directionalShadows: true,
  outputTransform: 'aces',
  sceneSamples: 4,
});
const { renderer, camera } = stage;

/** Somebody made out of nothing: their skin, their joints and how they stand as they were built. */
function somebody(topColor: string, seed: number) {
  const { rig, mesh } = figureOf(personLook({ topColor, bottomsColor: '#2b2d36' }));
  const skeleton = new Skeleton(SKELETON_JOINTS, rig.inverseBind);
  const rest = restOfRig(rig);
  // #region person
  const person = new PersonBody(skeleton, {
    person: PERSON_PARTS,
    rest,
    seed,
    skin: { meshes: [mesh], inverseBind: rig.inverseBind },
  });
  // #endregion
  return {
    rig,
    rest,
    skeleton,
    person,
    model: new Float32Array(16),
    mesh: renderer.createMesh(mesh),
  };
}
const [walks, climbs, stands] = [
  somebody('#2f6f73', 1),
  somebody('#8a4b2d', 2),
  somebody('#5b4a7d', 3),
];
const placed = createPlaced(createPose(JOINTS.length));

/** Where somebody stands and which way they face, as a matrix. */
function put(model: Float32Array, x: number, y: number, z: number, yaw: number): void {
  const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
  model.set([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, x, y, z, 1]);
}

// ---------------------------------------------------------------------------- stairs
const STEPS = 5;
const [HIGH, DEEP, LANDING] = [0.17, 0.3, 1.1];
const TOP = STEPS * HIGH;
const LONG = 2 * STEPS * DEEP + LANDING;
const STAIRS_X = -1.7;
/** How high the stairs are, up from one end, along a landing and down again. */
const stairs = (z: number): number => {
  const on = z < LONG / 2 ? z : LONG - z;
  return on < 0 ? 0 : Math.min(TOP, Math.ceil(on / DEEP + 1e-6) * HIGH);
};
/** How high somebody is on them, who goes up evenly and not by steps. */
const evenly = (z: number): number =>
  Math.max(0, Math.min(TOP, ((z < LONG / 2 ? z : LONG - z) / DEEP + 0.5) * HIGH));
// #region ground
/** The ground, looked for downwards from `y`: whatever a game asks its world for. */
const onStairs: GroundAt = (_x, z) => stairs(z + LONG / 2);
// #endregion
const RAIL: [number, number, number] = [0, 0, 0];
const AHEAD: [number, number, number] = [STAIRS_X, 1.5, 6];
// #region told
/** A palm on the rail from above and fingers round it, and what is so of them. Made once and not in every picture. */
const ON_RAIL = { palm: [0, -1, 0], fingers: [1, 0, 0.5], thick: 0.018 };
const WALKING = { stands: true, ground: onStairs, looksAt: AHEAD };
// #endregion
const PACE = 0.8;
/** How many rounds of both feet are over, and how far one goes. */
let gone = 0;
let goes = 1;
/** Where they were, and when they were put back to the beginning. */
let lately = -1;
let begunAt = -1;

function walk(now: number, dt: number): void {
  const { rig, person, model } = walks as Person;
  const far = LONG + 1.6;
  const z = ((now * PACE) % far) - 0.8;
  /* At the end of their way they begin again at its other end: nobody walked there. */
  if (z < lately) begunAt = now;
  lately = z;
  const y = evenly(z);
  put(model, STAIRS_X, y, z - LONG / 2, 0);
  // #region walk
  /* By how steep it is where they walk. A round of both feet goes so far then, and no foot slides. */
  gone += (PACE * dt) / goes;
  goes = playGait(rig, 'walk', gone, person.slope, placed);
  person.pose.translation.set(placed.pose.translation);
  person.pose.rotation.set(placed.pose.rotation);
  /* A little ahead of them on the rail, which goes up with the stairs: a palm on it from above, and fingers round it. */
  RAIL[0] = STAIRS_X + 0.36;
  RAIL[1] = evenly(z + 0.2) + 0.9;
  RAIL[2] = z - LONG / 2 + 0.2;
  person.reach('left', RAIL, ON_RAIL);
  person.show(model, dt, WALKING);
  // #endregion
  AHEAD[1] = y + 1.5;
  AHEAD[2] = z + 4;
}
type Person = ReturnType<typeof somebody>;

// ---------------------------------------------------------------------------- a ledge
const LEDGE = 2.35;
// #region edge
const atEdge = new OnEdge((climbs as Person).skeleton, PERSON_PARTS, (climbs as Person).rest);
const edge: Edge = { at: [0.2, LEDGE, -0.6], out: [0, 0, 1] };
const HANGING = { weight: 1, hasWall: true };
// #endregion
const [HANGS, UP, STAYS] = [2.6, 2.3, 1.4];
let turnOf = -1;
let isUp = false;
function climb(now: number, dt: number): void {
  const { rig, skeleton, model } = climbs as Person;
  const round = Math.floor(now / (HANGS + UP + STAYS));
  const t = now - round * (HANGS + UP + STAYS);
  playMotion(rig, 'stand', now, placed);
  if (round !== turnOf) {
    turnOf = round;
    isUp = false;
    atEdge.forget();
  }
  const aside = 0.2 + 0.55 * Math.sin((Math.min(t, HANGS) / HANGS) * Math.PI) - 0.1;
  if (t < HANGS) {
    put(model, aside, LEDGE - atEdge.hangs, -0.6 + atEdge.clear, Math.PI);
    // #region hang
    atEdge.hang(placed.pose, model, edge, dt, HANGING);
    // #endregion
    return;
  }
  const up = Math.min(1, (t - HANGS) / UP);
  if (up < 1) {
    // #region climb
    if (!isUp) atEdge.begin(model, edge);
    isUp = true;
    /* The body goes there however the game has it go: up first, and then in over the edge. */
    const over = Math.max(0, up * 2 - 1);
    put(
      model,
      aside,
      LEDGE - atEdge.hangs * (1 - Math.min(1, up * 1.5)),
      -0.6 + atEdge.clear - (atEdge.clear + atEdge.stands) * over,
      Math.PI,
    );
    atEdge.climb(placed.pose, model, edge, up);
    // #endregion
    return;
  }
  put(model, aside, LEDGE, -0.6 - atEdge.stands, Math.PI);
  skeleton.applyPose(placed.pose);
}

// ---------------------------------------------------------------------------- a slope
const SLOPE_X = 2;
const TILT = 0.3;
const onSlope: GroundAt = (x) => 0.55 + (x - SLOPE_X) * Math.tan(TILT);
const BLOWS = [
  { from: [0, 1.52, 0.12], by: [0, 0, -0.9] },
  { from: [0, 1.08, 0.12], by: [0, 0, -1] },
  { from: [-0.09, 1.5, 0.08], by: [0.9, 0, -0.2] },
] as const;
const STANDING = { stands: true, ground: onSlope, looksAt: camera.position, idles: 1 };
const HERE: [number, number, number] = [0, 0, 0];
let struck = 0;
function stand(now: number, dt: number): void {
  const { rig, person, model } = stands as Person;
  const y = onSlope(SLOPE_X, 0, 9);
  put(model, SLOPE_X, y, 0.4, 0.25);
  playMotion(rig, 'stand', now, placed);
  person.pose.translation.set(placed.pose.translation);
  person.pose.rotation.set(placed.pose.rotation);
  // #region hit
  if (Math.floor(now / 1.6) > struck) {
    const { from, by } = BLOWS[struck % BLOWS.length] as (typeof BLOWS)[number];
    struck = Math.floor(now / 1.6);
    /* Where it lands in the world, and which way it goes, as long as it is heavy. */
    HERE[0] = SLOPE_X + from[0];
    HERE[1] = y + from[1];
    HERE[2] = 0.4 + from[2];
    person.hit(HERE, by);
  }
  // #endregion
  person.show(model, dt, STANDING);
}

// ---------------------------------------------------------------------------- the picture
const STONE = [0.5, 0.5, 0.52] as const;
const build = new MeshBuilder().addBox([0, -0.1, 0], [20, 0.1, 20], [0.4, 0.42, 0.44]);
for (let k = 0; k < STEPS; k += 1)
  for (const end of [-1, 1])
    build.addBox(
      [STAIRS_X, ((k + 1) * HIGH) / 2, end * (LONG / 2 - (k + 0.5) * DEEP)],
      [0.55, ((k + 1) * HIGH) / 2, DEEP / 2],
      [...STONE],
    );
build.addBox([STAIRS_X, TOP / 2, 0], [0.55, TOP / 2, LANDING / 2], [...STONE]);
build.addBox([0.2, LEDGE / 2, -1.6], [1.1, LEDGE / 2, 1], [0.46, 0.43, 0.4]);
const place = renderer.createMesh(build.build());
const ramp = renderer.createMesh(
  new MeshBuilder().addBox([0, -0.06, 0], [0.75, 0.06, 0.8], [...STONE]).build(),
);
const [rc, rs] = [Math.cos(TILT), Math.sin(TILT)];
const RAMP = new Float32Array([rc, rs, 0, 0, -rs, rc, 0, 0, 0, 0, 1, 0, SLOPE_X, 0.55, 0.4, 1]);
const bar = renderer.createMesh(
  new MeshBuilder().addBox([0, 0, 0], [0.018, 0.018, 0.5], [0.25, 0.2, 0.16]).build(),
);
const IDENTITY = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
/** The rail in pieces, each from one place of it to another. */
const [FOOT, HEAD] = [-LONG / 2 - DEEP / 2, -LONG / 2 + (STEPS - 0.5) * DEEP];
const rails = [
  [FOOT, 0, HEAD, TOP],
  [HEAD, TOP, -HEAD, TOP],
  [-HEAD, TOP, -FOOT, 0],
].map(([z0, y0, z1, y1]) => {
  const [dz, dy] = [(z1 as number) - (z0 as number), (y1 as number) - (y0 as number)];
  const long = Math.hypot(dz, dy);
  const [c, s] = [dz / long, dy / long];
  return new Float32Array([
    1,
    0,
    0,
    0,
    0,
    c,
    -s,
    0,
    0,
    s * long,
    c * long,
    0,
    STAIRS_X + 0.36,
    ((y0 as number) + (y1 as number)) / 2 + 0.9,
    ((z0 as number) + (z1 as number)) / 2,
    1,
  ]);
});
const env = createEnvironment({
  directionalDir: [0.5, 0.8, 0.6],
  directionalColor: [1.8, 1.7, 1.55],
  ambient: [0.34, 0.37, 0.43],
  ambientGround: [0.15, 0.14, 0.13],
});
const light = new Float32Array(16);
env.lightViewProj = light;
env.shadowStrength = 0.75;
const everybody = [walks, climbs, stands] as readonly Person[];
// #region tools
/**
 * Who is in the picture, for `npx driftengine watch`: it looks at every picture that is drawn and says what nobody does, a foot that slides on a
 * step or a hand that leaps, with pictures of it. A built game has none of this.
 */
let toolView: ToolView | null = null;
const figure = (name: string, { rest, person, model }: Person, ground: GroundAt) => ({
  name,
  joints: SKELETON_JOINTS,
  person: PERSON_PARTS,
  rest,
  pose: () => person.pose,
  at: () => model,
  ground,
});
if (import.meta.env.DEV)
  forTools({
    ready: () => true,
    acts: { stairs: { seconds: 5 } },
    figures: () => [
      { ...figure('walks', walks as Person, onStairs), isCut: () => begunAt === shown },
      figure('stands', stands as Person, onSlope),
    ],
    camera: (view) => (toolView = view),
  });
// #endregion
let time = 0;
let shown = 0;

stage.run({
  simulate(dt) {
    time += dt;
  },
  render(alpha) {
    const now = time + alpha / 60;
    const dt = Math.max(0, now - shown);
    shown = now;
    walk(now, dt);
    climb(now, dt);
    stand(now, dt);
    camera.fovYDeg = 36;
    camera.position[0] = 1.6;
    camera.position[1] = 2.6;
    camera.position[2] = 8;
    camera.lookAt(0.1, 1.75, -0.2);
    if (toolView !== null) {
      [camera.position[0], camera.position[1], camera.position[2]] = toolView.eye;
      camera.lookAt(...toolView.at);
    }
    env.shadowDepthSpan = computeLightMatrix(
      env.directionalDir,
      0,
      1,
      0,
      5,
      renderer.shadowMapSize,
      light,
    );
    renderer.beginShadowPass(light, 'static');
    renderer.drawShadowCasters((sink) => {
      sink.mesh(place, IDENTITY);
      sink.mesh(ramp, RAMP);
      for (const rail of rails) sink.mesh(bar, rail);
      for (const { mesh, model, skeleton } of everybody)
        sink.skinnedMesh(mesh, model, skeleton.palette);
    });
    renderer.endShadowPass();
    renderer.beginFrame(srgbColor(0.6, 0.64, 0.7));
    renderer.bindMeshPass(camera, env);
    renderer.drawMesh(place, IDENTITY);
    renderer.drawMesh(ramp, RAMP);
    for (const rail of rails) renderer.drawMesh(bar, rail);
    for (const { mesh, model, skeleton } of everybody) {
      renderer.setSkinPalette(skeleton.palette);
      renderer.drawMesh(mesh, model);
    }
    renderer.setSkinPalette(null);
    renderer.endFrame();
  },
});
