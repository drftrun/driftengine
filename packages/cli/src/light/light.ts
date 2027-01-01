/**
 * A level file given its light: read, baked with `@driftengine/light` on every core there is, and written with its pages in it.
 *
 * What was traced is kept by what it was made from, the level, its lights and how fine it was asked for. So whoever then changes a
 * strength or a tint waits a second and not minutes, and an unchanged level is not baked twice.
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  type DrftAsset,
  type DrftSource,
  dataNamed,
  movedSince,
  LIGHT_FINE,
  packChunk,
  readDrft,
  sourceOf,
  writeDrft,
} from '@driftengine/drft';
import {
  type BakeMesh,
  type BakePicture,
  type BakedLight,
  type Grade,
  type LightBefore,
  type LightPlan,
  bakeLight,
  checkPlan,
  grade,
  gradeSamples,
  heldBy,
  takeCorners,
  withCorners,
  levelOf,
  litLevel,
  packBefore,
  packParts,
  placesOver,
  unpackBefore,
  switchedLight,
  unpackParts,
  without,
} from '@driftengine/light';
import { packing } from '@driftengine/assets';
import { bakeFile } from '../bake/bake.ts';
import { cacheOf, keyOf, writeWhole } from '../cache.ts';
import { decodePicture, readLight } from '../pictures.ts';
import { Refusal } from '../task.ts';
import { version } from '../version.ts';
import { say, warn } from '../voice.ts';

export interface LightGiven {
  readonly out?: string;
  readonly lights?: string;
  readonly around?: readonly string[];
  readonly only?: readonly string[];
  readonly density?: number;
  readonly page?: number;
  readonly pages?: number;
  readonly 'when-full'?: 'more pages' | 'fewer texels';
  readonly rays?: number;
  readonly bounces?: number;
  readonly seed?: number;
  readonly threads?: number;
  readonly grade?: string;
  readonly samples?: string;
  readonly parts?: string;
  readonly changed?: boolean;
  readonly reach?: number;
  readonly check?: boolean;
  readonly exact?: boolean;
  readonly smallest?: boolean;
}

/** `--lights` as it is written: a sky may name a picture, and places in the air may be listed. */
interface LightFile extends Omit<LightPlan, 'sky'> {
  readonly sky?: {
    readonly above?: readonly [number, number, number];
    readonly below?: readonly [number, number, number];
    readonly picture?: string;
    readonly strength?: number;
  };
  readonly samples?:
    | {
        readonly apart?: number;
        readonly heights?: readonly number[];
        readonly at?: readonly (readonly [number, number, number])[];
      }
    | false;
}

export interface Lit {
  readonly file: string;
  readonly bytes: number;
  readonly pages: readonly string[];
  readonly density: number;
  readonly full: number;
  readonly charts: number;
  readonly texels: number;
  readonly samples: number;
  readonly seconds: number;
  readonly traced: boolean;
}

export async function lightFile(named: string, told: LightGiven, root: string): Promise<Lit> {
  const began = performance.now();
  const input = await asDrft(named, root);
  const asset = open(input, named);
  const plan = await planOf(told.lights, root);
  const beside = [
    ...(told.around ?? []).map((file) => ({ file, role: 'around' as const })),
    ...(told.only ?? []).map((file) => ({ file, role: 'only' as const })),
  ];
  const files = [input, ...beside.map(({ file }) => path.resolve(root, file)), ...plan.files];
  const settings = {
    plan: plan.said,
    roles: beside.map(({ role }) => role),
    ...pick(told, ['density', 'page', 'pages', 'when-full', 'rays', 'bounces', 'seed', 'samples']),
    /* What was traced in parts is never taken for a whole one. */
    ...(told.changed === true ? { changed: true } : {}),
  };
  const key = keyOf('light', { version, files, settings });
  const folder = path.join(cacheOf(root), 'light');
  const levelAt = path.join(folder, `${key}.drft`);
  const partsAt =
    told.parts === undefined ? path.join(folder, `${key}.parts`) : path.resolve(root, told.parts);
  if (
    told.parts !== undefined &&
    statSync(partsAt, { throwIfNoEntry: false })?.isDirectory() === true
  )
    throw new Refusal(`${told.parts} is a folder`, {
      fix: `Name a file in it: --parts ${path.join(told.parts, 'level.parts')}`,
    });
  const wished =
    told.grade === undefined ? {} : (json(path.resolve(root, told.grade), told.grade) as Graded);
  /* One for each level, whatever is in it: what the next bake of it may begin from. */
  const beforeAt = path.join(
    folder,
    `${createHash('sha256').update(path.resolve(root, named)).digest('hex').slice(0, 16)}.before`,
  );
  const isKept = existsSync(levelAt) && existsSync(partsAt);
  if (!isKept) {
    const before =
      told.changed === true && existsSync(beforeAt) ? unpackBefore(whole(beforeAt)) : undefined;
    if (told.changed === true && before === undefined)
      say('  it was not baked here before, so all of it is traced');
    const baked = await traced(asset, plan, beside, told, root, before);
    writeWhole(beforeAt, packBefore(baked.before));
    writeWhole(partsAt, packParts(baked.parts));
    writeWhole(
      levelAt,
      new Uint8Array(
        written(asset, litLevel(asset, baked), numbersOf(baked), madeFrom(plan.said, asset)),
      ),
    );
  } else say('  nothing it is made of has changed, so nothing is traced again');
  const parts = unpackParts(whole(partsAt));
  const level = readDrft(whole(levelAt));
  const { switched, ...graded } = ofThese(wished, parts.names);
  const isOut = without(graded, switched);
  let all;
  try {
    all = grade(parts, isOut);
  } catch (error) {
    throw new Refusal(
      error instanceof Error ? error.message : String(error),
      told.grade === undefined ? {} : { where: told.grade },
    );
  }
  const { pages, corners } = takeCorners(parts, all, level.meshes);
  const samples = gradeSamples(parts, isOut, heldBy(all));
  const over = switched.length === 0 ? null : switchedLight(level, parts, switched, graded, pages);
  for (const note of over?.notes ?? []) say(`  ${note}`);
  if (over !== null && corners.length > 0)
    say(
      `  ${corners.length} ${corners.length === 1 ? 'mesh has its' : 'meshes have their'} light at the corners, which has one strength: ${switched.join(', ')} ${switched.length === 1 ? 'is' : 'are'} left out there`,
    );
  const bytes = new Uint8Array(
    writeDrft({
      ...sourceOf(level, {
        lightPages: pages,
        ...over?.changed,
        data: withCorners(level.data, corners),
        ...(samples === null ? {} : { lightSamples: samples }),
      }),
      /* Rounded here and once: what was traced is kept to the bit, and so is a page in every file made of this one. */
      lightPrecision: {
        ...(told.exact === true ? {} : LIGHT_FINE),
        isSmallest: told.smallest === true,
      },
      ...(told.smallest === true ? packing(level.meshes, {}, true) : { pack: packChunk }),
    }),
  );
  const file = path.resolve(
    root,
    told.out ?? path.basename(named).replace(/(\.lit)?\.[^.]+$/, '.lit.drft'),
  );
  writeWhole(file, bytes);
  const numbers = JSON.parse(dataNamed(level.data, NUMBERS) as string) as {
    density: number;
    full: number;
    charts: number;
    texels: number;
  };
  const lit: Lit = {
    file: path.relative(root, file),
    bytes: bytes.length,
    pages: pages.map(({ width, height }) => `${width}x${height}`),
    ...numbers,
    samples: samples === null ? 0 : samples.positions.length / 3,
    seconds: Math.round((performance.now() - began) / 100) / 10,
    traced: !isKept,
  };
  say(
    `${lit.file}: ${(bytes.length / 1e6).toFixed(1)} MB, ${pages.length} ${pages.length === 1 ? 'page' : 'pages'} (${lit.pages.join(', ')}) at ` +
      `${lit.density.toFixed(1)} texels a metre, ${Math.round(lit.full * 100)}% full with ${lit.charts.toLocaleString('en-US')} ${lit.charts === 1 ? 'chart' : 'charts'}; ${lit.samples} places in the air; ${lit.seconds} s`,
  );
  if (samples === null)
    say(
      '  no light is kept in the air, so whatever moves in this level gets none of it: leave out --samples none for some',
    );
  return lit;
}

/** A grade as its file has it: with the groups of lamps that are to be switched by themselves while the game runs. */
type Graded = Grade & { readonly switched?: readonly string[] };

/** A grade with nothing in it of parts this light has not: one file may grade many rooms, and not every room has candles. */
function ofThese(
  wished: Graded,
  names: readonly string[],
): Grade & { readonly switched: readonly string[] } {
  const { switched = [] } = wished;
  if (!Array.isArray(switched) || switched.some((name) => typeof name !== 'string'))
    throw new Refusal('"switched" in the grade is a list of names', {
      fix: '"switched": ["shop", "office"], the groups of lamps in the lights that go on and off by themselves',
    });
  const known = <T>(of: Readonly<Record<string, T>> | undefined): Readonly<Record<string, T>> =>
    Object.fromEntries(Object.entries(of ?? {}).filter(([name]) => names.includes(name)));
  const not = [
    ...new Set([
      ...Object.keys(wished.strength ?? {}),
      ...Object.keys(wished.tint ?? {}),
      ...switched,
    ]),
  ].filter((name) => !names.includes(name));
  if (not.length > 0)
    warn(
      `the grade has ${not.map((name) => `"${name}"`).join(', ')}, and this light has ${names.join(', ')}`,
    );
  return {
    ...wished,
    strength: known(wished.strength),
    tint: known(wished.tint),
    switched: switched.filter((name) => names.includes(name)),
  };
}

const NUMBERS = 'driftengine light';
const FROM = 'driftengine light made from';

async function traced(
  asset: DrftAsset,
  plan: Planned,
  beside: readonly { file: string; role: 'around' | 'only' }[],
  told: LightGiven,
  root: string,
  before: LightBefore | undefined,
): Promise<BakedLight> {
  const level = levelOf(asset, plan.plan, await picturesOf(asset));
  const others: BakeMesh[] = [];
  for (const { file, role } of beside) {
    const other = open(await asDrft(file, root), file);
    const { scene } = levelOf(other, {}, await picturesOf(other));
    others.push(...scene.meshes.map((mesh) => ({ ...mesh, role })));
  }
  for (const note of level.notes) say(`  ${note}`);
  const { scene } = level;
  const shines =
    [scene.sun, scene.sky, scene.lamps?.length, scene.panels?.length].some(
      (one) => one !== null && one !== undefined && one !== 0,
    ) || scene.meshes.some(({ material }) => material?.glow?.some((x) => x > 0));
  if (!shines)
    throw new Refusal('Nothing shines in it: the file has no lamps and no surface that glows', {
      fix: `Write what does into a file and name it with --lights, as {"sun": {"toward": [0.4, 1, 0.3], "color": [3, 2.7, 2.3]}, "sky": {"above": [0.4, 0.5, 0.7], "below": [0.2, 0.2, 0.2]}}`,
    });
  const samples =
    told.samples === 'none' || plan.samples === false
      ? undefined
      : placesOf(asset, plan.samples, told.samples);
  /* The baker counts meshes; whoever reads it knows them by name. */
  const named = (text: string): string =>
    text.replace(/mesh (\d+)/g, (all, i: string) =>
      level.names[Number(i)] ? `"${level.names[Number(i)]}" (${all})` : all,
    );
  let last = 0;
  try {
    const baked = await bakeLight(
      { ...scene, meshes: [...scene.meshes, ...others] },
      {
        ...pick(told, ['density', 'page', 'pages', 'rays', 'bounces', 'seed']),
        ...(told['when-full'] === undefined ? {} : { whenFull: told['when-full'] }),
        threads: told.threads ?? Math.max(1, os.availableParallelism() - 1),
        ...(samples === undefined ? {} : { samples }),
        ...(before === undefined ? {} : { before }),
        ...(told.reach === undefined ? {} : { reach: told.reach }),
        onProgress: (step, done) => {
          if (step === 'cleaning' && done === 0) say('  cleaning');
          if (step !== 'tracing' || (done > 0 && Math.floor(done * 10) === last)) return;
          last = Math.floor(done * 10);
          say(done === 0 ? '  tracing' : `  tracing, ${last * 10}%`);
        },
      },
    );
    if (before !== undefined) {
      const { traced: again, texels } = baked.numbers;
      say(
        again === texels
          ? '  what lights all of it has changed, or how it is traced, so all of it was traced'
          : `  ${((again / texels) * 100).toFixed(again > 0 && again * 10 < texels ? 1 : 0)}% of it was traced again; light that comes a long way round is as it was. Bake it whole before players get it`,
      );
    }
    for (const note of baked.notes) warn(named(note));
    return { ...baked, binds: baked.binds.filter(({ mesh }) => mesh < asset.meshes.length) };
  } catch (error) {
    const said = error instanceof Error ? error.message : String(error);
    throw /lie on each other|does not fit/.test(said) ? new Refusal(named(said)) : error;
  }
}

/** `--check`: whether the light in a file lies where it was baked, and is of the lights it would be baked with now. */
export async function checkLight(
  named: string,
  told: LightGiven,
  root: string,
): Promise<{ readonly ok: boolean; readonly moved: readonly string[]; readonly older: boolean }> {
  const file = path.resolve(root, named);
  const asset = open(file, named);
  if (asset.lightBinds.length === 0)
    throw new Refusal('No light was baked into it', {
      where: named,
      fix: `driftengine light ${named}`,
    });
  const moved: string[] = [];
  for (const { mesh, places } of asset.lightBinds) {
    const far = movedSince(asset.meshes[mesh]!, places);
    if (far <= 0.02) continue;
    const name = asset.nodes.find((node) => node.mesh === mesh)?.name;
    moved.push(
      `${name === undefined || name === '' ? `mesh ${mesh}` : `"${name}"`} lies ${far === Infinity ? 'somewhere else' : `${far.toFixed(2)} m from where it was`} when its light was baked`,
    );
  }
  for (const line of moved) warn(line);
  if (moved.length > 0) say(`Bake it again: driftengine light ${named}`);
  let older = false;
  if (told.lights !== undefined && asset.data.some(({ name }) => name === FROM)) {
    older = dataNamed(asset.data, FROM) !== madeFrom((await planOf(told.lights, root)).said, asset);
    if (older) warn(`its light is older than ${told.lights} or than its own surfaces`);
  }
  if (moved.length === 0 && !older) say(`The light in ${named} lies where it was baked`);
  return { ok: moved.length === 0, moved, older };
}

interface Planned {
  readonly plan: LightPlan;
  readonly said: unknown;
  readonly files: readonly string[];
  readonly samples: LightFile['samples'];
}

async function planOf(named: string | undefined, root: string): Promise<Planned> {
  if (named === undefined) return { plan: {}, said: null, files: [], samples: undefined };
  const file = path.resolve(root, named);
  const said = json(file, named) as LightFile;
  try {
    checkPlan(said as LightPlan, { plan: ['samples'], sky: ['strength'] });
  } catch (error) {
    throw new Refusal(error instanceof Error ? error.message : String(error), { where: named });
  }
  const { sky, samples, ...rest } = said;
  if (sky?.picture === undefined) {
    const { above = [0, 0, 0], below = above, strength = 1 } = sky ?? {};
    const by = (c: readonly number[]): [number, number, number] =>
      c.map((x) => x * strength) as [number, number, number];
    return {
      plan: sky === undefined ? rest : { ...rest, sky: { above: by(above), below: by(below) } },
      said,
      files: [],
      samples,
    };
  }
  const picture = path.resolve(path.dirname(file), sky.picture);
  if (!existsSync(picture))
    throw new Refusal(`The sky's picture ${sky.picture} is not there`, { where: named });
  const { width, height, light } = await readLight(picture);
  const { strength = 1 } = sky;
  return {
    plan: {
      ...rest,
      sky: {
        above: [0, 0, 0],
        below: [0, 0, 0],
        picture: { width, height, light: light.map((x) => x * strength) },
      },
    },
    said,
    files: [picture],
    samples,
  };
}

function placesOf(
  asset: DrftAsset,
  said: Exclude<LightFile['samples'], false>,
  apart: string | undefined,
): Float32Array {
  if (said?.at !== undefined) return Float32Array.from(said.at.flat());
  const step = apart === undefined ? said?.apart : Number(apart);
  if (step !== undefined && !(step > 0))
    throw new Refusal(`--samples ${apart} is no distance`, {
      fix: 'Metres between two places, as --samples 1.5, or none',
    });
  const still = asset.meshes.filter(
    (mesh, i) => mesh.joints === undefined && !asset.kit.includes(i),
  );
  return placesOver(still, {
    ...(step === undefined ? {} : { apart: step }),
    ...(said?.heights === undefined ? {} : { heights: said.heights }),
  });
}

/** What light is made from besides where things are: lights and surfaces, to be told apart later. */
function madeFrom(plan: unknown, asset: DrftAsset): string {
  const hash = createHash('sha256').update(
    JSON.stringify([
      plan,
      asset.lights,
      asset.materials.map(({ albedo, cutout, doubleSided, transmission, opacity, tint }) => [
        albedo,
        cutout,
        doubleSided,
        transmission,
        opacity,
        tint,
      ]),
    ]),
  );
  for (const { bytes } of asset.textures) hash.update(bytes);
  return hash.digest('hex').slice(0, 32);
}

const numbersOf = ({ layout, numbers }: BakedLight): string =>
  JSON.stringify({
    density: layout.density,
    full: layout.full,
    charts: layout.charts,
    texels: numbers.texels,
  });

function written(asset: DrftAsset, source: DrftSource, numbers: string, from: string): ArrayBuffer {
  const others = asset.data.filter(({ name }) => name !== NUMBERS && name !== FROM);
  return writeDrft({
    ...source,
    data: [...others, { name: NUMBERS, values: numbers }, { name: FROM, values: from }],
    pack: packChunk,
  });
}

/** Every picture a surface has its colour or its metal from, decoded once. */
async function picturesOf(asset: DrftAsset): Promise<(texture: number) => BakePicture | null> {
  const known = new Map<number, BakePicture | null>();
  for (const { albedo, ormMap } of asset.materials)
    for (const i of [albedo, ormMap]) {
      const texture = asset.textures[i];
      if (texture === undefined || known.has(i)) continue;
      try {
        known.set(i, await decodePicture(texture));
      } catch (error) {
        warn(
          `the picture "${texture.name}" is taken for white: ${error instanceof Error ? error.message : String(error)}`,
        );
        known.set(i, null);
      }
    }
  return (texture) => known.get(texture) ?? null;
}

/** The file as a `.drft`: a model in another format is baked first, beside what is kept. */
async function asDrft(named: string, root: string): Promise<string> {
  const file = path.resolve(root, named);
  if (!existsSync(file))
    throw new Refusal(`${named} is not there`, {
      fix: 'Name a level: a .drft, or a model that can be made into one',
    });
  if (/\.drft$/i.test(named)) return file;
  const out = path.join(
    cacheOf(root),
    'light',
    `${keyOf('light-model', { version, files: [file] })}.model.drft`,
  );
  if (!existsSync(out)) await bakeFile(named, { out }, root);
  return out;
}

function open(file: string, named: string): DrftAsset {
  try {
    return readDrft(whole(file));
  } catch (error) {
    throw new Refusal(error instanceof Error ? error.message : String(error), { where: named });
  }
}

function whole(file: string): ArrayBuffer {
  const bytes = readFileSync(file);
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length) as ArrayBuffer;
}

function json(file: string, named: string): unknown {
  if (!existsSync(file)) throw new Refusal(`${named} is not there`);
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch (error) {
    throw new Refusal(error instanceof Error ? error.message : String(error), { where: named });
  }
}

function pick<T extends object, K extends keyof T>(from: T, names: readonly K[]): Pick<T, K> {
  return Object.fromEntries(
    names.filter((name) => from[name] !== undefined).map((name) => [name, from[name]]),
  ) as Pick<T, K>;
}
