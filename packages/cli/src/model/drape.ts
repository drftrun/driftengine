/** A garment that hangs in folds: let fall once on whoever wears it, and what it had on in pictures drawn on it anew. */
import { bindPose, sampleHeld } from '@driftengine/animation';
import { CODEC_PNG } from '@driftengine/drft';
import type { DrftTextureSource } from '@driftengine/drft';
import { CLOTHS } from '@driftengine/physics';
import { personIn } from '../motion/who.ts';
import { Refusal } from '../task.ts';
import { bodyKept } from './garment/bare.ts';
import { draped, drawnAnew, overWeave } from './garment/drape.ts';
import type { Texels } from './garment/drape.ts';
import { standing } from './garment/stands.ts';
import { meant } from './parts.ts';
import { defineStep, meshOf } from './step.ts';
import { onlyWorn, surfacesOf } from './surface.ts';
import { clipNamed } from './uses.ts';

/** What its picture is called, and how one that has folds already is known. */
const FOLDS = '-folds.png';
/** How long it falls once they stand, in seconds. */
const FALLS = 1.5;

export const drape = defineStep({
  name: 'drape',
  group: 'people',
  title: 'Folds in what they wear',
  about:
    'A garment let fall once on whoever wears it, and its folds kept as a normal map: it has as many triangles as before and moves as before. It takes half a minute',
  fields: {
    what: { kind: 'parts', needed: true, about: 'What falls: a shirt, trousers, a skirt' },
    of: {
      kind: 'choice',
      of: Object.keys(CLOTHS),
      otherwise: 'shirt',
      about: 'What cloth it is',
    },
    full: {
      kind: 'number',
      least: 0,
      most: 0.2,
      otherwise: 0.05,
      about: 'How much larger it is sewn than it lies: more is more folds',
    },
    clip: {
      kind: 'text',
      about: 'A movement they are in as it falls: they stand with their arms down where left out',
    },
    at: { kind: 'number', least: 0, unit: 's', otherwise: 0, about: 'When in that movement' },
    size: {
      kind: 'number',
      least: 128,
      most: 4096,
      otherwise: 1024,
      about: 'Texels a side of its pictures',
    },
    strength: {
      kind: 'number',
      least: 0,
      most: 2,
      otherwise: 1,
      about: 'How deep they are drawn: 1 is as they fell',
    },
  },
  example: { what: 'shirt', of: 'shirt', full: 0.05 },
  async run(model, { what, of, full, clip, at, size, strength }, { png, texels, note }) {
    if (png === undefined) throw new Refusal('There is nothing here that writes a picture');
    const { skin, person } = personIn(model, 'This model');
    const surfaces = [...surfacesOf(model)];
    const skinAt = surfaces.findIndex(({ name }) => /skin|body/i.test(name));
    const body = bodyKept(model.data) ?? (skinAt < 0 ? null : meshOf(model, skinAt));
    if (body === null) throw new Refusal('No part of it is called skin or body to fall on');
    let pose = standing(skin, person);
    if (clip !== undefined) {
      const played = clipNamed(model, clip);
      pose = bindPose(skin.joints, skin.inverseBind);
      sampleHeld(played, Math.min(at, played.durationSec), pose);
    }
    const textures: DrftTextureSource[] = [...(model.textures ?? [])];
    const meshes = [...model.meshes];
    const read = async (picture: number): Promise<Texels> => {
      if (texels === undefined)
        throw new Refusal('There is nothing here that reads a picture', {
          fix: 'Do this step with "driftengine model", or before a picture is put on',
        });
      return texels(textures[picture]!);
    };
    for (const part of meant(model, what)) {
      const mesh = meshOf(model, part);
      const surface = surfaces[part]!;
      const named = surface.name || `part ${part}`;
      if (mesh.joints === undefined)
        throw new Refusal(`"${named}" hangs on no bones, so nobody wears it`);
      if (textures[surface.normalMap]?.name.endsWith(FOLDS) === true)
        throw new Refusal(`"${named}" has its folds already`, {
          fix: 'Change the step that made them, or take its normal picture off first',
        });
      const made = draped(mesh, body, skin, {
        pose,
        cloth: CLOTHS[of as keyof typeof CLOTHS],
        full,
        seconds: FALLS,
        size: 2 ** Math.round(Math.log2(size)),
        strength,
      });
      const { width, height } = made;
      const put = async (name: string, rgba: Uint8Array): Promise<number> => {
        const bytes = await png(width, height, rgba);
        return textures.push({ name, codec: CODEC_PNG, width, height, bytes }) - 1;
      };
      /* One that several of its slots share is drawn once. */
      const anew = new Map<number, number>();
      const again = async (picture: number): Promise<number> => {
        if (picture < 0) return -1;
        const there = anew.get(picture);
        if (there !== undefined) return there;
        const own = await put(
          `${named}-${textures[picture]!.name.replace(/\.\w+$/, '')}.png`,
          drawnAnew(made, await read(picture)),
        );
        anew.set(picture, own);
        return own;
      };
      const { finish } = surface;
      surfaces[part] = {
        ...surface,
        albedo: await again(surface.albedo),
        ormMap: await again(surface.ormMap),
        emissiveMap: await again(surface.emissiveMap),
        normalMap: await put(
          `${named}${FOLDS}`,
          surface.normalMap < 0 ? made.normal : overWeave(made, await read(surface.normalMap)),
        ),
        ...(finish == null
          ? {}
          : {
              finish: {
                ...finish,
                coatMap: await again(finish.coatMap),
                sheenMap: await again(finish.sheenMap),
              },
            }),
      };
      meshes[part] = made.mesh;
      note?.(
        `${named}: half of it faces ${made.turned[0].toFixed(0)} degrees round from where it did, and the cloth went by ${(made.went[0] * 1000).toFixed(0)} mm; ${width} by ${height} texels`,
      );
    }
    return onlyWorn({ ...model, meshes, materials: surfaces, textures });
  },
});
