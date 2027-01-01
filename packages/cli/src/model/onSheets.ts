/** The steps that give parts a picture of their own: every place of them once on one sheet, and a detailed part drawn onto a plain one. */
import { deriveTangentsFor } from '@driftengine/assets';
import { CODEC_PNG } from '@driftengine/drft';
import type { DrftMaterial, DrftTextureSource, MeshData } from '@driftengine/drft';
import { Refusal } from '../task.ts';
import { castOnto } from './cast.ts';
import { drawnAnew, overWeave } from './garment/drape.ts';
import type { Texels } from './garment/drape.ts';
import { overTexels, toldBefore } from './garment/overTexels.ts';
import type { Before } from './garment/overTexels.ts';
import { meant, namesOf } from './parts.ts';
import { onOneSheet } from './sheets.ts';
import { defineStep, meshOf } from './step.ts';
import type { ModelHands, Step } from './step.ts';
import { leaving, onlyWorn, surfacesOf } from './surface.ts';

/** Texels free round every piece of a sheet, and as many are filled beyond its edge. */
const FREE = 4;
const SIZE = {
  kind: 'number',
  least: 64,
  most: 4096,
  otherwise: 1024,
  about: 'Texels a side of its pictures',
} as const;
/** A picture's side as it is drawn: a power of two, which every card has the smaller ones of. */
const sideOf = (size: number): number => 2 ** Math.round(Math.log2(size));

const SLOTS = ['albedo', 'normalMap', 'ormMap', 'emissiveMap'] as const;
type Slot = (typeof SLOTS)[number];
/** What a part has where another one on the same sheet has a picture and it has none. */
function plainOf(
  slot: Slot,
  { roughness, ...one }: DrftMaterial,
): readonly [number, number, number, number] {
  if (slot === 'normalMap') return [128, 128, 255, 255];
  if (slot !== 'ormMap') return [255, 255, 255, 255];
  return [
    255,
    Math.round(Math.min(1, roughness) * 255),
    one.metallicScale > 0 && one.ormMap >= 0 ? 255 : 0,
    255,
  ];
}

/** What writes and reads pictures, or a refusal where a host has nothing for it. */
function handsOf({ png, texels }: ModelHands): {
  readonly write: NonNullable<ModelHands['png']>;
  readonly read: (picture: DrftTextureSource) => Promise<Texels>;
} {
  if (png === undefined) throw new Refusal('There is nothing here that writes a picture');
  return {
    write: png,
    read: async (picture) => {
      if (texels === undefined)
        throw new Refusal('There is nothing here that reads a picture', {
          fix: 'Do this step with "driftengine model", or before a picture is put on',
        });
      return texels(picture);
    },
  };
}

const unfold = defineStep({
  name: 'unfold',
  group: 'surface',
  isSlow: true,
  title: 'Every place once on one picture',
  about:
    'Parts cut into pieces that lie flat, each as large on the sheet as it is and pushed close by its outline: several parts share one sheet, and the pictures they had are drawn onto it. What "cast" and painting want, and "join" then makes them one',
  fields: { what: { kind: 'parts', needed: true, about: 'What goes on one sheet' }, size: SIZE },
  example: { what: 'jacket*', size: 2048 },
  async run(model, { what, size }, hands) {
    const side = sideOf(size);
    const parts = meant(model, what);
    const before = parts.map((part) => meshOf(model, part));
    before.forEach((mesh, i) => {
      if (mesh.lightmapUvs !== undefined)
        throw new Refusal(
          `"${namesOf(model)[parts[i]!]}" has its baked light already, which goes by how it is laid out`,
          {
            fix: 'Lay it out first and bake its light after',
          },
        );
      if (mesh.morphTargets !== undefined)
        throw new Refusal(
          `"${namesOf(model)[parts[i]!]}" has shapes it changes into, and their corners go with those it has`,
        );
    });
    const { meshes, density, full } = onOneSheet(before, { free: FREE / side });
    const surfaces = [...surfacesOf(model)];
    const textures: DrftTextureSource[] = [...(model.textures ?? [])];
    const own = meshes.map((mesh) => deriveTangentsFor(mesh));
    const has = SLOTS.filter((slot) => parts.some((part) => surfaces[part]![slot] >= 0));
    if (has.length > 0) {
      const { read, write } = handsOf(hands);
      const told = own.map((mesh, i) => drawnBefore(mesh, before[i]!, meshes[i]!, side));
      for (const slot of has) {
        const sheet = new Uint8Array(side * side * 4);
        for (let o = 0; o < side * side; o += 1)
          sheet.set(slot === 'normalMap' ? [128, 128, 255, 255] : [0, 0, 0, 255], o * 4);
        for (const [i, part] of parts.entries()) {
          const surface = surfaces[part]!;
          const { was, ran, seen } = told[i]!;
          const at = surface[slot];
          const flat = new Uint8Array(side * side * 4);
          const fill = plainOf(slot, surface);
          for (let o = 0; o < side * side; o += 1) flat.set(fill, o * 4);
          const folds = { width: side, height: side, was, ran, normal: flat };
          const drawn =
            at < 0
              ? flat
              : slot === 'normalMap'
                ? overWeave(folds as never, await read(textures[at]!))
                : drawnAnew(folds, await read(textures[at]!));
          /* How much of it each part goes by is drawn in, so that one surface does for all of them. */
          if (slot === 'ormMap' && at >= 0)
            for (let o = 0; o < drawn.length; o += 4) {
              drawn[o] = 255 - (255 - drawn[o]!) * surface.occlusionStrength;
              drawn[o + 1] = Math.min(255, drawn[o + 1]! * surface.roughnessScale);
              drawn[o + 2] = Math.min(255, drawn[o + 2]! * surface.metallicScale);
            }
          for (let o = 0; o < seen.length; o += 1)
            if (seen[o]! > 0) sheet.set(drawn.subarray(o * 4, o * 4 + 4), o * 4);
        }
        const bytes = await write(side, side, sheet);
        const name = `${namesOf(model)[parts[0]!] ?? 'sheet'}-${slot}.png`;
        const to = textures.push({ name, codec: CODEC_PNG, width: side, height: side, bytes }) - 1;
        for (const part of parts)
          surfaces[part] = {
            ...surfaces[part]!,
            [slot]: to,
            ...(slot === 'ormMap'
              ? { roughnessScale: 1, metallicScale: 1, occlusionStrength: 1 }
              : {}),
          };
      }
    }
    hands.note?.(
      `${parts.length} ${parts.length === 1 ? 'part' : 'parts'} on one sheet, ${Math.round(full * 100)} % of it used, ${Math.round(density * side)} texels a metre at ${side}`,
    );
    const all = [...model.meshes];
    parts.forEach((part, i) => (all[part] = own[i]!));
    return onlyWorn({
      ...model,
      meshes: all,
      materials: surfaces,
      ...(textures.length === 0 ? {} : { textures }),
    });
  },
});

/** Where each texel of a mesh's new sheet was on the pictures it had, and which texels are its own. */
function drawnBefore(
  own: MeshData,
  before: MeshData,
  laid: MeshData,
  side: number,
): Before & { readonly seen: Uint8Array } {
  const was = new Float32Array(side * side * 2).fill(Number.NaN);
  const ran = new Float32Array(side * side * 4);
  /* The corners are those of the new one, so what they had is looked up by where they were taken from. */
  const old = before.uvs === undefined ? undefined : uvsBefore(laid, before);
  const { uvs: _, ...bare } = laid;
  const tell = toldBefore(own, (old === undefined ? bare : { ...bare, uvs: old }) as MeshData, {
    was,
    ran,
  });
  const seen = overTexels(
    { indices: own.indices, uvs: own.uvs! },
    { width: side, height: side, gutter: FREE },
    (three) => (o, share) => tell?.(o, three, share),
  );
  return { was, ran, seen };
}
/** The coordinates each corner of a mesh that was laid out had before: its triangles are the same ones in the same order. */
function uvsBefore(laid: MeshData, before: MeshData): Float32Array {
  const out = new Float32Array((laid.positions.length / 3) * 2);
  laid.indices.forEach((v, i) =>
    out.set(before.uvs!.subarray(before.indices[i]! * 2, before.indices[i]! * 2 + 2), v * 2),
  );
  return out;
}

const cast = defineStep({
  name: 'cast',
  group: 'surface',
  isSlow: true,
  title: 'A detailed part onto a plain one',
  about:
    'What a part of a million triangles looks like, drawn onto one of a thousand that lies over it: its relief, how shut in each place is, and its colours. The plain one has every place once on its picture: "unfold" it first',
  fields: {
    what: { kind: 'parts', needed: true, about: 'The plain one' },
    from: { kind: 'parts', needed: true, about: 'The detailed ones, which are gone afterwards' },
    size: SIZE,
    outside: {
      kind: 'number',
      least: 0,
      unit: 'm',
      otherwise: 0.01,
      about:
        'How far outside of the plain one it is looked from: more than anything stands out of it',
    },
    within: {
      kind: 'number',
      least: 0,
      unit: 'm',
      otherwise: 0.014,
      about: 'How far inside of it is looked as well',
    },
    shade: {
      kind: 'number',
      least: 0,
      most: 512,
      otherwise: 48,
      about: 'How many ways each place is asked how open it is: 0 for no shade',
    },
    reach: {
      kind: 'number',
      least: 0,
      unit: 'm',
      otherwise: 0.3,
      about: 'How far away something still shades a place',
    },
    keep: { kind: 'flag', about: 'The detailed ones stay as well' },
  },
  example: { what: 'jacket', from: 'jacket-sculpted', size: 2048 },
  async run(model, { what, from, size, outside, within, shade, reach, keep = false }, hands) {
    const { read, write } = handsOf(hands);
    const side = sideOf(size);
    const sources = meant(model, from);
    const parts = meant(model, what).filter((part) => !sources.includes(part));
    if (parts.length === 0) throw new Refusal('A part cannot be drawn onto itself');
    const surfaces = [...surfacesOf(model)];
    const textures: DrftTextureSource[] = [...(model.textures ?? [])];
    const detailed = sources.map((part) => meshOf(model, part));
    const worn = await Promise.all(
      sources.map(async (part) => {
        const at = surfaces[part]!.albedo;
        return at < 0 ? null : read(textures[at]!);
      }),
    );
    const meshes = [...model.meshes];
    for (const part of parts) {
      const name = namesOf(model)[part] ?? `part ${part}`;
      const mesh = meshOf(model, part);
      const made = castOnto(
        mesh,
        detailed,
        { size: side, outside, within, rays: Math.round(shade), reach, free: FREE },
        worn,
      );
      if (made.met === 0)
        throw new Refusal(`Nothing of ${from} lies over "${name}"`, {
          fix: 'Put both in one place, or look from farther with "outside" and "within"',
        });
      const put = async (kind: string, rgba: Uint8Array): Promise<number> =>
        textures.push({
          name: `${name}-${kind}.png`,
          codec: CODEC_PNG,
          width: side,
          height: side,
          bytes: await write(side, side, rgba),
        }) - 1;
      const surface = surfaces[part]!;
      const { shut, colour } = made;
      if (shut !== null) {
        /* Shade is the red of a picture whose green and blue are how rough and how metal it is, which stay what they were. */
        const had = surface.ormMap < 0 ? null : await read(textures[surface.ormMap]!);
        const [rough, metal] = [Math.round(Math.min(1, surface.roughness) * 255), 0];
        for (let o = 0; o < side * side; o += 1) {
          const [x, y] = [o % side, Math.floor(o / side)];
          const q =
            had === null
              ? 0
              : (Math.floor((y * had.height) / side) * had.width +
                  Math.floor((x * had.width) / side)) *
                4;
          shut[o * 4 + 1] =
            had === null ? rough : Math.round(had.rgba[q + 1]! * surface.roughnessScale);
          shut[o * 4 + 2] =
            had === null ? metal : Math.round(had.rgba[q + 2]! * surface.metallicScale);
        }
      }
      surfaces[part] = {
        ...surface,
        normalMap: await put('normal', made.normal),
        ...(shut === null
          ? {}
          : {
              ormMap: await put('shade', shut),
              roughnessScale: 1,
              metallicScale: 1,
              occlusionStrength: 1,
            }),
        ...(colour === null ? {} : { albedo: await put('colour', colour) }),
      };
      meshes[part] = {
        ...deriveTangentsFor({ ...mesh, tangents: undefined } as unknown as MeshData),
        ...(colour === null ? {} : { colors: new Float32Array(mesh.colors.length).fill(1) }),
      };
      const [out, deep] = made.stands.map((x) => (x * 1000).toFixed(1));
      hands.note?.(
        `${name}: ${Math.round(made.met * 100)} % of it has something over it, which stands ${out} mm out and lies ${deep} mm within at most`,
      );
    }
    const next = onlyWorn({ ...model, meshes, materials: surfaces, textures });
    return keep ? next : leaving(next, sources);
  },
});

export const SHEET_STEPS: readonly Step[] = [unfold, cast];
