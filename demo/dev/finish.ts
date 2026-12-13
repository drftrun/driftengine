/**
 * The finish model: a clear coat, a sheen, and both, on either backend.
 *
 *     /finish.html                    tiles of known tilt, each beside the number it should be
 *     /finish.html?lamp=1             the same light from a lamp far away in place of the sun
 *     /finish.html?view=look          shapes in a lit room: lacquer over a plain and a bumpy paint,
 *                                     satin, velvet, and cloth under lacquer
 *     /finish.html?view=look&plain=1  the same shapes without their finish, the control
 *     /finish.html?view=look&softbox=1  a tall softbox in place of the sun: the coat shows its shape
 *
 * **The tiles are the check.** Each is a flat square turned about X by a known angle, seen down Z by a
 * camera so far off that the eye's direction is the same for all, under one sun and an even sky. So one
 * colour fills it, and `finishLobes.ts` says which: the page works every one out and leaves them in
 * `globalThis.tiles`, which `scripts/finish-check.mjs` reads the canvas against.
 *
 * Deterministic: a fixed camera and no clock. Nothing under `src/` may import this.
 */
import {
  Camera,
  MeshBuilder,
  createAreaLightBuffer,
  createEnvironment,
  createRenderer,
  finishModel,
  generateTangents,
  selectAreaLights,
  srgbColor,
} from '../../packages/core/src/index';
import type {
  FinishModel,
  MeshData,
  RendererApi,
  SurfaceMaterial,
  SurfaceTextureHandle,
  Vec3,
} from '../../packages/core/src/index';
import {
  COAT_F0,
  coatFresnel,
  finishUnder,
  sheenAlbedo,
  sheenLobe,
} from '../../packages/core/src/render/finishLobes';
import { MIN_LOBE_ALPHA } from '../../packages/core/src/render/shaders/flat/lobes';
import { DEV_RENDERER, askedQuality } from './askedQuality';

const ASKED = new URLSearchParams(location.search);

const ALBEDO: Vec3 = [0.5, 0.3, 0.2];
const SUN: Vec3 = [0, Math.sin(0.7), Math.cos(0.7)];
const SUNLIGHT = 0.45;
const SKY = 0.2;
const TILTS = [-75, -55, -30, 0, 20, 40, 60, 75].map((degrees) => (degrees * Math.PI) / 180);
const FINISHES: FinishModel[] = [
  finishModel(),
  finishModel({ coat: 1, coatRoughness: 0.6 }),
  finishModel({ coat: 0.5, coatRoughness: 0.35 }),
  finishModel({ sheen: [0.6, 0.3, 0.1], sheenRoughness: 0.3 }),
  finishModel({ sheen: [0.2, 0.4, 0.8], sheenRoughness: 0.9 }),
  finishModel({ coat: 1, coatRoughness: 0.5, sheen: [0.8, 0.8, 0.8], sheenRoughness: 0.5 }),
];

/** The split sum's second half, as the lit stage fits it: scale and bias. */
function dfg(ndv: number, roughness: number): [number, number] {
  const x = 1 - roughness;
  const y = 0.0425 - 0.0275 * roughness;
  const a004 = Math.min(x * x, 2 ** (-9.28 * ndv)) * x + y;
  return [-1.04 * a004 + 1.04 - 0.572 * roughness, 1.04 * a004 + 0.022 * roughness - 0.04];
}

/** π · D · Vis · N·L of GGX at a half vector in the plane of the light and the eye. */
function coatLobe(ndh: number, ndl: number, ndv: number, roughness: number): number {
  const a2 = Math.max(roughness * roughness, MIN_LOBE_ALPHA) ** 2;
  const d = ndh * ndh * (a2 - 1) + 1;
  const masking =
    0.5 / (ndl * Math.sqrt(ndv * ndv * (1 - a2) + a2) + ndv * Math.sqrt(ndl * ndl * (1 - a2) + a2));
  return (a2 / (d * d)) * masking * ndl;
}

/** The light a tile of this finish, turned by `tilt`, sends to the eye. */
function expected(finish: FinishModel, tilt: number): Vec3 {
  const ndv = Math.cos(tilt);
  const ndl = Math.max(Math.sin(tilt) * SUN[1] + ndv * SUN[2], 0);
  const half = 0.35;
  const ndh = Math.max(Math.cos(tilt - half), 0);
  const { coat, coatRoughness, sheen, sheenRoughness } = finish;
  const [scale, bias] = dfg(ndv, coatRoughness);
  const pastCoat = 1 - coat * coatFresnel(ndv);
  const under = finishUnder(coat, sheen, sheenRoughness, ndv);
  const coated =
    SKY * coat * (COAT_F0 * scale + bias) +
    SUNLIGHT *
      coat *
      coatFresnel(Math.cos(half)) *
      (ndl > 0 ? coatLobe(ndh, ndl, ndv, coatRoughness) : 0);
  const cloth =
    pastCoat *
    (SKY * sheenAlbedo(ndv, sheenRoughness) +
      (ndl > 0 ? SUNLIGHT * Math.PI * ndl * sheenLobe(ndh, ndl, ndv, sheenRoughness) : 0));
  return [0, 1, 2].map(
    (c) =>
      (ALBEDO[c] as number) * (SKY + SUNLIGHT * ndl) * under +
      (sheen[c] as number) * cloth +
      coated,
  ) as Vec3;
}

function tiles(renderer: RendererApi, camera: Camera, aspect: number): () => void {
  const env = createEnvironment({
    directionalDir: SUN,
    directionalColor: [SUNLIGHT, SUNLIGHT, SUNLIGHT],
    ambient: [SKY, SKY, SKY],
    ambientGround: [SKY, SKY, SKY],
    fogDensity: 0,
  });
  if (ASKED.get('lamp') === '1') {
    env.directionalColor = [0, 0, 0];
    env.lightCount = 1;
    env.lightPositions.set([0, (SUN[1] as number) * 5000, (SUN[2] as number) * 5000]);
    env.lightColors.set([SUNLIGHT, SUNLIGHT, SUNLIGHT]);
    env.lightRadii[0] = 5_000_000;
    env.lightFalloffExponents = new Float32Array(env.lightRadii.length).fill(1);
  }
  camera.fovYDeg = 1;
  camera.near = 100;
  camera.far = 2000;
  camera.position[2] = 1000;
  camera.lookAt(0, 0, 0);
  camera.updateMatrices(aspect);
  const tall = 2 * 1000 * Math.tan((0.5 * Math.PI) / 180);
  const step = { x: (tall * aspect) / TILTS.length, y: tall / FINISHES.length };
  const square = new MeshBuilder()
    .setRoughness(0.9)
    .addQuad([-0.5, -0.5, 0], [0.5, -0.5, 0], [0.5, 0.5, 0], [-0.5, 0.5, 0], ALBEDO, 0, 0)
    .build({ planarUvs: true });
  const draws = FINISHES.flatMap((finish, row) =>
    TILTS.map((tilt, column) => {
      const x = (column + 0.5 - TILTS.length / 2) * step.x;
      const y = (FINISHES.length / 2 - row - 0.5) * step.y;
      const [c, s] = [Math.cos(tilt), Math.sin(tilt)];
      const w = step.x * 0.9;
      /* Turned about X, and made taller by as much as the turn hides of it. */
      const h = (step.y * 0.9) / c;
      const model = new Float32Array([w, 0, 0, 0, 0, h * c, -h * s, 0, 0, s, c, 0, x, y, 0, 1]);
      return { model, material: { model: finish }, light: expected(finish, tilt), x, y };
    }),
  );
  const mesh = renderer.createMesh(square);
  Object.assign(globalThis, {
    tiles: draws.map(({ light, x, y }) => ({
      light,
      x: 0.5 + x / (tall * aspect),
      y: 0.5 - y / tall,
    })),
  });
  return () => {
    renderer.beginFrame([0, 0, 0]);
    renderer.bindMeshPass(camera, env);
    for (const { model, material } of draws) {
      renderer.setMaterial(material);
      renderer.drawMesh(mesh, model);
    }
    renderer.setMaterial(null);
    renderer.endFrame();
  };
}

/** A sphere with a tangent frame, its maps round it and from pole to pole. */
function sphere(): MeshData {
  const [around, down] = [64, 32];
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  for (let j = 0; j <= down; j++) {
    for (let i = 0; i <= around; i++) {
      const [a, b] = [(i / around) * Math.PI * 2, (j / down) * Math.PI];
      positions.push(Math.sin(b) * Math.sin(a), Math.cos(b), Math.sin(b) * Math.cos(a));
      uvs.push((i / around) * 8, (j / down) * 4);
      if (i === around || j === down) continue;
      const at = j * (around + 1) + i;
      indices.push(at, at + around + 1, at + 1, at + 1, at + around + 1, at + around + 2);
    }
  }
  const data = {
    positions: new Float32Array(positions),
    normals: new Float32Array(positions),
    uvs: new Float32Array(uvs),
    indices: new Uint32Array(indices),
  };
  const count = positions.length / 3;
  return {
    ...data,
    colors: new Float32Array(positions.length).fill(1),
    emissive: new Float32Array(count),
    specular: new Float32Array(count).fill(0.04),
    roughness: new Float32Array(count).fill(1),
    tangents: generateTangents(data.positions, data.normals, data.uvs, data.indices),
  };
}

/** One image drawn texel by texel. */
function image(
  renderer: RendererApi,
  size: number,
  colour: boolean,
  texel: (x: number, y: number) => readonly number[],
): SurfaceTextureHandle {
  const pixels = new Uint8ClampedArray(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) pixels.set(texel(x / size, y / size), (y * size + x) * 4);
  }
  return renderer.createSurfaceTexture(new ImageData(pixels, size, size), {
    colorSpace: colour ? 'srgb' : 'linear',
  });
}

function look(renderer: RendererApi, camera: Camera, aspect: number): () => void {
  camera.fovYDeg = 24;
  camera.near = 0.1;
  camera.far = 100;
  camera.position[1] = 1.5;
  camera.position[2] = 13.5;
  camera.lookAt(0, 0, 0);
  camera.updateMatrices(aspect);
  const env = createEnvironment({
    directionalDir: [0.35, 0.7, 0.62],
    directionalColor: [1.5, 1.4, 1.25],
    ambient: [0.1, 0.1, 0.11],
    ambientGround: [0.04, 0.04, 0.04],
    fogDensity: 0,
  });
  if (ASKED.get('softbox') === '1') {
    env.directionalColor = [0, 0, 0];
    env.areaLights = selectAreaLights(
      [
        {
          x: -3.5,
          y: 3,
          z: 6,
          r: 5,
          g: 5,
          b: 5,
          /* Facing the shapes: right × up is the way it looks. */
          rightX: -0.86,
          rightY: 0,
          rightZ: -0.5,
          upX: 0,
          upY: 1,
          upZ: 0,
          halfWidth: 0.9,
          halfHeight: 2.4,
          range: 40,
        },
      ],
      createAreaLightBuffer(),
    );
  }
  const wall = srgbColor(0.34, 0.36, 0.4);
  const bright = (strength: number): Vec3 => [strength, strength * 0.97, strength * 0.9];
  const room = new MeshBuilder()
    .addBox([0, -6.2, 0], [12, 0.2, 12], srgbColor(0.25, 0.22, 0.2))
    .addBox([0, 8.2, 0], [12, 0.2, 12], wall)
    .addBox([-12.2, 1, 0], [0.2, 7, 12], srgbColor(0.5, 0.3, 0.22))
    .addBox([12.2, 1, 0], [0.2, 7, 12], srgbColor(0.2, 0.33, 0.45))
    .addBox([0, 1, -12.2], [12, 7, 0.2], wall)
    .addBox([0, 1, 12.2], [12, 7, 0.2], wall);
  /* Two long lamps overhead and a window: what a coat is seen by. */
  for (const x of [-4, 4]) room.addBox([x, 7.9, 1], [0.7, 0.1, 6], bright(1), 1);
  room.addBox([-11.9, 2.5, 4], [0.1, 2.2, 2.6], [0.8, 0.95, 1.2], 1);
  const walls = renderer.createMesh(room.build());
  const identity = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  const inside = createEnvironment({
    ...env,
    nightFactor: 1,
    emissiveGain: 9,
    ambient: [0.5, 0.5, 0.52],
    ambientGround: [0.3, 0.3, 0.3],
  });
  const ball = renderer.createMesh(sphere());

  const paint = (r: number, g: number, b: number): SurfaceTextureHandle =>
    image(renderer, 4, true, () => [r, g, b, 255]);
  const orm = (roughness: number, metal: number): SurfaceTextureHandle =>
    image(renderer, 4, false, () => [255, roughness * 255, metal * 255, 255]);
  const bumps = image(renderer, 128, false, (x, y) => {
    const [u, v] = [x * Math.PI * 16, y * Math.PI * 16];
    return [128 + 70 * Math.cos(u) * Math.sin(v), 128 + 70 * Math.sin(u) * Math.cos(v), 220, 255];
  });
  type Material = SurfaceMaterial<SurfaceTextureHandle>;
  const finished = (material: Material, finish: FinishModel): Material =>
    ASKED.get('plain') === '1' ? material : { ...material, model: finish };
  const materials = [
    finished(
      { albedo: paint(150, 12, 18), orm: orm(0.5, 0.6) },
      finishModel({ coat: 1, coatRoughness: 0.03 }),
    ),
    finished(
      { albedo: paint(40, 46, 60), orm: orm(0.45, 0.9), normal: bumps },
      finishModel({ coat: 1, coatRoughness: 0.03 }),
    ),
    finished(
      { albedo: paint(120, 60, 70), orm: orm(0.7, 0) },
      finishModel({ sheen: [0.9, 0.55, 0.6], sheenRoughness: 0.25 }),
    ),
    finished(
      { albedo: paint(22, 30, 92), orm: orm(1, 0) },
      finishModel({ sheen: [0.25, 0.35, 1], sheenRoughness: 0.55 }),
    ),
    finished(
      { albedo: paint(60, 24, 80), orm: orm(0.9, 0), normal: bumps },
      finishModel({ coat: 1, coatRoughness: 0.12, sheen: [0.7, 0.4, 0.9], sheenRoughness: 0.4 }),
    ),
  ];
  let baked = false;
  return () => {
    if (!baked) {
      baked = renderer.bakeReflectionProbe([0, 0, 0], [0, 0, 0], (probeCamera) => {
        renderer.bindMeshPass(probeCamera, inside);
        renderer.drawMesh(walls, identity);
      });
    }
    renderer.beginFrame([0.03, 0.032, 0.036]);
    renderer.bindMeshPass(camera, env);
    materials.forEach((material, i) => {
      renderer.setMaterial(material);
      const x = (i - 2) * 2.35;
      renderer.drawMesh(ball, new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, 0, 0, 1]));
    });
    renderer.setMaterial(null);
    renderer.endFrame();
  };
}

async function main(): Promise<void> {
  const canvas = document.getElementById('canvas') as HTMLCanvasElement;
  const stats = document.getElementById('stats') as HTMLElement;
  const looking = ASKED.get('view') === 'look';
  const created = await createRenderer(
    canvas,
    looking
      ? { ...askedQuality(), outputTransform: 'aces', reflectionProbeSize: 256, sceneSamples: 4 }
      : { ...askedQuality(), outputTransform: 'none' },
    DEV_RENDERER,
  );
  const { renderer } = created;
  renderer.resize();
  const aspect = canvas.height > 0 ? canvas.width / canvas.height : 1;
  const draw = (looking ? look : tiles)(renderer, new Camera(), aspect);
  const frame = (): void => {
    draw();
    requestAnimationFrame(frame);
  };
  frame();
  stats.textContent = `${created.backend} · finish · ${location.search}`;
}

void main();
