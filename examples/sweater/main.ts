/**
 * Somebody in a sweater that is loose on them: closed all round, with sleeves, and cloth from the neck to the hem.
 *
 * The sweater is a net of triangles (`knit.ts`), and `clothNet` makes all that a solver wants out of it: what each point weighs, how its threads give and
 * how far it may stray from where the skeleton has it. It is held at the neck, over the shoulders and at the cuffs. As an arm comes down its sleeve and
 * the side of the trunk meet, and `selfCollision` keeps the two out of each other: without it they go through, and what folds in an armpit is
 * two surfaces in one place.
 */
import {
  MeshBuilder,
  advanceWindField,
  computeLightMatrix,
  createEnvironment,
  createSkinnedCloth,
  createWindField,
  srgbColor,
} from '@driftengine/core';
import type {
  ClothBindingData,
  MeshData,
  ShadowCasters,
  SkinnedClothSetup,
  SkinnedClothSolver,
  SurfaceMaterial,
  SurfaceTextureHandle,
  Vec3,
  WindProfile,
} from '@driftengine/core';
import { CLOTHS, clothNet } from '@driftengine/physics';
import { createReadout } from '../common/readout';
import { controls, flag, openStage } from '../common/stage';
import { ARM_DOWN, FORE, JOINT, PIECE, REST, UPPER, alongArm, knit } from './knit';

const CLEAR = srgbColor(0.6, 0.66, 0.74);
const stage = await openStage({
  directionalShadows: true,
  outputTransform: 'aces',
  sceneSamples: 4,
});
const { renderer, camera } = stage;

// #region matrices
/** `out[at…]` = translate(p) · rotateY(yaw) · rotateZ(roll), column-major. */
function place(out: Float32Array, at: number, [x, y, z]: Vec3, roll = 0, yaw = 0): void {
  const [c, s, cy, sy] = [Math.cos(roll), Math.sin(roll), Math.cos(yaw), Math.sin(yaw)];
  out.set([cy * c, s, -sy * c, 0, -cy * s, c, sy * s, 0, sy, 0, cy, 0, x, y, z, 1], at);
}
/** `out[at…]` = `a[aAt…]` · `b`. `out` may alias neither. */
function multiply(
  a: Float32Array,
  aAt: number,
  b: Float32Array,
  bAt: number,
  out: Float32Array,
  at: number,
): void {
  for (let c = 0; c < 4; c++)
    for (let r = 0; r < 4; r++) {
      let sum = 0;
      for (let k = 0; k < 4; k++)
        sum += (a[aAt + k * 4 + r] as number) * (b[bAt + c * 4 + k] as number);
      out[at + c * 4 + r] = sum;
    }
}
// #endregion

// #region rig
const JOINTS = REST.length;
const inverseBind = new Float32Array(JOINTS * 16);
REST.forEach(([x, y, z], j) => place(inverseBind, j * 16, [-x, -y, -z]));
const globals = new Float32Array(JOINTS * 16);
const palette = new Float32Array(JOINTS * 16);
const local = new Float32Array(16);
const from = (j: number, to: number): Vec3 => {
  const [a, b] = [REST[j] as Vec3, REST[to] as Vec3];
  return [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
};
const SPINE = from(JOINT.hips, JOINT.chest);
const SHOULDERS = [from(JOINT.chest, JOINT.left), from(JOINT.chest, JOINT.right)] as const;
const ELBOWS = [from(JOINT.left, JOINT.leftFore), from(JOINT.right, JOINT.rightFore)] as const;

/**
 * The pose at `t` seconds, nine to a round: both arms come up from the sides, go across the chest as somebody has them who is cold, open again and go
 * down. An angle is counted from how the arms were as the sweater was made.
 */
function pose(t: number): void {
  const round = (t % 9) / 9;
  const between = (a: number, b: number): number => {
    const s = Math.min(1, Math.max(0, (round - a) / (b - a)));
    return s * s * (3 - 2 * s);
  };
  const up = between(0.05, 0.25) - between(0.8, 0.97);
  const across = between(0.3, 0.48) - between(0.6, 0.78);
  /* As far down as arms hang beside a trunk, which is not straight down. */
  const down = ARM_DOWN - Math.PI / 2 + 0.27;
  const lift = down + (ARM_DOWN - 0.12 - down) * up;
  place(globals, 0, REST[0] as Vec3, 0.03 * Math.sin(t * 1.3));
  place(local, 0, SPINE, 0.05 * Math.sin(t * 1.3), 0.1 * Math.sin(t * 0.9));
  multiply(globals, 0, local, 0, globals, JOINT.chest * 16);
  for (const side of [0, 1] as const) {
    const [arm, fore] = side === 0 ? [JOINT.left, JOINT.leftFore] : [JOINT.right, JOINT.rightFore];
    const sign = side === 0 ? 1 : -1;
    /* The one goes a little over the other. */
    place(
      local,
      0,
      SHOULDERS[side],
      (lift - across * (side === 0 ? 0.1 : 0.45)) * sign,
      -1.45 * across * sign,
    );
    multiply(globals, JOINT.chest * 16, local, 0, globals, arm * 16);
    place(local, 0, ELBOWS[side], 0.1 * up * sign, -1.05 * across * sign);
    multiply(globals, arm * 16, local, 0, globals, fore * 16);
  }
  for (let j = 0; j < JOINTS; j++) multiply(globals, j * 16, inverseBind, j * 16, palette, j * 16);
}

const SKIN: Vec3 = [0.78, 0.62, 0.5];
const CLOTH: Vec3 = [0.2, 0.22, 0.28];
/** A bone's flesh as so many balls along it: the figure is a stand-in for a model. */
function limb(
  builder: MeshBuilder,
  a: Vec3,
  b: Vec3,
  thick: number,
  thin: number,
  color: Vec3,
): void {
  for (let k = 0; k <= 20; k += 1) {
    const s = k / 20;
    const at = a.map((x, c) => x + ((b[c] as number) - x) * s) as unknown as Vec3;
    builder.addSphere(at, thick + (thin - thick) * s, color);
  }
}
const figure = new MeshBuilder().setJoint(JOINT.hips);
for (const side of [1, -1]) {
  limb(figure, [0.09 * side, 0.92, 0], [0.1 * side, 0.08, 0], 0.095, 0.05, CLOTH);
  limb(figure, [0.07 * side, 0.98, 0], [0.07 * side, 1.12, 0], 0.112, 0.11, CLOTH);
}
figure.setJoint(JOINT.chest);
for (const side of [1, -1])
  limb(figure, [0.065 * side, 1.12, 0], [0.075 * side, 1.36, 0], 0.11, 0.1, CLOTH);
limb(figure, [0, 1.4, 0], [0, 1.56, 0], 0.06, 0.055, SKIN);
figure.addSphere([0, 1.67, 0.01], 0.105, SKIN);
for (const side of [1, -1]) {
  figure.setJoint(side === 1 ? JOINT.left : JOINT.right);
  limb(figure, alongArm(side, 0.09), alongArm(side, UPPER), 0.034, 0.042, SKIN);
  figure.setJoint(side === 1 ? JOINT.leftFore : JOINT.rightFore);
  limb(figure, alongArm(side, UPPER), alongArm(side, UPPER + FORE + 0.09), 0.042, 0.032, SKIN);
}
const body = renderer.createMesh(figure.build());
// #endregion

// #region sweater
const net = knit();

/** The set-up: the net as wool, on this skeleton, kept out of these limbs and out of itself. */
function sweater(isApart: boolean): SkinnedClothSetup {
  const wool = clothNet(net, CLOTHS.wool, {
    isHeld: net.isHeld,
    loose: 0.11,
    /* There are two and a half centimetres of air between a sleeve and the arm in it, and as many round the trunk, less the cloth. */
    ease: () => 0.02,
  });
  /* Along a bone: a capsule goes along the +Z of its frame, told in the joint it rides. */
  const capsule = (joint: number, a: Vec3, b: Vec3, radius: number, radius2: number) => {
    const o = REST[joint] as Vec3;
    const line = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const;
    const length = Math.hypot(...line);
    const z = line.map((v) => v / length) as unknown as Vec3;
    /* All of them lie in the plane of the shoulders, so ahead is square to each. */
    const frame = new Float32Array([
      0,
      0,
      1,
      0,
      z[1],
      -z[0],
      0,
      0,
      z[0],
      z[1],
      z[2],
      0,
      a[0] - o[0],
      a[1] - o[1],
      a[2] - o[2],
      1,
    ]);
    return { joint, radius, radius2, length, frame };
  };
  const arms = ([1, -1] as const).flatMap((side) => {
    const [arm, fore] = side === 1 ? [JOINT.left, JOINT.leftFore] : [JOINT.right, JOINT.rightFore];
    return [
      capsule(arm, alongArm(side, 0.05), alongArm(side, UPPER), 0.042, 0.042),
      capsule(fore, alongArm(side, UPPER), alongArm(side, UPPER + FORE), 0.042, 0.034),
    ];
  });
  const trunk = ([1, -1] as const).flatMap((side) => [
    capsule(JOINT.hips, [0.07 * side, 0.9, 0], [0.07 * side, 1.1, 0], 0.112, 0.11),
    capsule(JOINT.chest, [0.065 * side, 1.12, 0], [0.075 * side, 1.36, 0], 0.11, 0.1),
  ]);
  return {
    ...wool,
    joints: net.joints,
    weights: net.weights,
    inverseBind,
    colliders: [...arms, ...trunk],
    parameters: { ...wool.parameters, linearInertia: 0.5, angularInertia: 0.5 },
    // #region strain
    strain: { uvs: net.uvs },
    // #endregion
    // #region apart
    ...(isApart
      ? {
          selfCollision: {
            triangles: net.triangles,
            groups: net.pieces,
            pairs: [
              [PIECE.leftSleeve, PIECE.leftSide],
              [PIECE.rightSleeve, PIECE.rightSide],
            ] as const,
            gap: 0.006,
            /* Beside the seam of an armpit it folds as it likes. */
            near: 0.1,
          },
        }
      : {}),
    // #endregion
  };
}

/**
 * What is drawn: every triangle of the net as sixteen, each point of them on the triangle it came from. The solver's points are four centimetres apart, and
 * a point that is drawn lies on the round of the net between them.
 */
function drawn(): { data: MeshData; binding: ClothBindingData } {
  const EACH = 4;
  const { positions, triangles } = net;
  const known = new Map<string, number>();
  const at: number[] = [];
  const colors: number[] = [];
  const joints: number[] = [];
  const weights: number[] = [];
  const on: number[] = [];
  const coordinates: number[] = [];
  const indices: number[] = [];
  const uvs: number[] = [];
  for (let t = 0; t < triangles.length; t += 3) {
    const [a, b, c] = [triangles[t], triangles[t + 1], triangles[t + 2]] as [
      number,
      number,
      number,
    ];
    const corner = (i: number, j: number): number => {
      const [v, w] = [i / EACH, j / EACH];
      const share = [1 - v - w, v, w] as const;
      const uv = ([0, 1] as const).map((k) =>
        share.reduce((sum, much, q) => sum + much * (net.cornerUvs[(t + q) * 2 + k] as number), 0),
      );
      /* A point on an edge is the same one from either side of it, unless a seam of the picture runs there. */
      const name = [a, b, c]
        .map((p, k) => [p, Math.round((share[k] as number) * EACH)] as const)
        .filter(([, much]) => much > 0)
        .sort(([p], [q]) => p - q)
        .concat([[Math.round((uv[0] as number) * 1e4), Math.round((uv[1] as number) * 1e4)]])
        .join();
      const found = known.get(name);
      if (found !== undefined) return found;
      const made = at.length / 3;
      known.set(name, made);
      const mixed = (from: Float32Array, k: number, wide: number): number =>
        share[0] * (from[a * wide + k] as number) +
        share[1] * (from[b * wide + k] as number) +
        share[2] * (from[c * wide + k] as number);
      for (let k = 0; k < 3; k += 1) at.push(mixed(positions, k, 3));
      uvs.push(...uv);
      const high = at[made * 3 + 1] as number;
      const band = high > 1.12 && high < 1.2 ? 1.5 : 1;
      colors.push(0.16 * band, 0.3 * band, 0.36 * band);
      /* Skinned as its nearest corner is: with the cloth on, it is not seen. */
      const near = share[0] >= share[1] && share[0] >= share[2] ? a : share[1] >= share[2] ? b : c;
      for (let k = 0; k < 4; k += 1) {
        joints.push(net.joints[near * 4 + k] as number);
        weights.push(net.weights[near * 4 + k] as number);
      }
      on.push(a, b, c);
      coordinates.push(v, w);
      return made;
    };
    for (let i = 0; i < EACH; i += 1)
      for (let j = 0; i + j < EACH; j += 1) {
        indices.push(corner(i, j), corner(i + 1, j), corner(i, j + 1));
        if (i + j + 1 < EACH)
          indices.push(corner(i + 1, j), corner(i + 1, j + 1), corner(i, j + 1));
      }
  }
  const count = at.length / 3;
  const normals = new Float32Array(at.length);
  for (let t = 0; t < indices.length; t += 3) {
    const [a, b, c] = [indices[t], indices[t + 1], indices[t + 2]].map(
      (i) => (i as number) * 3,
    ) as [number, number, number];
    const side = (p: number, k: number): number => (at[p + k] as number) - (at[a + k] as number);
    for (const p of [a, b, c])
      for (let k = 0; k < 3; k += 1) {
        const [q, r] = [(k + 1) % 3, (k + 2) % 3];
        normals[p + k] =
          (normals[p + k] as number) + side(b, q) * side(c, r) - side(b, r) * side(c, q);
      }
  }
  for (let i = 0; i < normals.length; i += 3) {
    const long =
      Math.hypot(normals[i] as number, normals[i + 1] as number, normals[i + 2] as number) || 1;
    for (let k = 0; k < 3; k += 1) normals[i + k] = (normals[i + k] as number) / long;
  }
  return {
    data: {
      positions: Float32Array.from(at),
      normals,
      colors: Float32Array.from(colors),
      emissive: new Float32Array(count),
      roughness: new Float32Array(count).fill(0.95),
      joints: Float32Array.from(joints),
      weights: Float32Array.from(weights),
      uvs: Float32Array.from(uvs),
      indices: Uint32Array.from(indices),
    },
    binding: {
      triangles: Uint32Array.from(on),
      coordinates: Float32Array.from(coordinates),
      offsets: new Float32Array(count),
      weights: new Float32Array(count).fill(1),
      rest: positions,
    },
  };
}
const wool = drawn();
const handle = renderer.createMesh(wool.data);

// #region wrinkles
/**
 * Folds as a normal map: ridges across the picture that wander, five to the tile, or the same down it. Of a real garment they are modelled or scanned; these
 * are worked out so that the example needs no file.
 */
function folds(isDown: boolean): ImageData {
  const SIZE = 256;
  const image = new ImageData(SIZE, SIZE);
  const turn = (Math.PI * 2) / SIZE;
  /** How high the cloth is at a place: each ridge runs on into the next as it wanders, and comes and goes along itself. */
  const high = (x: number, y: number): number => {
    const [along, over] = isDown ? [y, x] : [x, y];
    const bent = over * 5 + 34 * Math.sin(along * turn) + 14 * Math.sin(along * turn * 3 + 1);
    const ridge = 0.5 + 0.5 * Math.sin(bent * turn);
    return ridge * ridge * (0.65 + 0.35 * Math.sin(along * turn * 2 + over * turn * 2));
  };
  for (let y = 0; y < SIZE; y += 1)
    for (let x = 0; x < SIZE; x += 1) {
      const [dx, dy] = [high(x + 1, y) - high(x - 1, y), high(x, y + 1) - high(x, y - 1)];
      const n = [-dx * 9, -dy * 9, 1] as const;
      const long = Math.hypot(...n);
      image.data.set([...n.map((v) => 127.5 + (127.5 * v) / long), 255], (y * SIZE + x) * 4);
    }
  return image;
}
const pictures = await Promise.all(
  [folds(true), folds(false)].map((one) => createImageBitmap(one)),
);
const maps = renderer.createSurfaceTextureArray(pictures, { colorSpace: 'linear' });
/** Squeezed along u, the way round, cloth has folds that run down it; squeezed along v, as a sleeve that is pushed up, folds that run round. */
const wrinkled: SurfaceMaterial<SurfaceTextureHandle> = {
  /* A cuff and a hem are open, and the inside of the cloth is seen in them. */
  doubleSided: true,
  detail: {
    maps,
    regions: [],
    wrinkles: {
      u: { normalLayer: 0, repeat: 5 },
      v: { normalLayer: 1, repeat: [2, 5] },
      from: 0.01,
      full: 0.08,
    },
  },
};
// #endregion
const plain = { doubleSided: true };
const binding = renderer.createClothBinding(handle, wool.binding);
let isApart = flag('apart', '1') === '1';
let isWrinkled = flag('folds', '1') === '1';
let isCloth = flag('sweater', 'cloth') === 'cloth';
let cloth: SkinnedClothSolver = createSkinnedCloth(renderer, sweater(isApart));
// #endregion

const ground = renderer.createMesh(
  new MeshBuilder()
    .addGroundQuad([-8, 0, -8], [8, 0, -8], [8, 0, 8], [-8, 0, 8], [0.42, 0.46, 0.38])
    .build(),
);
const readout = createReadout(renderer, 1);
const describe = (): void => {
  readout.set(
    0,
    `cloth on the ${cloth.runsOn} · ${net.positions.length / 3} particles · ${wool.data.positions.length / 3} vertices drawn`,
  );
};
describe();
controls([
  {
    key: 'sweater',
    label: 'sweater',
    value: isCloth ? 'cloth' : 'skinned',
    options: [
      { text: 'cloth', value: 'cloth' },
      { text: 'skinned only', value: 'skinned' },
    ],
    change: (value) => {
      isCloth = value === 'cloth';
    },
  },
  {
    key: 'folds',
    label: 'small folds',
    value: isWrinkled ? '1' : '0',
    options: [
      { text: 'yes', value: '1' },
      { text: 'no', value: '0' },
    ],
    change: (value) => {
      isWrinkled = value === '1';
    },
  },
  {
    key: 'apart',
    label: 'kept out of itself',
    value: isApart ? '1' : '0',
    options: [
      { text: 'yes', value: '1' },
      { text: 'no', value: '0' },
    ],
    change: (value) => {
      isApart = value === '1';
      cloth.dispose();
      cloth = createSkinnedCloth(renderer, sweater(isApart));
      describe();
    },
  },
]);

const env = createEnvironment({
  directionalDir: [0.5, 0.7, 0.55],
  directionalColor: [1, 0.95, 0.86],
  ambient: [0.26, 0.28, 0.33],
  shadowStrength: 0.8,
  fogDensity: 0.01,
});
const lightMatrix = new Float32Array(16);
env.lightViewProj = lightMatrix;
const IDENTITY = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
const wind = createWindField();
const profile: WindProfile = {
  directionX: 1,
  directionZ: 0.35,
  baseSpeed: 0.4,
  gustSpeed: 0.8,
  directionWander: 0.4,
  cycleSeconds: 40,
  phase: 0,
};
const casters: ShadowCasters = (sink) => {
  sink.skinnedMesh(body, IDENTITY, palette);
  sink.skinnedMesh(
    handle,
    IDENTITY,
    palette,
    undefined,
    isCloth ? { binding, particles: cloth.particles } : undefined,
  );
};

let time = 0;
let last = -1;
stage.run({
  render() {
    const now = performance.now();
    const dt = last < 0 ? 1 / 60 : Math.min(0.1, (now - last) / 1000);
    last = now;
    time += dt;

    const angle = Number(flag('from', '0')) * (Math.PI / 180) + 0.5 * Math.sin(time * 0.25);
    const far = Number(flag('near', '1.9'));
    camera.position[0] = far * Math.sin(angle);
    camera.position[1] = 1.35;
    camera.position[2] = far * Math.cos(angle);
    camera.lookAt(0, 1.2, 0);
    camera.updateMatrices(stage.canvas.height > 0 ? stage.canvas.width / stage.canvas.height : 1);
    pose(time);
    advanceWindField(wind, profile, time, dt, 1);
    cloth.setWind(wind.velocityX, 0, wind.velocityZ);
    cloth.step(globals, IDENTITY, dt);

    env.shadowDepthSpan = computeLightMatrix(
      env.directionalDir,
      0,
      1,
      0,
      1.6,
      renderer.shadowMapSize,
      lightMatrix,
    );
    renderer.beginShadowPass(lightMatrix, 'dynamic');
    renderer.drawShadowCasters(casters);
    renderer.endShadowPass();

    renderer.beginFrame(CLEAR);
    renderer.bindMeshPass(camera, env);
    renderer.drawMesh(ground, IDENTITY);
    renderer.setSkinPalette(palette);
    renderer.drawMesh(body, IDENTITY);
    if (isCloth) renderer.setCloth(binding, cloth.particles);
    renderer.setMaterial(isWrinkled ? wrinkled : plain);
    renderer.drawMesh(handle, IDENTITY);
    renderer.setMaterial(null);
    renderer.setCloth(null);
    renderer.setSkinPalette(null);
    readout.draw(time);
    renderer.endFrame();
  },
});
