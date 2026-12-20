/**
 * Relief in a surface: a picture of heights a material is looked into for.
 *
 *     /heights.html                     setts on a floor and up a wall, in relief, unshadowed
 *     /heights.html?relief=0            the control: the same material flat
 *     /heights.html?shadow=sun          and casting their own shadows from the sun; `all` for the lamp too
 *     /heights.html?lamp=1              lit by a lamp near the floor and not by the sun
 *     /heights.html?water=0.4           with water standing at that level
 *     /heights.html?view=low|top|far    a grazing view, straight down, and from twelve metres off
 *     /heights.html?maps=1              with a normal and an ORM map, the height in the normal's alpha
 *     /heights.html?layers=1            two layers blended by a mask over one relief
 *     /heights.html?planar=1            laid by the world, not by the mesh
 *     /heights.html?finish=1            under a clear coat
 *     /heights.html?tile=3              the maps three times over, which a depth in metres does not follow
 *     /heights.html?unit=repeats        the depth as a share of a repeat, which does
 *
 * Any of `askedQuality`'s options go beside them: `samples=4`, `reliefsteps=8`, `hdr=1`.
 *
 * **What it proves.** `relief=0` against the page is the one thing turned on and off. Seen straight down
 * the setts must stay where they are drawn and their joints be dark; seen low they must hide each other,
 * with no dotted line along an edge, which is what a level picked from a jump looks like. The backends
 * must agree: the gradients the walk is built on change sign between them. Held at frame 60. Nothing
 * under `src/` may import this.
 */
import {
  Camera,
  MeshBuilder,
  createEnvironment,
  createRenderer,
  finishModel,
  generateTangents,
} from '../../packages/core/src/index';
import type {
  RendererApi,
  SurfaceMaterial,
  SurfaceRelief,
  SurfaceTextureHandle,
  Vec3,
} from '../../packages/core/src/index';
import { DEV_RENDERER, askedQuality } from './askedQuality';
import { noteGpu } from './noteGpu';

const ASKED = new URLSearchParams(location.search);
const CLEAR: Vec3 = [0.32, 0.4, 0.5];
const FRAMES = 60;
const SIZE = 512;
/** Setts across a repeat, which is a metre. */
const ROWS = 6;
const DEPTH = 0.035;

/** A whole number to 0..1, the same on every machine. */
const roll = (n: number): number => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** Setts laid in broken bond: how high a place stands, 0 to 1, and which stone it is of. */
function setts(u: number, v: number): { height: number; stone: number } {
  const row = Math.floor(v * ROWS);
  const across = u * ROWS * 0.75 + (row % 2) * 0.5;
  /* Four and a half would not close over a repeat; the count across is a whole one. */
  const column = Math.floor(across * (4 / (ROWS * 0.75)));
  const fu = across * (4 / (ROWS * 0.75)) - column;
  const fv = v * ROWS - row;
  const stone = ((column + 8) % 4) + row * 4;
  const edge = Math.min(Math.min(fu, 1 - fu) * 1.5, Math.min(fv, 1 - fv));
  const t = Math.min(1, Math.max(0, (edge - 0.05) / 0.16));
  const crown = t * t * (3 - 2 * t);
  return { height: crown * (0.72 + 0.28 * roll(stone)), stone };
}

function paint(
  colour: (u: number, v: number, x: number, y: number) => [number, number, number, number],
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  if (ctx === null) throw new Error('heights: no 2D context');
  const image = ctx.createImageData(SIZE, SIZE);
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      image.data.set(colour((x + 0.5) / SIZE, (y + 0.5) / SIZE, x, y), (y * SIZE + x) * 4);
    }
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}

async function main(): Promise<void> {
  const canvas = document.getElementById('canvas') as HTMLCanvasElement;
  const stats = document.getElementById('stats') as HTMLElement;
  const on = (name: string): boolean => ASKED.get(name) === '1';
  const number = (name: string, usual: number): number => Number(ASKED.get(name) ?? usual);
  const created = await createRenderer(canvas, askedQuality(), DEV_RENDERER);
  await created.renderer.ready();
  const renderer: RendererApi = created.renderer;

  const stoneColour = (u: number, v: number): [number, number, number, number] => {
    const { height, stone } = setts(u, v);
    const tone = 0.75 + 0.5 * roll(stone + 50);
    const joint = Math.min(1, height * 3);
    return [
      Math.min(255, (62 + 74 * joint) * tone),
      Math.min(255, (56 + 66 * joint) * tone),
      Math.min(255, (50 + 58 * joint) * tone),
      255,
    ];
  };
  const brick = (u: number, v: number): [number, number, number, number] => {
    const [r, g, b] = stoneColour(u, v);
    return [Math.min(255, r * 1.35), g * 0.6, b * 0.45, 255];
  };
  const heights = renderer.createSurfaceTexture(
    paint((u, v) => {
      const h = Math.round(setts(u, v).height * 255);
      return [h, h, h, 255];
    }),
    { colorSpace: 'linear' },
  );
  const albedo = renderer.createSurfaceTextureArray([paint(stoneColour), paint(brick)], {
    colorSpace: 'srgb',
  });
  /* The slope as a normal map at the relief's own depth, and the height in its alpha. An uploaded image
     keeps its colour under a low alpha only where nothing premultiplies it, so the alpha is kept high:
     a height from half up, which `depth` doubles for. */
  const e = 1 / SIZE;
  const normal = renderer.createSurfaceTexture(
    paint((u, v) => {
      const dx = ((setts(u + e, v).height - setts(u - e, v).height) / (2 * e)) * DEPTH;
      const dy = ((setts(u, v + e).height - setts(u, v - e).height) / (2 * e)) * DEPTH;
      const l = Math.hypot(dx, dy, 1);
      return [
        Math.round((-dx / l) * 127.5 + 127.5),
        Math.round((-dy / l) * 127.5 + 127.5),
        Math.round((1 / l) * 127.5 + 127.5),
        Math.round(127.5 + 127.5 * setts(u, v).height),
      ];
    }),
    { colorSpace: 'linear' },
  );
  const orm = renderer.createSurfaceTexture(
    paint((u, v) => {
      const h = setts(u, v).height;
      return [Math.round(255 * Math.min(1, 0.35 + h)), 190, 0, 255];
    }),
    { colorSpace: 'linear' },
  );

  const tile = number('tile', 1);
  const maps = on('maps');
  const water = number('water', 0);
  const relief: SurfaceRelief<SurfaceTextureHandle> = {
    heights: maps ? normal : heights,
    channel: maps ? 'a' : 'r',
    layer: 0,
    depth: ASKED.get('unit') === 'repeats' ? DEPTH : (maps ? 2 : 1) * number('depth', DEPTH),
    unit: ASKED.get('unit') === 'repeats' ? 'repeats' : 'metres',
    shadow: (ASKED.get('shadow') ?? 'none') as 'none' | 'sun' | 'all',
    slide: number('slide', 4),
    water: water > 0 ? { level: water, clarity: 0.03 } : null,
  };
  const material: SurfaceMaterial<SurfaceTextureHandle> = {
    albedo,
    uScale: tile,
    vScale: tile,
    ...(maps ? { normal, orm } : {}),
    ...(on('layers') ? { layers: { repeats: [1, 1], mask: 'vertex' } } : {}),
    ...(on('planar') ? { projection: { kind: 'planar', scale: tile } } : {}),
    ...(on('finish') ? { model: finishModel({ coat: 1, coatRoughness: 0.12 }) } : {}),
    ...(on('reflect') ? { reflectivity: 1 } : {}),
    relief: ASKED.get('relief') === '0' ? null : relief,
  };

  /* A floor and a wall, a repeat a metre; red in the vertex colour lays the second layer over half. */
  const build = (
    corners: readonly [Vec3, Vec3, Vec3, Vec3],
    uv: (p: Vec3) => [number, number],
    normalAt: Vec3,
  ) => {
    const positions = new Float32Array(corners.flat());
    const uvs = new Float32Array(corners.flatMap((p) => uv(p)));
    const colors = new Float32Array(
      corners.flatMap((p) => (on('layers') ? [p[0] > 0 ? 1 : 0, 0, 0] : [1, 1, 1])),
    );
    const data = {
      positions,
      normals: new Float32Array([...normalAt, ...normalAt, ...normalAt, ...normalAt]),
      colors,
      emissive: new Float32Array(4),
      roughness: new Float32Array(4).fill(0.72),
      uvs,
      indices: new Uint32Array([0, 1, 2, 0, 2, 3]),
    };
    if (!maps) return data;
    return { ...data, tangents: generateTangents(data.positions, data.normals, uvs, data.indices) };
  };
  const floor = renderer.createMesh(
    build(
      [
        [-9, 0, 9],
        [9, 0, 9],
        [9, 0, -9],
        [-9, 0, -9],
      ],
      (p) => [p[0], p[2]],
      [0, 1, 0],
    ),
  );
  const wall = renderer.createMesh(
    build(
      [
        [-2.2, 0, -2],
        [-0.4, 0, -2],
        [-0.4, 1.9, -2],
        [-2.2, 1.9, -2],
      ],
      (p) => [p[0], -p[1]],
      [0, 0, 1],
    ),
  );
  /* Something that stands on it, with edges of its own. */
  const block = renderer.createMesh(
    new MeshBuilder().addBox([1.1, 0.3, -1.1], [0.3, 0.3, 0.3], [0.75, 0.72, 0.68]).build(),
  );
  await renderer.ready();

  const env = createEnvironment();
  const lamp = on('lamp');
  env.directionalDir = [-0.62, 0.42, 0.18];
  env.directionalColor = lamp ? [0, 0, 0] : [1.9, 1.75, 1.5];
  env.ambient = [0.3, 0.34, 0.42];
  env.ambientGround = [0.16, 0.15, 0.14];
  env.shadowStrength = 0;
  env.fogDensity = 0;
  if (lamp) {
    env.lightCount = 1;
    env.lightPositions.set([0.9, 0.35, 0.2]);
    env.lightColors.set([5, 3.6, 2]);
    env.lightRadii.set([5]);
    env.lightWeights.set([1]);
  }
  const camera = new Camera();
  camera.fovYDeg = 50;
  const views: Record<string, { eye: Vec3; at: Vec3 }> = {
    near: { eye: [0.2, 1.25, 1.9], at: [0, 0, -0.6] },
    low: { eye: [0.3, 0.32, 1.6], at: [0.1, 0.1, -2] },
    top: { eye: [0.4, 2.4, 0.01], at: [0.4, 0, 0] },
    far: { eye: [1, 2.6, 8.8], at: [0, 0, -4] },
  };
  const view = views[ASKED.get('view') ?? 'near'] ?? (views['near'] as { eye: Vec3; at: Vec3 });
  camera.position[0] = view.eye[0];
  camera.position[1] = view.eye[1];
  camera.position[2] = view.eye[2];
  camera.lookAt(...view.at);
  const identity = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);

  const still = on('still');
  let frame = 0;
  const draw = (): void => {
    renderer.resize();
    camera.updateMatrices(canvas.height > 0 ? canvas.width / canvas.height : 1);
    renderer.beginFrame(CLEAR);
    renderer.bindMeshPass(camera, env);
    renderer.setSurfaceGrain(0);
    renderer.setMaterial(material);
    renderer.drawMesh(floor, identity);
    renderer.drawMesh(wall, identity);
    renderer.setMaterial(null);
    renderer.drawMesh(block, identity);
    renderer.endFrame();
    noteGpu(renderer);
    frame += 1;
    stats.textContent = `${created.backend} · ${location.search}`;
    if (frame >= FRAMES) (globalThis as unknown as { __drawn?: boolean }).__drawn = true;
    if (frame < FRAMES || !still) requestAnimationFrame(draw);
  };
  requestAnimationFrame(draw);
}

main().catch((error: unknown) => {
  const box = document.getElementById('error');
  if (box !== null)
    box.textContent = error instanceof Error ? (error.stack ?? error.message) : String(error);
});
