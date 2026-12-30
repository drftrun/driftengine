/** The light of a whole scene, baked on every thread the machine has, and put in a file the scene draws with. */
import { bakeLight, levelOf } from '@driftengine/light';
import type { BakeMesh, BakePicture, BakeScene, LightBefore } from '@driftengine/light';
import { spawnLightWorker } from '@driftengine/light/workers';
import { readDrft } from '@driftengine/drft';
import { packSceneLight } from '@driftengine/game/player';
import type { GameView, LitPiece, ModelMeshes, SceneLight } from '@driftengine/game/player';
import type { Play } from '@driftengine/game';
import { imageTypeOf } from '../modelling/pictures.ts';

export interface AskedLight {
  /** Rays to a point: 32 to look, 256 for good. */
  readonly rays: number;
  /** What the last bake left: then only what changed is traced. */
  readonly before?: LightBefore | undefined;
  readonly signal: AbortSignal;
  readonly progress: (says: string, done: number) => void;
}
export interface MadeLight {
  readonly bytes: Uint8Array;
  readonly made: SceneLight['made'];
  readonly before: LightBefore;
  /** How many of its points were traced this time. */
  readonly traced: number;
  readonly notes: readonly string[];
}

export async function bakeScene(
  play: Play,
  view: GameView,
  { rays, before, signal, progress }: AskedLight,
): Promise<MadeLight> {
  progress('Gathering the scene', 0);
  const read = new Map<string, Promise<ModelMeshes>>();
  const modelOf = (path: string): Promise<ModelMeshes> => {
    let one = read.get(path);
    if (one === undefined) read.set(path, (one = meshesOf(view, path)));
    return one;
  };
  const { scene, pieces, lamps, sky, density } = await view.gatherLight(play, modelOf);
  if (pieces.size === 0)
    throw new Error(
      'Nothing in this scene stands still and can keep light. Glass, water and whatever moves are lit as they go',
    );
  if (scene.sun === null && scene.sky === null && scene.lamps.length + scene.panels.length === 0)
    throw new Error(
      'Nothing shines in this scene that could be baked. Add a lamp, or let the sky be baked',
    );
  const baked = await bakeLight(
    { ...scene, meshes: scene.meshes as readonly BakeMesh[] } as BakeScene,
    {
      density,
      rays,
      signal,
      threads: Math.max(1, Math.min(16, navigator.hardwareConcurrency - 1)),
      worker: spawnLightWorker,
      ...(before === undefined ? {} : { before }),
      onProgress: (step, done) =>
        progress(
          {
            'laying out': 'Laying it out',
            tracing: 'Following the light',
            cleaning: 'Smoothing it',
          }[step],
          step === 'tracing' ? done : step === 'cleaning' ? 1 : 0,
        ),
    },
  );
  const lit = [...pieces].flatMap(([mesh, { of, things, looks }]): LitPiece[] => {
    const laid = baked.layout.meshes[mesh];
    const copies = scene.meshes[mesh]?.copies ?? [];
    if (laid == null) return [];
    const stood = new Float32Array(copies.length * 16);
    copies.forEach((one, i) => stood.set(one, i * 16));
    return [
      {
        of,
        things,
        looks,
        mesh: laid.mesh,
        page: laid.page,
        stood,
        regions: laid.copies ?? Float32Array.from(copies.flatMap(() => [...laid.region])),
      },
    ];
  });
  const made = {
    density: baked.layout.density,
    rays,
    texels: baked.numbers.texels,
    seconds: Math.round(baked.numbers.seconds * 10) / 10,
  };
  return {
    bytes: packSceneLight({ pages: baked.pages, pieces: lit, lamps, sky, air: null, made }),
    made,
    before: baked.before,
    traced: baked.numbers.traced,
    notes: baked.notes,
  };
}

/** What is in a model's file, as the baker takes it: its colours, its pictures, what of it is glass. */
async function meshesOf(view: GameView, path: string): Promise<ModelMeshes> {
  const asset = readDrft(await view.models.bytesOf(path));
  const pictures = await Promise.all(
    asset.textures.map(async ({ codec, bytes }): Promise<BakePicture | null> => {
      const type = imageTypeOf(codec);
      if (type === null) return null;
      const image = await createImageBitmap(new Blob([bytes.slice()], { type }), {
        premultiplyAlpha: 'none',
        colorSpaceConversion: 'none',
      });
      /* Finer than light is kept is finer than anybody sees in it. */
      const scale = Math.min(1, 256 / Math.max(image.width, image.height));
      const canvas = new OffscreenCanvas(
        Math.max(1, Math.round(image.width * scale)),
        Math.max(1, Math.round(image.height * scale)),
      );
      const pen = canvas.getContext('2d', { willReadFrequently: true });
      if (pen === null) return null;
      pen.drawImage(image, 0, 0, canvas.width, canvas.height);
      image.close();
      const { data, width, height } = pen.getImageData(0, 0, canvas.width, canvas.height);
      return { rgba: new Uint8Array(data.buffer), width, height };
    }),
  );
  const { scene } = levelOf(asset, {}, (texture) => pictures[texture] ?? null);
  return {
    meshes: scene.meshes,
    surfaces: asset.meshes.map((_, i) => asset.materials[i]?.name ?? ''),
  };
}
