import path from 'node:path';
import { bindPose, otherBody } from '@driftengine/animation';
import type { AnimationClip, MeshData } from '@driftengine/drft';
import { writeWhole } from '../cache.ts';
import { clothIn } from '@driftengine/assets';
import { encoded, sheetOf } from '../game/sheet.ts';
import { openModel } from '../model/disk.ts';
import { photographed } from '../model/pictures.ts';
import { personIn } from '../motion/who.ts';
import { wornThrough } from '../motion/worn.ts';
import { sightOf } from '../motion/wornSight.ts';
import { Refusal, defineTask } from '../task.ts';
import { say, warn } from '../voice.ts';

export const worn = defineTask({
  name: 'worn',
  about: 'Clothes over every movement: skin through them, them in the body, stretched',
  takes: '<model>',
  examples: [
    'driftengine worn hero.drft --moves hero.moves.drft -o worst.png',
    'driftengine worn hero.glb --skin body,head',
  ],
  notes: [
    'Each corner of the skin that lies under cloth is held against that cloth in every pose, as both are drawn.',
    'What is skin is told by the names of its surfaces: those with "skin", "body", "head", "face" or "hand" in them, or --skin. All else that hangs on the skeleton is worn, but for hair, eyes, lashes and teeth.',
    'Cloth that a game simulates is kept out by the simulation and is not asked after here.',
    'Ends with 1 where skin comes through. Cloth that is in the body or stretched is said to be looked at: all that hangs on bones is, somewhere, where a limb bends far.',
  ],
  options: {
    moves: {
      kind: 'text',
      about: 'Files with their movements, where those are not in the model: a.drft,b.drft',
    },
    skin: { kind: 'text', about: 'The surfaces that are skin, by name' },
    out: { kind: 'text', short: 'o', about: 'A .png of the worst of each, close to' },
    most: { kind: 'number', least: 1, about: 'How many are told: 12 where left out' },
    through: {
      kind: 'number',
      least: 0,
      about: 'Millimetres of skin through cloth that are let by: 3 where left out',
    },
    rate: {
      kind: 'number',
      least: 1,
      most: 60,
      about: 'Poses a second it looks at: 12 where left out',
    },
    report: { kind: 'flag', about: 'Say what is wrong and end with 0 all the same' },
  },
  async run({ given, options, root }) {
    const [named] = given;
    if (named === undefined)
      throw new Refusal('No model was named', {
        fix: 'driftengine worn hero.drft --moves hero.moves.drft',
      });
    const { moves, skin: told, out, most = 12, through = 3, rate = 12, report = false } = options;
    const { model } = await openModel(named, root);
    const { skin } = personIn(model, named);
    const clips: AnimationClip[] = [...(model.clips ?? [])];
    for (const file of moves?.split(',') ?? []) {
      const { model: other } = await openModel(file.trim(), root);
      const [bones] = other.skins ?? [];
      const off = bones === undefined ? null : otherBody(bones, skin);
      if (off !== null)
        throw new Refusal(`${file.trim()} is not ${named}'s: ${off.says}`, {
          fix: `driftengine motion <recording> --on ${named} makes it for this body`,
        });
      clips.push(...(other.clips ?? []));
    }
    if (clips.length === 0)
      throw new Refusal(`${named} has no movements`, { fix: '--moves hero.moves.drft' });
    const names = told?.split(',').map((one) => one.trim().toLowerCase());
    const parts = model.meshes.flatMap((mesh, i) =>
      'joints' in mesh && mesh.joints !== undefined
        ? [{ name: model.materials?.[i]?.name || `part ${i}`, mesh: mesh as MeshData }]
        : [],
    );
    const isSkin = (name: string): boolean =>
      names === undefined
        ? /skin|body|head|face|hand/i.test(name)
        : names.includes(name.toLowerCase());
    const body = parts.filter(({ name }) => isSkin(name));
    const garments = parts.filter(
      ({ name }) => !isSkin(name) && !/hair|eye|lash|brow|teeth|mouth|tongue|beard/i.test(name),
    );
    if (body.length === 0 || garments.length === 0)
      throw new Refusal(
        body.length === 0
          ? `Nothing of ${named} is called skin`
          : `Nobody in ${named} wears anything`,
        {
          fix: `Its surfaces are ${parts.map(({ name }) => name).join(', ')}: --skin says which are skin`,
        },
      );
    /* What has a net of its own is let fall as the game runs and is kept out of them by that: its bones alone say nothing. */
    const swings = garments.filter(({ name }) => clothIn(model.data, name) !== null);
    for (const { name } of swings)
      say(`${name} swings by itself in a game, which keeps it out of them: it is not asked here`);
    const held = garments.filter((one) => !swings.includes(one));
    if (held.length === 0) return { ok: true, wrong: 0, found: [] };
    const rest = bindPose(skin.joints, skin.inverseBind);
    const all = wornThrough(skin, rest, body, held, clips, { rate });
    const found = all.filter(({ kind, much }) => kind !== 'skin through cloth' || much > through);
    say(
      `${held.map(({ name }) => name).join(', ')} over ${body.map(({ name }) => name).join(', ')}, in ${clips.length} ${clips.length === 1 ? 'movement' : 'movements'}`,
    );
    const wrong = found.filter(({ kind }) => kind === 'skin through cloth').length;
    for (const { kind, says } of found.slice(0, most))
      (kind === 'skin through cloth' ? warn : say)(`  ${says}`);
    if (found.length > most) say(`  and ${found.length - most} more`);
    say(
      found.length === 0
        ? '  nothing comes through, nothing is in the body and nothing is stretched'
        : `${named}: ${wrong} wrong and ${found.length - wrong} to look at`,
    );
    if (out !== undefined && found.length > 0) {
      const shown = found.slice(0, Math.min(most, 8));
      const pictures = await photographed(
        { ...model, clips },
        /* The place itself, from near by and from where nothing is before it. */
        shown.map((fault) => ({
          how: 'look' as const,
          round: 0,
          up: 5,
          near: 1,
          clip: fault.clip,
          time: fault.seconds,
          ...sightOf(skin, rest, [...body, ...garments], clips, fault),
        })),
        { root, width: 480, height: 640 },
      );
      writeWhole(
        path.resolve(root, out),
        await encoded(
          sheetOf(
            pictures.map((picture, i) => ({
              says: `${shown[i]!.kind} ${shown[i]!.joint} ${shown[i]!.much.toFixed(1)}`,
              picture,
            })),
            4,
            480,
          ),
          out,
        ),
      );
      say(`${out}: ${pictures.length} pictures`);
    }
    return {
      ok: wrong === 0 || report,
      wrong,
      found,
      ...(out === undefined ? {} : { picture: out }),
    };
  },
});
