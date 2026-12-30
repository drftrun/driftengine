import path from 'node:path';
import { writeWhole } from '../cache.ts';
import { encoded, sheetOf } from '../game/sheet.ts';
import { SIDES, type Shot, buildOf, shotsIn, taken } from '../game/shots.ts';
import { onStage } from '../game/stage.ts';
import { STAGE_OPTIONS, stageOf } from '../game/stageOptions.ts';
import { badPixelsSaid, badPixelsWatch } from '@driftengine/core/scripts/look.mjs';
import type { BadPixelCount } from '@driftengine/core/scripts/badPixels.mjs';
import { defineTask } from '../task.ts';
import { say, warn } from '../voice.ts';

export const shoot = defineTask({
  name: 'shoot',
  about: 'Pictures of the game: a place, something somebody does, a hand from near by',
  takes: '',
  examples: [
    'driftengine shoot --at hall',
    'driftengine shoot --at gate --act run --count 12 --every 4 -o run.jpg',
    'driftengine shoot --act grip --near hand.L --from left',
    'driftengine shoot --shots shots.json -o all.jpg',
  ],
  notes: [
    'The clock stands still between the pictures, so the same command gives the same pixels. The game says where and what with forTools() from @driftengine/core.',
  ],
  options: {
    out: {
      kind: 'text',
      short: 'o',
      about: 'The sheet to write, .jpg or .png: .driftengine/shoot.jpg where left out',
    },
    at: { kind: 'text', about: 'The place somebody is put at' },
    act: { kind: 'text', about: 'What they do' },
    after: {
      kind: 'number',
      least: 0,
      about: 'Pictures that go by before the first is taken, at 60 a second',
    },
    count: { kind: 'number', least: 1, most: 144, about: 'How many are taken' },
    every: { kind: 'number', least: 1, about: 'One every so many: 6 where left out' },
    of: { kind: 'text', about: 'Whom to look at, by name' },
    near: { kind: 'text', about: 'A joint of theirs to look at from near by' },
    from: { kind: 'choice', of: SIDES, about: 'The side to look from' },
    away: { kind: 'number', least: 0.01, about: 'How far off, in metres' },
    shots: { kind: 'text', about: 'A file with a list of such shots, all on one sheet' },
    across: { kind: 'number', least: 1, about: 'How many beside each other' },
    ...STAGE_OPTIONS,
  },
  async run({ options, root }) {
    const { out = '.driftengine/shoot.jpg', shots: file, across } = options;
    const one: Shot = Object.fromEntries(
      (['at', 'act', 'after', 'count', 'every', 'of', 'near', 'from', 'away'] as const)
        .filter((name) => options[name] !== undefined)
        .map((name) => [name, options[name]]),
    );
    const shots = file === undefined ? [one] : shotsIn(path.resolve(root, file), file);
    const build = buildOf(root);
    const stands = { ...stageOf(options, root), beforeLoad: await badPixelsWatch() };
    const { pictures, states, bad } = await onStage(stands, async (stage) => {
      const all = [];
      const said = [];
      const counted = (what: 'start' | 'stop'): Promise<unknown> =>
        stage.page.eval(`globalThis.__driftengineBadPixels?.${what}() ?? null`);
      await counted('start');
      for (const shot of shots) {
        all.push(...(await taken(stage, shot)));
        said.push(await stage.state());
      }
      return { pictures: all, states: said, bad: (await counted('stop')) as BadPixelCount | null };
    });
    const sheet = sheetOf(
      pictures.map(({ picture, says }) => ({ picture, says: `${says}  ${build}` })),
      across,
      pictures.length === 1 ? 1920 : 640,
    );
    writeWhole(path.resolve(root, out), await encoded(sheet, out));
    say(`${out}: ${pictures.length} ${pictures.length === 1 ? 'picture' : 'pictures'} of ${build}`);
    const wrong = badPixelsSaid(bad ?? null);
    if (wrong !== null) warn(wrong);
    const state = states.filter((x) => x !== undefined && x !== null);
    return {
      file: out,
      pictures: pictures.length,
      build,
      ...(wrong === null || bad === null ? {} : { badPixels: { count: bad.count, at: bad.at } }),
      ...(state.length === 0 ? {} : { state: state.length === 1 ? state[0] : state }),
    };
  },
});
