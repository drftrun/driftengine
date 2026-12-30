/**
 * A project's model opened to be worked on, and what the workshop asks of the project: files, pictures made smaller, light on every core,
 * and where what was made is kept.
 *
 * A model of another format is kept as a `.drft` beside it, and everything in the game that named the first names the second: what is made
 * here is in no other format. The first file stays, for whoever goes on in the program it came from.
 */
import type { Model, ModelHands, Told } from '@driftengine/cli/model';
import type { DrftTextureSource, MeshData } from '@driftengine/drft';
import { referencesIn } from '@driftengine/game';
import type { ModelAsked, ModelMade } from '../agent/tools.ts';
import { storedPng } from '../deliver/png.ts';
import { saveFile } from '../panels/fileMenus.ts';
import { chooseFiles } from '../panels/files.ts';
import type { Session } from '../session.ts';
import { tell } from '../ui/popover.ts';
import { ModelBench } from './bench.ts';
import type { BenchHands } from './bench.ts';
import type { ModelStage } from './stage.ts';

const named = (path: string): string => path.replace(/^assets\//, '');

/** A file of the project as a model, whatever it was made in. */
export async function modelIn(session: Session, path: string): Promise<Model> {
  const blob = session.assets.get(path);
  if (blob === undefined) throw new Error(`${named(path)} is not there any more`);
  const { readDrft, sourceOf } = await import('@driftengine/drft');
  const bytes = await blob.arrayBuffer();
  if (/\.drft$/i.test(path)) return sourceOf(readDrft(bytes));
  const { convertModel, siblingsOf } = await import('@driftengine/game/player');
  const beside: Record<string, ArrayBuffer> = {};
  for (const one of siblingsOf(session.project, path)) {
    const file = session.assets.get(one);
    if (file !== undefined) beside[one.split('/').at(-1) ?? one] = await file.arrayBuffer();
  }
  return sourceOf(readDrft(await convertModel({ name: path, bytes, beside })));
}

/** A model as the bytes of a `.drft`, packed for a player to download. */
export async function drftOf(model: Model): Promise<Uint8Array<ArrayBuffer>> {
  const [{ packChunk, writeDrft }, { packing }] = await Promise.all([
    import('@driftengine/drft'),
    import('@driftengine/assets'),
  ]);
  const pack = model.meshes.every((mesh) => 'positions' in mesh)
    ? packing(model.meshes as readonly MeshData[])
    : { pack: packChunk };
  return new Uint8Array(writeDrft({ ...model, ...pack }));
}

/** Keep a model in the project. Answers the path it has. */
export async function keepModel(
  session: Session,
  model: Model,
  path: string | null,
  name: string,
): Promise<string> {
  const blob = new Blob([await drftOf(model)]);
  if (path !== null && /\.drft$/i.test(path)) {
    await session.putFile(path, blob);
    if (session.project.assets[path]?.size !== blob.size)
      session.change({
        label: `Change ${named(path)}`,
        edits: [{ set: ['assets', path, 'size'], to: blob.size }],
      });
    return path;
  }
  const kept = await session.addAsset(
    `${path === null ? name : named(path).replace(/\.[^.]+$/, '')}.drft`,
    blob,
    'model',
  );
  if (path === null) return kept;
  const { credit } = session.project.assets[path] ?? {};
  const users = referencesIn(session.project).filter(
    (one) => one.kind === 'asset' && one.value === path,
  );
  session.change({
    label: `Use ${named(kept)} for ${named(path)}`,
    edits: [
      ...users.map((one) => ({ set: one.path, to: kept })),
      ...(credit === undefined ? [] : [{ set: ['assets', kept, 'credit'], to: credit }]),
    ],
  });
  return kept;
}

export async function shrunk(
  { name, codec, bytes, width, height }: DrftTextureSource,
  most: number,
): Promise<DrftTextureSource | null> {
  if (Math.max(width, height) <= most) return null;
  const { imageTypeOf } = await import('./pictures.ts');
  const type = imageTypeOf(codec);
  if (type === null) {
    tell(`${name} is packed for a graphics card, and stays as it is`);
    return null;
  }
  const share = most / Math.max(width, height);
  const [wide, high] = [
    Math.max(1, Math.round(width * share)),
    Math.max(1, Math.round(height * share)),
  ];
  const image = await createImageBitmap(new Blob([bytes.slice()], { type }), {
    resizeWidth: wide,
    resizeHeight: high,
    resizeQuality: 'high',
    premultiplyAlpha: 'none',
    colorSpaceConversion: 'none',
  });
  const canvas = new OffscreenCanvas(wide, high);
  canvas.getContext('2d')!.drawImage(image, 0, 0);
  image.close();
  const blob = await canvas.convertToBlob(type === 'image/png' ? { type } : { type, quality: 0.9 });
  return {
    name,
    codec,
    width: wide,
    height: high,
    bytes: new Uint8Array(await blob.arrayBuffer()),
  };
}

/** A picture as its texels, decoded by the browser. */
export async function texelsOf({ codec, bytes, name }: DrftTextureSource): Promise<{
  readonly rgba: Uint8Array;
  readonly width: number;
  readonly height: number;
}> {
  const { imageTypeOf } = await import('./pictures.ts');
  const type = imageTypeOf(codec);
  if (type === null)
    throw new Error(`${name} is packed for a graphics card, and its texels are not read here`);
  const image = await createImageBitmap(new Blob([bytes.slice()], { type }), {
    premultiplyAlpha: 'none',
    colorSpaceConversion: 'none',
  });
  const { width, height } = image;
  const context = new OffscreenCanvas(width, height).getContext('2d')!;
  context.drawImage(image, 0, 0);
  image.close();
  const { data } = context.getImageData(0, 0, width, height);
  return { rgba: new Uint8Array(data.buffer), width, height };
}

/** What a step may ask of a project in a browser. */
const handsOf = (session: Session, note: (line: string) => void): ModelHands => ({
  note,
  read: async (file) => {
    const blob = session.assets.get(file) ?? session.assets.get(`assets/${file}`);
    if (blob === undefined) throw new Error(`${file} is not in the project`);
    return new Uint8Array(await blob.arrayBuffer());
  },
  open: (file) =>
    modelIn(session, session.assets.get(file) === undefined ? `assets/${file}` : file),
  texels: texelsOf,
  shrink: shrunk,
  png: pngOf,
  light: async (one, plan) => (await import('./lighting.ts')).lit(one, plan, note),
});

/** The steps of a model as a file, and out of one. */
export const stepsOut = (
  name: string,
  from: () => string | null,
): Pick<BenchHands, 'giveSteps' | 'takeSteps'> => ({
  giveSteps: (steps) => {
    const file = from();
    saveFile(
      new Blob([
        `${JSON.stringify({ ...(file === null ? {} : { from: file }), steps }, null, 2)}\n`,
      ]),
      `${name}.steps.json`,
    );
  },
  takeSteps: async () => {
    const [file] = await chooseFiles('.json', false);
    if (file === undefined) return null;
    const said = JSON.parse(await file.text()) as
      readonly Told[] | { readonly steps?: readonly Told[] };
    const steps = Array.isArray(said) ? said : (said as { readonly steps?: readonly Told[] }).steps;
    if (!Array.isArray(steps)) throw new Error('That file holds no steps');
    return steps as readonly Told[];
  },
});

/** Texels as a PNG, by the page's own encoder. */
export async function pngOf(width: number, height: number, rgba: Uint8Array): Promise<Uint8Array> {
  const canvas = new OffscreenCanvas(width, height);
  canvas
    .getContext('2d')!
    .putImageData(new ImageData(new Uint8ClampedArray(rgba.slice().buffer), width, height), 0, 0);
  return new Uint8Array(await (await canvas.convertToBlob({ type: 'image/png' })).arrayBuffer());
}

export interface Opened {
  readonly bench: ModelBench;
  /** What it is kept as now. */
  readonly path: () => string | null;
}

export async function openModel(
  session: Session,
  path: string | null,
  name: string,
  stage: () => ModelStage,
  kept: (path: string) => void,
): Promise<Opened> {
  let at = path;
  let isKeeping = false;
  const model = path === null ? null : await modelIn(session, path);
  const bench = new ModelBench(
    model,
    name,
    {
      ...handsOf(session, (line) => tell(line.replace(/^./, (one) => one.toUpperCase()))),
      parts: () => [],
      file: async (what) => {
        const [file] = await chooseFiles(
          what === 'font' ? '.ttf,.otf' : '.png,.jpg,.jpeg,.webp',
          false,
        );
        return file === undefined
          ? null
          : session.addAsset(file.name, file, what === 'font' ? 'other' : 'image');
      },
      keep: async (one) => {
        isKeeping = true;
        try {
          at = await keepModel(session, one, at, name);
        } finally {
          isKeeping = false;
        }
        kept(at);
        tell(`Kept as ${named(at)}`, 'good');
      },
      give: async (one, as) => {
        const { readDrft, writeDrft } = await import('@driftengine/drft');
        if (as === 'drft') return saveFile(new Blob([await drftOf(one)]), `${name}.drft`);
        const { drftToGlb } = await import('@driftengine/assets');
        const { glb, warnings } = drftToGlb(readDrft(writeDrft(one)), { encodePng: storedPng });
        saveFile(new Blob([glb.slice()]), `${name}.glb`);
        for (const warning of warnings.slice(0, 2)) tell(warning);
      },
      ...stepsOut(name, () => (at === null ? null : named(at))),
    },
    stage,
  );
  /* The file brought in again, by somebody or by the folder it is followed in: what was done is done to that one. */
  const drop = session.on('replaced', (which) => {
    if (which !== path || path === null || isKeeping) return;
    void modelIn(session, path)
      .then((one) => bench.renew(one))
      .catch((error: unknown) =>
        tell(error instanceof Error ? error.message : String(error), 'bad'),
      );
  });
  bench.onEnd(drop);
  return { bench, path: () => at };
}

/** What an agent asks of a model: steps done on it, where it is kept, what is in it then, and its pictures. */
export async function workOn(
  session: Session,
  { file, name, steps, as, from, part }: ModelAsked,
): Promise<ModelMade> {
  const [{ EMPTY, SHOWN, allDone, describe, inWords }, { photographed }] = await Promise.all([
    import('@driftengine/cli/model'),
    import('./photographs.ts'),
  ]);
  const notes: string[] = [];
  const begun =
    file === null ? { ...EMPTY, head: { ...EMPTY.head, name } } : await modelIn(session, file);
  let made: Model;
  try {
    made = await allDone(
      begun,
      steps,
      handsOf(session, (line) => notes.push(line)),
    );
  } catch (error) {
    /* A refusal says what to do about it, and an agent can. */
    throw new Error(
      error instanceof Error && 'sentence' in error
        ? String(error.sentence)
        : error instanceof Error
          ? error.message
          : String(error),
    );
  }
  if (made.meshes.length === 0)
    throw new Error('Nothing is left in the model, so it was not kept.');
  const path = steps.length === 0 ? null : await keepModel(session, made, file, name);
  const how = (as in SHOWN ? as : 'look') as keyof typeof SHOWN;
  const sides =
    from === undefined
      ? ([
          [35, 18],
          [215, 30],
        ] as const)
      : [[from[0] ?? 35, from[1] ?? 18] as const];
  const pictures = await photographed(made, {
    how,
    sides,
    ...(part === undefined ? {} : { part }),
  }).catch((error: unknown) => {
    notes.push(
      `No picture could be taken: ${error instanceof Error ? error.message : String(error)}`,
    );
    return [];
  });
  const size =
    (path === null ? session.assets.get(file ?? '') : session.assets.get(path))?.size ?? 0;
  return {
    path,
    said: inWords(describe(made), named(path ?? file ?? name), size, 60).join('\n'),
    notes,
    pictures,
  };
}
