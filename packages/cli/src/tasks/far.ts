import path from 'node:path';
import { sidesOf } from '@driftengine/assets';
import type { SidedPart } from '@driftengine/assets';
import { encodePng } from '@driftengine/core/scripts/png.mjs';
import { writeWhole } from '../cache.ts';
import { openModel } from '../model/disk.ts';
import { decodePicture } from '../pictures.ts';
import { Refusal, defineTask } from '../task.ts';
import { say } from '../voice.ts';

export const far = defineTask({
  name: 'far',
  about: 'Pictures of a model from all round it, for one card where it is far away',
  takes: '<model>',
  examples: [
    'driftengine far public/oak.drft',
    'driftengine far tower.glb -o public/far --round 16 --heights 5 30 60 --cell 256',
  ],
  notes: [
    'oak.far.png is its colour, oak.far-normal.png which way it looks everywhere, so a card is lit by the sun as the tree is, and oak.far.json what a game gives FarAway of @driftengine/core.',
    'It is drawn from its points and its first picture, with no graphics card. What bends is photographed as it stands in the file.',
  ],
  options: {
    out: {
      kind: 'text',
      short: 'o',
      about: 'The folder to write them to: beside the model where left out',
    },
    round: {
      kind: 'number',
      least: 1,
      most: 64,
      about: 'How many pictures round it: 12 where left out',
    },
    heights: {
      kind: 'many',
      about: 'From how high, in degrees, a row for each: 6 and 32 where left out',
    },
    cell: {
      kind: 'number',
      least: 16,
      most: 1024,
      about: 'Texels a side of one picture: 128 where left out',
    },
  },
  async run({ given, options, root }) {
    const [named] = given;
    if (named === undefined)
      throw new Refusal('No model was named', { fix: 'driftengine far public/oak.drft' });
    const { out, round = 12, heights = ['6', '32'], cell = 128 } = options;
    const ups = heights.map(Number);
    if (!ups.every((up) => Number.isFinite(up) && up >= -89 && up <= 89))
      throw new Refusal(`"${heights.join(' ')}" are no heights`, {
        fix: 'Degrees from the ground, as 6 32',
      });
    const { model } = await openModel(named, root);
    const parts: SidedPart[] = [];
    for (const [i, mesh] of model.meshes.entries()) {
      if (!('positions' in mesh)) continue;
      const texture = model.textures?.[model.materials?.[i]?.albedo ?? -1];
      parts.push({ mesh, picture: texture === undefined ? null : await decodePicture(texture) });
    }
    if (parts.length === 0) throw new Refusal('There is nothing in it to be seen');
    const sides = sidesOf(parts, {
      round: Math.round(round),
      heights: ups,
      cell: Math.round(cell),
    });
    const base = path.basename(named).replace(/\.\w+$/, '');
    const folder =
      out === undefined ? path.dirname(path.resolve(root, named)) : path.resolve(root, out);
    const file = (end: string): string => path.join(folder, `${base}.far${end}`);
    writeWhole(file('.png'), encodePng(sides.width, sides.height, Buffer.from(sides.color)));
    writeWhole(
      file('-normal.png'),
      encodePng(sides.width, sides.height, Buffer.from(sides.normal)),
    );
    const sheet = {
      round: sides.round,
      heights: sides.heights,
      middle: sides.middle,
      reach: sides.reach,
    };
    writeWhole(file('.json'), Buffer.from(`${JSON.stringify(sheet, null, 2)}\n`));
    const triangles = parts.reduce((sum, { mesh }) => sum + mesh.indices.length / 3, 0);
    say(
      `${path.relative(root, file('.png'))}: ${sides.round * ups.length} pictures of ${cell} × ${cell}, 2 triangles in place of ${triangles.toLocaleString('en')}`,
    );
    return { ...sheet, picture: path.relative(root, file('.png')), triangles };
  },
});
