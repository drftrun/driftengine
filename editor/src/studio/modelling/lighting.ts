/** Light baked in the browser, on as many threads as it has, for the workshop: the same baker as `driftengine light`. */
import type { Model } from '@driftengine/cli/model';
import { bakeLight, grade, gradeSamples, levelOf, litLevel, placesOver } from '@driftengine/light';
import type { BakePicture, Grade, LightPlan } from '@driftengine/light';
import { spawnLightWorker } from '@driftengine/light/workers';
import { readDrft, sourceOf, writeDrft } from '@driftengine/drft';
import { imageTypeOf } from './pictures.ts';

interface Asked extends LightPlan {
  readonly density?: number;
  readonly rays?: number;
  readonly bounces?: number;
  readonly grade?: Grade;
  /** Metres between the places in the air whose light is kept, for whoever walks there. */
  readonly samples?: number;
}

export async function lit(
  model: Model,
  plan: unknown,
  say: (line: string) => void,
): Promise<Model> {
  const {
    density = 12,
    rays = 64,
    bounces,
    grade: graded = {},
    samples,
    ...said
  } = (plan ?? {}) as Asked;
  const { lightPages: _, lightBinds: __, lightSamples: ___, ...bare } = model;
  const asset = readDrft(writeDrft(bare));
  const pictures = await Promise.all(
    asset.textures.map(async ({ codec, bytes }): Promise<BakePicture | null> => {
      const type = imageTypeOf(codec);
      if (type === null) return null;
      const image = await createImageBitmap(new Blob([bytes.slice()], { type }), {
        premultiplyAlpha: 'none',
        colorSpaceConversion: 'none',
      });
      const canvas = new OffscreenCanvas(image.width, image.height);
      const pen = canvas.getContext('2d', { willReadFrequently: true })!;
      pen.drawImage(image, 0, 0);
      image.close();
      const { data, width, height } = pen.getImageData(0, 0, canvas.width, canvas.height);
      return { rgba: new Uint8Array(data.buffer), width, height } as BakePicture;
    }),
  );
  const level = levelOf(asset, said, (texture) => pictures[texture] ?? null);
  for (const note of level.notes) say(note);
  const { scene } = level;
  if (
    scene.sun == null &&
    scene.sky == null &&
    (scene.lamps?.length ?? 0) === 0 &&
    (scene.panels?.length ?? 0) === 0 &&
    !scene.meshes.some(({ material }) => material?.glow?.some((x) => x > 0) === true)
  )
    throw new Error(
      'Nothing shines in it. Add a lamp, make a surface glow, or say the sky in its plan',
    );
  const air = samples === undefined ? undefined : placesOver(asset.meshes, { apart: samples });
  const baked = await bakeLight(scene, {
    density,
    rays,
    ...(bounces === undefined ? {} : { bounces }),
    threads: Math.max(1, Math.min(16, navigator.hardwareConcurrency - 1)),
    worker: spawnLightWorker,
    ...(air === undefined ? {} : { samples: air }),
  });
  for (const note of baked.notes) say(note);
  const pages = grade(baked.parts, graded);
  const kept = gradeSamples(baked.parts, graded, pages[0]?.holds ?? []);
  const source = litLevel(asset, baked);
  return sourceOf(
    readDrft(
      writeDrft({ ...source, lightPages: pages, ...(kept === null ? {} : { lightSamples: kept }) }),
    ),
  );
}
