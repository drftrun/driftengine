/**
 * What a part looks like: its colour, how rough, how much of a metal, how it glows, and the pictures it wears.
 *
 * A mesh holds these for each of its vertices, so that parts that differ in nothing else are drawn together, and its surface holds them
 * once more for whoever reads the file. A step changes both, or the picture and the file would say two different things.
 */
import type { DrftMaterial, DrftTextureSource, MeshData } from '@driftengine/drft';
import { CODEC_JPEG, CODEC_PNG, CODEC_WEBP } from '@driftengine/drft';
import { PATTERNS, describeImage, surfacePattern } from '@driftengine/assets';
import { wrapped } from './wrap.ts';
import { Refusal } from '../task.ts';
import { PLAIN, arranged, meant, namesOf, withMeshes, without } from './parts.ts';
import { threadsIn, threadsKept } from './garment/threads.ts';
import {
  type Fields,
  type Given,
  type Model,
  type ModelHands,
  type Step,
  type Triple,
  defineStep,
  meshOf,
} from './step.ts';

export const LOOKS = {
  colour: { kind: 'colour', about: 'Its colour, as "#8a5a33"' },
  roughness: { kind: 'number', least: 0, most: 1, about: '0 is a mirror, 1 is chalk' },
  metal: { kind: 'number', least: 0, most: 1, about: '1 for a metal' },
  glow: { kind: 'number', least: 0, most: 100, about: 'How strongly it shines of itself' },
  'glow-colour': { kind: 'colour', about: 'In which colour it shines: its own where left out' },
} as const satisfies Fields;
type Looks = Given<typeof LOOKS>;

const filled = (count: number, value: number): Float32Array => new Float32Array(count).fill(value);
const painted = (count: number, colour: Triple): Float32Array =>
  Float32Array.from({ length: count * 3 }, (_, i) => colour[i % 3]!);

/** A mesh and its surface with a look put on them. What was painted on the mesh stays in its shades under a new colour. */
export function looking(
  mesh: MeshData,
  material: DrftMaterial,
  look: Looks,
): { readonly mesh: MeshData; readonly material: DrftMaterial } {
  const count = mesh.positions.length / 3;
  const { colour, roughness, metal, glow, 'glow-colour': glowColour } = look;
  let [next, surface] = [mesh, material];
  if (colour !== undefined) {
    const was = material.color;
    /* Shades are what a vertex has beyond its surface's colour; where that has none of a channel there is nothing to tell them by. */
    const shades = (i: number): number => (was[i % 3]! > 1e-4 ? mesh.colors[i]! / was[i % 3]! : 1);
    next = {
      ...next,
      colors: Float32Array.from(mesh.colors, (_, i) => shades(i) * colour[i % 3]!),
    };
    surface = { ...surface, color: colour };
  }
  if (roughness !== undefined) {
    next = { ...next, roughness: filled(count, roughness) };
    /* Where a picture says how rough it is, the number is by how much. */
    surface =
      surface.ormMap >= 0 ? { ...surface, roughnessScale: roughness } : { ...surface, roughness };
  }
  if (metal !== undefined) {
    if (surface.ormMap >= 0) surface = { ...surface, metallicScale: metal };
    else {
      next = { ...next, specular: filled(count, surface.albedo >= 0 ? 0 : metal) };
      surface = { ...surface, specular: surface.albedo >= 0 ? 0 : metal, reflectivity: metal };
    }
  }
  if (glow !== undefined || glowColour !== undefined) {
    const strong = glow ?? (material.emissive > 0 ? material.emissive : 1);
    const shines =
      glowColour ??
      (material.emissive > 0 && material.emissiveColor[0] >= 0 ? material.emissiveColor : null);
    next = {
      ...next,
      emissive: filled(count, strong),
      emissiveColor: painted(count, shines ?? [-1, -1, -1]),
    };
    surface = { ...surface, emissive: strong, emissiveColor: shines ?? [-1, -1, -1] };
  }
  return { mesh: next, material: surface };
}

/** What the step "surface" would have to be told for a part to look as it does. */
export function looksOf(model: Model, part: number): Readonly<Record<string, unknown>> {
  const one = surfacesOf(model)[part];
  if (one === undefined) return {};
  const hex = (light: readonly number[]): string =>
    `#${light
      .map((x) =>
        Math.round(
          255 *
            Math.min(1, Math.max(0, x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055)),
        )
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')}`;
  const hasMap = one.ormMap >= 0;
  return {
    colour: hex(one.color),
    roughness: Math.round((hasMap ? one.roughnessScale : one.roughness) * 1000) / 1000,
    metal: Math.round((hasMap ? one.metallicScale : one.reflectivity) * 1000) / 1000,
    glow: Math.round(one.emissive * 1000) / 1000,
    ...(one.emissive > 0 && one.emissiveColor[0] >= 0
      ? { 'glow-colour': hex(one.emissiveColor) }
      : {}),
    name: one.name,
    opacity: Math.round(one.opacity * 1000) / 1000,
    holes: Math.round(one.cutout * 1000) / 1000,
    'both-sides': one.doubleSided === true,
    glass: Math.round((one.transmission ?? 0) * 1000) / 1000,
    frost: Math.round((one.frost ?? 0) * 1000) / 1000,
  };
}

/** Every surface of a model, one for each of its parts as the format has it. */
export const surfacesOf = (model: Model): readonly DrftMaterial[] =>
  model.materials ?? model.meshes.map((_, i) => ({ ...PLAIN, name: `part ${i}` }));

const SLOTS = {
  colour: 'albedo',
  normal: 'normalMap',
  'rough and metal': 'ormMap',
  glow: 'emissiveMap',
} as const;
type Slot = (typeof SLOTS)[keyof typeof SLOTS];
const SLOT_FIELDS: readonly Slot[] = Object.values(SLOTS);

/** Only the pictures that something wears, and every surface pointing at them where they are now. */
export function onlyWorn(model: Model): Model {
  if (model.textures === undefined || model.materials === undefined) return model;
  const worn = [
    ...new Set(
      model.materials.flatMap((one) => [
        ...SLOT_FIELDS.map((slot) => one[slot]),
        one.finish?.coatMap ?? -1,
        one.finish?.sheenMap ?? -1,
      ]),
    ),
  ]
    .filter((at) => at >= 0)
    .sort((a, b) => a - b);
  if (worn.length === model.textures.length) return model;
  const to = (at: number): number => (at < 0 ? -1 : worn.indexOf(at));
  return without({
    ...model,
    textures: worn.length === 0 ? undefined : worn.map((at) => model.textures![at]!),
    materials: model.materials.map((one) => ({
      ...one,
      ...Object.fromEntries(SLOT_FIELDS.map((slot) => [slot, to(one[slot])])),
      ...(one.finish == null
        ? {}
        : {
            finish: {
              ...one.finish,
              coatMap: to(one.finish.coatMap),
              sheenMap: to(one.finish.sheenMap),
            },
          }),
    })),
  });
}

/** A picture file as a `.drft` holds it. */
export function pictureOf(name: string, bytes: Uint8Array): DrftTextureSource {
  const { width, height, codec } = describeImage(bytes) ?? {};
  if (
    codec === undefined ||
    ![CODEC_PNG, CODEC_JPEG, CODEC_WEBP].includes(codec) ||
    width === undefined ||
    height === undefined
  )
    throw new Refusal('It is no picture a .drft can hold', {
      where: name,
      fix: 'Give a .png, a .jpg or a .webp',
    });
  return { name: name.split(/[/\\]/).at(-1)!, codec, width, height, bytes };
}

const wear = defineStep({
  name: 'surface',
  group: 'surface',
  title: 'Surface',
  about:
    'How parts look: colour, roughness, metal, glow, glass, holes, both sides. What is not said stays',
  fields: {
    what: { kind: 'parts', about: 'Which parts, or all of them' },
    ...LOOKS,
    name: { kind: 'text', about: 'What the surface is called' },
    opacity: { kind: 'number', least: 0, most: 1, about: '1 is solid, less is seen through' },
    holes: {
      kind: 'number',
      least: 0,
      most: 1,
      about:
        'Where its picture is clearer than this it is not there at all: 0.5 for leaves and fences, 0 for none',
    },
    'both-sides': { kind: 'flag', about: 'Seen from behind as well: a leaf, a curtain, a flag' },
    glass: { kind: 'number', least: 0, most: 1, about: 'How much light goes through, 0 for none' },
    frost: { kind: 'number', least: 0, most: 1, about: 'How milky that glass is' },
  },
  example: { what: 'door', colour: '#5b3a21', roughness: 0.6 },
  run(model, { what, name, opacity, holes, 'both-sides': both, glass, frost, ...look }) {
    const surfaces = [...surfacesOf(model)];
    const made = new Map<number, MeshData>();
    for (const part of meant(model, what)) {
      const { mesh, material } = looking(meshOf(model, part), surfaces[part]!, look);
      if (mesh !== model.meshes[part]) made.set(part, mesh);
      surfaces[part] = {
        ...material,
        ...(name === undefined ? {} : { name }),
        ...(opacity === undefined
          ? {}
          : { opacity, blend: opacity < 1 || (material.transmission ?? 0) > 0 }),
        ...(holes === undefined ? {} : { cutout: holes }),
        ...(both === undefined ? {} : { doubleSided: both }),
        ...(glass === undefined
          ? {}
          : { transmission: glass, blend: glass > 0 || (opacity ?? material.opacity) < 1 }),
        ...(frost === undefined ? {} : { frost }),
      };
    }
    return withMeshes({ ...model, materials: surfaces }, made, true);
  },
});

const picture = defineStep({
  name: 'picture',
  group: 'surface',
  title: 'Put a picture on',
  about:
    'A picture on parts: their colour, their fine relief, how rough and metal they are, or where they glow. "none" takes it off',
  fields: {
    what: { kind: 'parts', about: 'Which parts, or all of them' },
    file: { kind: 'file', needed: true, about: 'A .png, .jpg or .webp, or "none"' },
    as: {
      kind: 'choice',
      of: ['colour', 'normal', 'rough and metal', 'glow'],
      otherwise: 'colour',
      about:
        'What it says of the surface. "rough and metal" holds shade in red, roughness in green and metal in blue',
    },
  },
  example: { what: 'wall', file: 'bricks.png' },
  async run(model, { what, file, as }, { read }) {
    const slot = SLOTS[as];
    const parts = meant(model, what);
    const names = namesOf(model);
    let textures = [...(model.textures ?? [])];
    let at = -1;
    if (file !== 'none') {
      if (read === undefined) throw new Refusal('There is nowhere to read a picture from');
      const bare = parts.filter((part) => meshOf(model, part).uvs === undefined);
      if (bare.length > 0)
        throw new Refusal(`"${names[bare[0]!]}" has no coordinates for a picture`, {
          fix: 'Lay it out first: { "do": "wrap", "what": "…" }',
        });
      const made = pictureOf(file, await read(file));
      at = textures.findIndex(
        ({ name, bytes }) =>
          name === made.name &&
          bytes.length === made.bytes.length &&
          bytes.every((byte, i) => byte === made.bytes[i]),
      );
      if (at < 0) {
        at = textures.length;
        textures = [...textures, made];
      }
    }
    const chosen = new Set(parts);
    const materials = surfacesOf(model).map((one, i) =>
      !chosen.has(i)
        ? one
        : {
            ...one,
            [slot]: at,
            ...(slot === 'ormMap' && at >= 0
              ? { roughnessScale: 1, metallicScale: 1, occlusionStrength: 1 }
              : {}),
          },
    );
    return onlyWorn(
      without({ ...model, materials, textures: textures.length === 0 ? undefined : textures }),
    );
  },
});

const pattern = defineStep({
  name: 'pattern',
  group: 'surface',
  title: 'Bricks, planks and the rest',
  about:
    'A surface made from numbers: its colour, its relief and how rough it is, laid out in metres, so a brick is as long on every wall. Another seed is another wall of the same bricks',
  fields: {
    what: { kind: 'parts', about: 'Which parts, or all of them' },
    of: {
      kind: 'choice',
      of: Object.keys(PATTERNS) as (keyof typeof PATTERNS)[],
      needed: true,
      about: 'Which surface',
    },
    colour: {
      kind: 'colour',
      about: 'The colour it is a pattern of: the one the parts have where left out',
    },
    seed: { kind: 'number', otherwise: 0, about: 'Another number is another one of its kind' },
    wear: {
      kind: 'number',
      least: 0,
      most: 1,
      otherwise: 0,
      about: 'What years have done to it: edges rubbed, dirt in the hollows, streaks',
    },
    size: {
      kind: 'number',
      least: 32,
      most: 4096,
      otherwise: 512,
      about: 'Texels a side of its pictures',
    },
    larger: {
      kind: 'number',
      least: 0.01,
      most: 100,
      otherwise: 1,
      about: 'So many times as large as it is',
    },
  },
  example: { what: 'wall', of: 'bricks', colour: '#a2583f', wear: 0.4 },
  async run(model, { what, of, colour, seed, wear, size, larger }, { png }) {
    if (png === undefined) throw new Refusal('There is nothing here that writes a picture');
    const side = 2 ** Math.round(Math.log2(size));
    const made = surfacePattern(of, { size: side, seed, wear });
    const parts = meant(model, what);
    const name = `${of}${seed === 0 ? '' : `-${seed}`}${wear === 0 ? '' : `-worn${Math.round(wear * 100)}`}-${side}`;
    const flat = new Uint8Array(made.normal);
    for (let i = 3; i < flat.length; i += 4) flat[i] = 255;
    let textures = [...(model.textures ?? [])];
    const put = async (kind: string, rgba: Uint8Array | Uint8ClampedArray): Promise<number> => {
      const own = `${name}-${kind}.png`;
      const there = textures.findIndex((one) => one.name === own);
      if (there >= 0) return there;
      textures = [
        ...textures,
        {
          name: own,
          codec: CODEC_PNG,
          width: side,
          height: side,
          bytes: await png(side, side, new Uint8Array(rgba.buffer, rgba.byteOffset, rgba.length)),
        },
      ];
      return textures.length - 1;
    };
    const [albedo, normalMap, ormMap] = [
      await put('colour', made.color),
      await put('normal', flat),
      await put('orm', made.orm),
    ];
    const surfaces = [...surfacesOf(model)];
    const meshes = new Map<number, MeshData>();
    let data = model.data;
    for (const part of parts) {
      const was = surfaces[part]!;
      /* Cloth has coordinates of its own, along its threads; anything else is laid on from whichever side each place looks. */
      const threads = threadsIn(data, was.name);
      const { mesh, material } = looking(
        threads === null ? wrapped(meshOf(model, part), 1) : meshOf(model, part),
        {
          ...was,
          albedo,
          normalMap,
          ormMap,
          roughnessScale: 1,
          metallicScale: was.reflectivity > 0 ? 1 : 0,
          occlusionStrength: 1,
        },
        colour === undefined ? {} : { colour },
      );
      const uvs = (mesh.uvs as Float32Array).map(
        (x, i) => (x * (threads?.[i % 2] ?? 1)) / ((made.metres[i % 2] as number) * larger),
      );
      if (threads !== null)
        data = threadsKept(data, was.name, [made.metres[0] * larger, made.metres[1] * larger]);
      meshes.set(part, { ...mesh, uvs });
      surfaces[part] = { ...material, name: was.name === '' ? of : was.name };
    }
    return onlyWorn(
      withMeshes(
        { ...model, ...(data === undefined ? {} : { data }), materials: surfaces, textures },
        meshes,
        true,
      ),
    );
  },
});

const pictures = defineStep({
  name: 'pictures',
  group: 'surface',
  title: 'Smaller pictures',
  about: 'Every picture with neither side longer than so many texels',
  fields: {
    most: {
      kind: 'number',
      least: 1,
      most: 16384,
      needed: true,
      about: 'Texels along the longer side: 1024 is much for a chair',
    },
  },
  example: { most: 1024 },
  async run(model, { most }, { shrink, note }) {
    if (shrink === undefined)
      throw new Refusal('There is nothing here that makes a picture smaller');
    let count = 0;
    const textures = await Promise.all(
      (model.textures ?? []).map(async (one) => {
        const small = await shrink(one, most);
        if (small !== null) count += 1;
        return small ?? one;
      }),
    );
    note?.(`${count} of ${textures.length} pictures are smaller now`);
    return textures.length === 0 ? model : { ...model, textures };
  },
});

const paint = defineStep({
  name: 'paint',
  group: 'surface',
  title: 'Shade by height',
  about:
    'A colour that parts take on towards their foot or their top, over the one they have: dirt, moss, snow, a sunburnt edge',
  fields: {
    what: { kind: 'parts', about: 'Which parts, or all of them' },
    colour: { kind: 'colour', needed: true, about: 'What they take on' },
    from: {
      kind: 'choice',
      of: ['foot', 'top', 'above', 'below'],
      otherwise: 'foot',
      about: 'From where: the foot or the top of the parts, or on what faces up or down',
    },
    reach: {
      kind: 'number',
      least: 0,
      unit: 'm',
      about: 'How far it reaches, half of their height where left out',
    },
    strength: { kind: 'number', otherwise: 1, least: 0, most: 1, about: '1 where it is strongest' },
  },
  example: { what: 'wall*', colour: '#4a4a32', from: 'foot', reach: 0.8, strength: 0.7 },
  run(model, { what, colour, from, reach, strength }) {
    const made = new Map<number, MeshData>();
    const parts = meant(model, what);
    let [low, high] = [Infinity, -Infinity];
    for (const part of parts)
      for (let i = 1, { positions } = meshOf(model, part); i < positions.length; i += 3)
        [low, high] = [Math.min(low, positions[i]!), Math.max(high, positions[i]!)];
    const far = reach ?? (high - low) / 2;
    for (const part of parts) {
      const mesh = meshOf(model, part);
      const colors = mesh.colors.slice();
      for (let i = 0; i < colors.length; i += 3) {
        const y = mesh.positions[i + 1]!;
        const up = mesh.normals[i + 1]!;
        const along =
          from === 'foot'
            ? (y - low) / far
            : from === 'top'
              ? (high - y) / far
              : from === 'above'
                ? 1 - up
                : 1 + up;
        const share = strength * (1 - Math.min(1, Math.max(0, along))) ** 2;
        for (let c = 0; c < 3; c++)
          colors[i + c] = colors[i + c]! * (1 - share) + colour[c]! * share;
      }
      made.set(part, { ...mesh, colors });
    }
    return withMeshes(model, made, true);
  },
});

/** The parts of a model in the order they were, without those named. */
export const leaving = (model: Model, parts: readonly number[]): Model => {
  const gone = new Set(parts);
  return onlyWorn(
    arranged(
      model,
      model.meshes.flatMap((_, i) => (gone.has(i) ? [] : [i])),
    ),
  );
};

export const SURFACE_STEPS: readonly Step[] = [wear, pattern, picture, pictures, paint];
export type { ModelHands };
