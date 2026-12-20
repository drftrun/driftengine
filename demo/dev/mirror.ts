/**
 * A flat mirror shown by materials: floors of several roughnesses, a looking glass, a lacquered slab.
 *
 *     /mirror.html                     a dark polished floor in five strips, roughness 0.02 to 0.6, with
 *                                      posts, a lamp and a box over it, and a glass on the back wall
 *     /mirror.html?mirror=0            the control: the same materials, showing their environment
 *     /mirror.html?metal=1             the strips as bare metal, which is nothing but its reflection
 *     /mirror.html?bumps=1             a normal map on the strips, which bends what they show
 *     /mirror.html?tilt=0.05,0         a normal map that only leans, along x and z: the reflection moves as a leaning
 *                                      plane's would, as near as a read a metre off can say
 *     /mirror.html?finish=1            the strips under a clear coat, whose reflection it then is
 *     /mirror.html?relief=1            setts with water in their joints, in relief: the mirror in the water
 *     /mirror.html?ramp=1              a ramp up out of the floor, which leaves the plane and shows less
 *     /mirror.html?resolution=1        the pictures at the frame's own size; 0.5 unless given
 *     /mirror.html?wall=0              no looking glass, for the cost of one mirror
 *     /mirror.html?static=1            the room as a static list, drawn in the frame and in both mirrors
 *     /mirror.html?lean=0.2            the camera leaning, which the picture must follow
 *     /mirror.html?many=2000           that many boxes more, for what the second drawing costs the CPU
 *
 * Any of `askedQuality`'s options go beside them: `samples=4`, `hdr=1`, `ssr=1`.
 *
 * **What it proves.** A thing that touches the floor must meet its own reflection at the floor, on both
 * backends, with the camera level and leaning; the strips must go from sharp to blurred with no step
 * between two levels of the chain; and the glass must show the room's lettering backwards. Every number
 * on the page is drawn once, so a picture read the wrong way round shows in the letters. Held at frame 60.
 * Nothing under `src/` may import this.
 */
import {
  Camera,
  MeshBuilder,
  createEnvironment,
  createRenderer,
  finishModel,
} from '../../packages/core/src/index';
import type {
  MeshData,
  MeshHandle,
  RendererApi,
  SurfaceMaterial,
  SurfaceTextureHandle,
  Vec3,
} from '../../packages/core/src/index';
import { DEV_RENDERER, askedQuality } from './askedQuality';
import { noteGpu } from './noteGpu';

const ASKED = new URLSearchParams(location.search);
const CLEAR: Vec3 = [0.05, 0.07, 0.11];
const FRAMES = 60;
const ROUGH = [0.02, 0.12, 0.25, 0.4, 0.6];

function canvasOf(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx === null) throw new Error('mirror: no 2D context');
  draw(ctx);
  return canvas;
}

/** A quad from four corners, its coordinates a repeat a metre, at one roughness. */
function quad(corners: readonly Vec3[], normal: Vec3, rough: number, unit = false): MeshData {
  const across = (p: Vec3): [number, number] =>
    Math.abs(normal[1]) > 0.5 ? [p[0], p[2]] : [p[0], -p[1]];
  const unitUvs = [0, 1, 1, 1, 1, 0, 0, 0];
  return {
    positions: new Float32Array(corners.flat()),
    normals: new Float32Array(corners.flatMap(() => normal)),
    colors: new Float32Array(12).fill(1),
    emissive: new Float32Array(4),
    roughness: new Float32Array(4).fill(rough),
    specular: new Float32Array(4).fill(0.5),
    uvs: new Float32Array(unit ? unitUvs : corners.flatMap(across)),
    indices: new Uint32Array([0, 1, 2, 0, 2, 3]),
  };
}

async function main(): Promise<void> {
  const canvas = document.getElementById('canvas') as HTMLCanvasElement;
  const stats = document.getElementById('stats') as HTMLElement;
  const on = (name: string): boolean => ASKED.get(name) === '1';
  const number = (name: string, usual: number): number => Number(ASKED.get(name) ?? usual);
  const created = await createRenderer(canvas, askedQuality(), DEV_RENDERER);
  await created.renderer.ready();
  const renderer: RendererApi = created.renderer;
  const texture = (source: HTMLCanvasElement, colorSpace: 'srgb' | 'linear') =>
    renderer.createSurfaceTexture(source, { colorSpace });

  const sign = texture(
    canvasOf(512, 256, (g) => {
      g.fillStyle = '#101820';
      g.fillRect(0, 0, 512, 256);
      g.fillStyle = '#ffd27a';
      g.font = 'bold 150px sans-serif';
      g.textAlign = 'center';
      g.fillText('F 7 R', 256, 180);
    }),
    'srgb',
  );
  /* A list's draws carry no tint, so its floor is a dark picture. */
  const dark = texture(
    canvasOf(4, 4, (g) => {
      g.fillStyle = '#404045';
      g.fillRect(0, 0, 4, 4);
    }),
    'srgb',
  );
  const metal = on('metal');
  const ormOf = (rough: number) =>
    texture(
      canvasOf(4, 4, (g) => {
        g.fillStyle = `rgb(255,${Math.round(rough * 255)},${metal ? 255 : 0})`;
        g.fillRect(0, 0, 4, 4);
      }),
      'linear',
    );
  const leans = ASKED.has('tilt');
  const tilt = (ASKED.get('tilt') ?? '0,0').split(',').map(Number);
  const bumps = texture(
    canvasOf(256, 256, (g) => {
      const image = g.createImageData(256, 256);
      for (let y = 0; y < 256; y++) {
        for (let x = 0; x < 256; x++) {
          const dx = leans ? (tilt[0] ?? 0) : Math.cos((x / 256) * Math.PI * 8) * 0.12;
          const dy = leans ? (tilt[1] ?? 0) : Math.cos((y / 256) * Math.PI * 12) * 0.12;
          const l = Math.hypot(dx, dy, 1);
          image.data.set(
            [(dx / l) * 127.5 + 127.5, (dy / l) * 127.5 + 127.5, 127.5 / l + 127.5, 255],
            (y * 256 + x) * 4,
          );
        }
      }
      g.putImageData(image, 0, 0);
    }),
    'linear',
  );
  /* Setts, as heights: a joint a tenth of a repeat wide round each of sixteen. */
  const heights = texture(
    canvasOf(256, 256, (g) => {
      const image = g.createImageData(256, 256);
      for (let y = 0; y < 256; y++) {
        for (let x = 0; x < 256; x++) {
          const fx = (x / 64) % 1;
          const fy = (y / 64) % 1;
          const t = Math.min(1, Math.max(0, (Math.min(fx, 1 - fx, fy, 1 - fy) - 0.06) / 0.12));
          const h = 255 * t * t * (3 - 2 * t);
          image.data.set([h, h, h, 255], (y * 256 + x) * 4);
        }
      }
      g.putImageData(image, 0, 0);
    }),
    'linear',
  );

  /* The room: a back wall, posts that stand on the floor, a lamp that hangs over it, a box and a sign. */
  const room = new MeshBuilder();
  room.addBox([0, 1.5, -3.1], [4, 1.5, 0.05], [0.42, 0.4, 0.42]);
  ROUGH.forEach((_, i) => {
    const x = -3.2 + i * 1.6;
    room.addBox([x, 0.6, -1.9], [0.09, 0.6, 0.09], [0.75, 0.25 + i * 0.12, 0.2]);
    room.addBox([x, 1.32, -1.9], [0.16, 0.12, 0.16], [1, 0.86, 0.6], 1.6);
  });
  room.addBox([1.7, 0.25, 0.2], [0.25, 0.25, 0.25], [0.2, 0.5, 0.85]);
  const roomMesh = renderer.createMesh(room.build());
  const signMesh = renderer.createMesh(
    quad(
      [
        [-1.9, 1.75, -3.04],
        [0.1, 1.75, -3.04],
        [0.1, 2.75, -3.04],
        [-1.9, 2.75, -3.04],
      ],
      [0, 0, 1],
      0.9,
      true,
    ),
  );
  /* Stands behind the camera, lettered: only the glass shows it. */
  const behindMesh = renderer.createMesh(
    quad(
      [
        [3.4, 0.6, 5.5],
        [0.6, 0.6, 5.5],
        [0.6, 2, 5.5],
        [3.4, 2, 5.5],
      ],
      [0, 0, -1],
      0.9,
      true,
    ),
  );

  const floor = renderer.createMirror({ resolution: number('resolution', 0.5) });
  const glass = renderer.createMirror({ resolution: number('resolution', 0.5) });
  const mirrors = ASKED.get('mirror') !== '0';
  const walled = ASKED.get('wall') !== '0';
  const relief = on('relief');
  const strips: { mesh: MeshHandle; material: SurfaceMaterial<SurfaceTextureHandle> }[] = ROUGH.map(
    (rough, i) => {
      const x = -4 + i * 1.6;
      return {
        mesh: renderer.createMesh(
          quad(
            [
              [x, 0, 3.4],
              [x + 1.58, 0, 3.4],
              [x + 1.58, 0, -3.05],
              [x, 0, -3.05],
            ],
            [0, 1, 0],
            rough,
          ),
        ),
        material: {
          orm: ormOf(on('finish') ? 0.6 : rough),
          ...(on('bumps') || leans ? { normal: bumps, normalStrength: 1 } : {}),
          ...(on('finish') ? { model: finishModel({ coat: 1, coatRoughness: rough }) } : {}),
          ...(relief
            ? {
                relief: { heights, depth: 0.03, shadow: 'all', water: { level: 0.55 } },
              }
            : {}),
          mirror: mirrors ? { of: floor } : null,
        },
      };
    },
  );
  const tint = metal ? 0.85 : 0.06;
  const floorTint: Vec3 = relief ? [0.3, 0.27, 0.24] : [tint, tint, tint * 1.05];
  const glassMesh = renderer.createMesh(
    quad(
      [
        [0.5, 0.5, -3.04],
        [3.3, 0.5, -3.04],
        [3.3, 2.7, -3.04],
        [0.5, 2.7, -3.04],
      ],
      [0, 0, 1],
      0.02,
      true,
    ),
  );
  const silver: SurfaceMaterial<SurfaceTextureHandle> = {
    orm: texture(
      canvasOf(4, 4, (g) => {
        g.fillStyle = 'rgb(255,6,255)';
        g.fillRect(0, 0, 4, 4);
      }),
      'linear',
    ),
    mirror: mirrors ? { of: glass } : null,
  };
  const ramp = on('ramp')
    ? renderer.createMesh(
        quad(
          [
            [-2.4, 0.001, 2.4],
            [-0.8, 0.001, 2.4],
            [-0.8, 0.35, 0.4],
            [-2.4, 0.35, 0.4],
          ],
          [0, 0.985, 0.17],
          0.05,
        ),
      )
    : null;
  const boxes: { mesh: MeshHandle; at: Float32Array }[] = [];
  for (let i = 0; i < number('many', 0); i++) {
    const at = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
    at[12] = -3.8 + ((i * 0.37) % 7.6);
    at[13] = 0.05 + ((i * 0.13) % 2.6);
    at[14] = -2.9 + ((i * 0.071) % 0.7);
    boxes.push({
      mesh: renderer.createMesh(
        new MeshBuilder().addBox([0, 0, 0], [0.02, 0.02, 0.02], [0.6, 0.7, 0.4]).build(),
      ),
      at,
    });
  }
  await renderer.ready();

  const env = createEnvironment();
  env.directionalDir = [0.35, 0.75, 0.55];
  env.directionalColor = [0.55, 0.55, 0.6];
  env.ambient = [0.2, 0.23, 0.3];
  env.ambientGround = [0.1, 0.09, 0.09];
  env.nightFactor = 1;
  env.emissiveGain = 1;
  env.shadowStrength = 0;
  env.fogDensity = 0;
  env.lightCount = 1;
  env.lightPositions.set([1.6, 1.1, -0.9]);
  env.lightColors.set([2.4, 1.6, 0.9]);
  env.lightRadii.set([5]);
  env.lightWeights.set([1]);
  const camera = new Camera();
  camera.fovYDeg = 55;
  camera.near = 0.1;
  camera.position[0] = 0.3;
  camera.position[1] = 1.35;
  camera.position[2] = 3.6;
  camera.lookAt(0, 0.35, -1.5);
  camera.roll = number('lean', 0);
  const identity = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);

  const list = on('static')
    ? renderer.createStaticDraws((sink) => {
        sink.mesh(roomMesh, identity);
        sink.mesh(signMesh, identity, { albedo: sign });
        for (const strip of strips)
          sink.mesh(strip.mesh, identity, { ...strip.material, albedo: dark });
      })
    : null;
  /** The whole world, which each mirror draws again without its own plane: the engine cuts that. */
  const world = (from: Camera): void => {
    renderer.bindMeshPass(from, env);
    renderer.setSurfaceGrain(0);
    if (list !== null) renderer.drawStaticDraws(list);
    else {
      renderer.drawMesh(roomMesh, identity);
      renderer.setMaterial({ albedo: sign });
      renderer.drawMesh(signMesh, identity);
      for (const strip of strips) {
        renderer.setMaterial(strip.material);
        renderer.drawMesh(strip.mesh, identity, 0, floorTint);
      }
    }
    renderer.setMaterial({ albedo: sign });
    renderer.drawMesh(behindMesh, identity);
    if (walled) {
      renderer.setMaterial(silver);
      renderer.drawMesh(glassMesh, identity, 0, [0.95, 0.96, 0.97]);
    }
    if (ramp !== null) {
      renderer.setMaterial((strips[0] as (typeof strips)[0]).material);
      renderer.drawMesh(ramp, identity, 0, floorTint);
    }
    renderer.setMaterial(null);
    for (const box of boxes) renderer.drawMesh(box.mesh, box.at);
  };

  let frame = 0;
  let spent = 0;
  const draw = (): void => {
    renderer.resize();
    camera.updateMatrices(canvas.height > 0 ? canvas.width / canvas.height : 1);
    renderer.beginFrame(CLEAR);
    const began = performance.now();
    if (mirrors) {
      renderer.drawMirror(floor, camera, { point: [0, 0, 0], normal: [0, 1, 0] }, CLEAR, world);
      if (walled) {
        const wall = { point: [0, 0, -3.04], normal: [0, 0, 1] } as const;
        renderer.drawMirror(glass, camera, wall, CLEAR, world);
      }
    }
    spent = spent * 0.95 + (performance.now() - began) * 0.05;
    world(camera);
    renderer.endFrame();
    noteGpu(renderer);
    frame += 1;
    stats.textContent = `${created.backend} · ${location.search}`;
    (globalThis as unknown as { __mirrorMs?: number }).__mirrorMs = spent;
    if (frame >= FRAMES) (globalThis as unknown as { __drawn?: boolean }).__drawn = true;
    requestAnimationFrame(draw);
  };
  requestAnimationFrame(draw);
}

main().catch((error: unknown) => {
  const box = document.getElementById('error');
  if (box !== null)
    box.textContent = error instanceof Error ? (error.stack ?? error.message) : String(error);
});
