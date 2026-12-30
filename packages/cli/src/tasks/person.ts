import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { encodePng } from '@driftengine/core/scripts/png.mjs';
import { CHOICES, lookIn } from '../motion/look.ts';
import { maker } from '../motion/maker.ts';
import { writeWhole } from '../cache.ts';
import { encoded, sheetOf } from '../game/sheet.ts';
import { fileOf } from '../model/disk.ts';
import type { Model } from '../model/step.ts';
import { photographed } from '../model/pictures.ts';
import { Refusal, defineTask } from '../task.ts';
import { say } from '../voice.ts';

export const person = defineTask({
  name: 'person',
  about: 'Somebody out of a description: body, clothes, hair, bones, a face',
  takes: '[look.json]',
  examples: [
    'driftengine person hero.json -o hero.drft --look hero.png',
    'driftengine person --say \'{"body":"real","hair":"short","top":"jacket","features":{"jawWide":1}}\' -o guard.drft',
    'driftengine person --fields',
  ],
  notes: [
    'A real one has their skin and hair, a skeleton with fingers, eyes and lids, ten shapes of the face by the names AwakeFace and Speaking use, teeth, and two lighter ones for far away.',
    'The body and the clothes are out of CC0 work and the head is out of a model under the MIT licence, whose notice is in the file as "notice" and goes where the file goes.',
    'features of a face: { "noseLong": 1, "jawWide": -0.5 }, 1 being as much as people mostly differ. --fields has all of them.',
  ],
  options: {
    out: { kind: 'text', short: 'o', about: 'The .drft to write' },
    say: { kind: 'text', about: 'The description itself, as JSON' },
    look: { kind: 'text', about: 'A .png of them from the front, the side and close to' },
    fine: {
      kind: 'number',
      least: 0,
      most: 2,
      about: '0 is the whole of a real one, 2 the lightest',
    },
    plain: { kind: 'flag', about: 'Without the shapes of the face and what is behind the lips' },
    fields: {
      kind: 'flag',
      about: 'Say what a description may have in it, with what each is unless said',
    },
  },
  async run({ given, options, root }) {
    const { out, say: told, look, fine = 0, plain = false, fields = false } = options;
    const { FEATURES, personLook, personModel } = await maker();
    if (fields) {
      const known = personLook({});
      say(
        Object.entries(known)
          .map(
            ([name, value]) =>
              `  ${name.padEnd(14)} ${JSON.stringify(value)}${name in CHOICES ? `  one of ${CHOICES[name as keyof typeof CHOICES].join(', ')}` : ''}`,
          )
          .join('\n'),
      );
      say(`  features       any of ${FEATURES.join(', ')}`);
      return { fields: known, choices: CHOICES, features: FEATURES };
    }
    const [file] = given;
    if (file === undefined && told === undefined)
      throw new Refusal('Nobody was described', {
        fix: 'driftengine person hero.json -o hero.drft, or --fields for what there is to say',
      });
    if (file !== undefined && !existsSync(path.resolve(root, file)))
      throw new Refusal(`There is no ${file}`);
    if (out === undefined && look === undefined)
      throw new Refusal('It was not said where they go', { fix: '-o hero.drft' });
    const text = told ?? readFileSync(path.resolve(root, file as string), 'utf8');
    let read: Record<string, unknown>;
    try {
      read = JSON.parse(text) as Record<string, unknown>;
    } catch (error) {
      throw new Refusal(`${file ?? '--say'} is no JSON: ${(error as Error).message}`);
    }
    const { notes, ...model } = await personModel(
      lookIn(read, file ?? '--say', { personLook, FEATURES }),
      {
        fineness: Math.round(fine) as 0 | 1 | 2,
        face: !plain,
        png: (width, height, rgba) => new Uint8Array(encodePng(width, height, rgba)),
      },
    );
    const triangles = model.meshes.reduce(
      (sum, mesh) => sum + ('indices' in mesh ? mesh.indices.length / 3 : 0),
      0,
    );
    let bytes = 0;
    if (out !== undefined) {
      const { bytes: made } = fileOf(model as Model, out);
      bytes = made.byteLength;
      writeWhole(path.resolve(root, out), made);
      say(
        `${out}: ${(bytes / 1048576).toFixed(2)} MB, ${triangles.toLocaleString('en')} triangles in ${model.meshes.length} parts, ${model.skins?.[0]?.joints.length} joints`,
      );
      for (const note of notes) say(`  ${note.slice(0, 160)}…`);
    }
    if (look !== undefined) {
      const sides = [
        { how: 'look' as const, round: 25, up: 6, near: 1 },
        { how: 'look' as const, round: 100, up: 6, near: 1 },
        { how: 'look' as const, round: 0, up: 0, near: 1, ...closeTo(model, 0) },
        { how: 'look' as const, round: 0, up: 0, near: 1, ...closeTo(model, 0.8) },
      ];
      const taken = await photographed(model, sides, { root, width: 520, height: 760 });
      writeWhole(
        path.resolve(root, look),
        await encoded(
          sheetOf(
            taken.map((picture, i) => ({
              says: ['front', 'side', 'face', 'face'][i] as string,
              picture,
            })),
            4,
            520,
          ),
          look,
        ),
      );
      say(`${look}: 4 pictures`);
    }
    return {
      ...(out === undefined ? {} : { file: out, bytes }),
      triangles,
      ...(look === undefined ? {} : { picture: look }),
      notice: notes,
    };
  },
});

/** A look at the head, so many radians round it. */
function closeTo(
  model: {
    readonly skins?: readonly {
      readonly joints: readonly { readonly name: string }[];
      readonly inverseBind: Float32Array;
    }[];
  },
  round: number,
): {
  readonly eye: readonly [number, number, number];
  readonly toward: readonly [number, number, number];
} {
  const [skin] = model.skins ?? [];
  const head = skin?.joints.findIndex(({ name }) => name === 'head') ?? 0;
  const at = [12, 13, 14].map((k) => -(skin?.inverseBind[head * 16 + k] ?? 0)) as [
    number,
    number,
    number,
  ];
  const toward = [at[0], at[1] + 0.055, at[2] + 0.03] as const;
  return {
    toward,
    eye: [toward[0] + Math.sin(round) * 0.62, toward[1] + 0.02, toward[2] + Math.cos(round) * 0.62],
  };
}
