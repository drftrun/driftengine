/**
 * Five boards whose pictures are taken back by the card, as a phone's does, and what becomes of them.
 *
 *     /lostPictures.html?backend=webgl2
 *
 * From the left: a page of light and a picture out of a `.drft`, which their loader reads once more by itself; an array and blocks whose maker said how to come by them (`again`); and
 * a page of light whose maker let go of it and said nothing, which has to stay dark. `scripts/lost-pictures-check.mjs` photographs them before, while and after, **with the garbage collected in
 * between**: what is still in memory is put back from there, and then this shows nothing. Nothing under `src/` may import this.
 */
import { DrftLoader } from '../../packages/assets/src/index';
import {
  Camera,
  MeshBuilder,
  createEnvironment,
  createRenderer,
  lightmapModel,
  packRgb9e5,
} from '../../packages/core/src/index';
import type { LightmapPage, SurfaceMaterial, SurfaceSource } from '../../packages/core/src/index';
import { CODEC_PNG, evenDirection, writeDrft } from '../../packages/drft/src/index';
import type { MeshData } from '../../packages/drft/src/index';
import { DEV_RENDERER, askedQuality } from './askedQuality';

const AT = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
const SIDE = 64;

/** Bright and not even, or a card that holds one colour everywhere would pass. */
const lightPage = (): LightmapPage => {
  const word = (i: number): number => packRgb9e5(0.12 + (i % 7) * 0.01, 0.1, 0.08);
  return {
    width: SIDE,
    height: SIDE,
    irradiance: Uint32Array.from({ length: SIDE * SIDE }, (_, i) => word(i)),
    direction: evenDirection(SIDE * SIDE),
  };
};
const drawn = (color: string): OffscreenCanvas => {
  const canvas = new OffscreenCanvas(SIDE, SIDE);
  const to = canvas.getContext('2d') as OffscreenCanvasRenderingContext2D;
  to.fillStyle = color;
  to.fillRect(0, 0, SIDE, SIDE);
  to.fillStyle = '#fff';
  to.fillRect(8, 8, 20, 20);
  return canvas;
};
/** Every block one orange, in BC1's own terms: two ends of a ramp and which of it each texel is. */
const blocks = (): SurfaceSource => ({
  format: 'bc1',
  width: SIDE,
  height: SIDE,
  levels: [
    Uint8Array.from(
      { length: (SIDE * SIDE) / 2 },
      (_, i) => [0x40, 0xfd, 0x40, 0xfd, 0, 0, 0, 0][i % 8] as number,
    ),
  ],
});
const board = (x: number): MeshData => {
  const mesh = new MeshBuilder().addBox([x, 0, 0], [0.8, 0.8, 0.025], [1, 1, 1]).build();
  /* The whole of a page or a picture over the side that is seen, by where a corner is. */
  const over = Float32Array.from({ length: (mesh.positions.length / 3) * 2 }, (_, i) =>
    i % 2 === 0
      ? ((mesh.positions[(i / 2) * 3] as number) - x) / 1.6 + 0.5
      : 0.5 - (mesh.positions[((i - 1) / 2) * 3 + 1] as number) / 1.6,
  );
  return { ...mesh, uvs: over, lightmapUvs: over };
};

async function main(): Promise<void> {
  const canvas = document.querySelector('canvas') as HTMLCanvasElement;
  const { renderer, backend } = await createRenderer(canvas, askedQuality(), DEV_RENDERER);
  renderer.resize();
  const png = new Uint8Array(await (await drawn('#d8b020').convertToBlob()).arrayBuffer());
  const file = new Blob([
    writeDrft({
      meshes: [board(-4)],
      lightPages: [
        { ...lightPage(), irradiance: lightPage().irradiance as Uint32Array, holds: ['sky'] },
      ],
      lightBinds: [{ mesh: 0, page: 0, region: [1, 1, 0, 0], places: new Float32Array(0) }],
      textures: [
        { name: 'wall', codec: CODEC_PNG, width: SIDE, height: SIDE, bytes: png },
      ] as never,
    }),
  ]);
  let read = 0;
  const loader = new DrftLoader(renderer, {
    fetchImpl: async (_url, init) => {
      const range = /bytes=(\d+)-(\d+)/.exec(new Headers(init?.headers).get('range') ?? '');
      const some = range === null ? file : file.slice(Number(range[1]), Number(range[2]) + 1);
      read += some.size;
      return new Response(await some.arrayBuffer(), { status: range === null ? 200 : 206 });
    },
  });
  await loader.load('/level.drft', { fit: 'none' });
  while (loader.progress.phase !== 'ready' || loader.textures === null) {
    loader.update(1 / 60);
    await new Promise((done) => requestAnimationFrame(done));
  }
  const array = (): SurfaceSource[] => [drawn('#20a0d8'), drawn('#d82060')];
  const takesBlocks = renderer.compressedFormats.includes('bc1');
  const light = loader.parts[0]?.light;
  const lit = { model: lightmapModel({ holds: ['sky'] }) };
  const materials: SurfaceMaterial[] = [
    { model: light?.model as never, modelMap: light?.page as never },
    { albedo: loader.textures.get('wall') as never },
    { albedo: renderer.createSurfaceTextureArray(array(), { again: array }) as never },
    {
      albedo: (takesBlocks
        ? renderer.createSurfaceTexture(blocks(), { again: blocks })
        : renderer.createSurfaceTexture(drawn('#f0a020'), {
            again: () => drawn('#f0a020'),
          })) as never,
    },
    { ...lit, modelMap: renderer.createLightmap(lightPage()) as never },
  ];
  const meshes = [-4, -2, 0, 2, 4].map((x) => renderer.createMesh(board(x)));
  const env = createEnvironment({
    directionalColor: [0, 0, 0],
    ambient: [0.9, 0.9, 0.9],
    ambientGround: [0.9, 0.9, 0.9],
    fogDensity: 0,
    shadowStrength: 0,
  });
  const camera = new Camera();
  camera.fovYDeg = 40;
  camera.near = 0.1;
  camera.far = 60;
  camera.position[2] = 9;
  camera.lookAt(0, 0, 0);
  const told: string[] = [];
  renderer.onPictureLost(({ kind, isPutBack, why }) =>
    told.push(`${kind} ${isPutBack} ${why ?? ''}`.trim()),
  );
  let count = 0;
  const frame = (): void => {
    requestAnimationFrame(frame);
    camera.updateMatrices(canvas.width / canvas.height);
    renderer.beginFrame([0, 0, 0]);
    renderer.bindMeshPass(camera, env);
    meshes.forEach((mesh, i) => {
      renderer.setMaterial(materials[i] as SurfaceMaterial);
      renderer.drawMesh(mesh, AT);
    });
    renderer.endFrame();
    count += 1;
    if (count === 60) (globalThis as { drawnFor?: string }).drawnFor = backend;
  };
  Object.assign(globalThis, {
    lost: {
      told,
      hasBlocks: takesBlocks,
      size: file.size,
      read: () => read,
      /** All of them at once, as a card does that had to make room. Answers how many there were to lose. */
      lose: () =>
        materials.filter((one) => renderer.losePicture((one.modelMap ?? one.albedo) as object))
          .length,
      check: async () => (await renderer.checkPictures([materials[4]?.modelMap as object])).length,
    },
  });
  requestAnimationFrame(frame);
}
void main();
