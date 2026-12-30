/** The saves a game has kept from every version it ever had, each gone on from: what an update must not break is somebody's progress. */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { writeWhole } from '../cache.ts';
import { type Captioned, encoded, sheetOf } from '../game/sheet.ts';
import { onStage } from '../game/stage.ts';
import { STAGE_OPTIONS, stageOf } from '../game/stageOptions.ts';
import { Refusal, defineTask } from '../task.ts';
import { say, warn } from '../voice.ts';

const { save: _, ...OPENED } = STAGE_OPTIONS;

export const saves = defineTask({
  name: 'saves',
  about: 'Every save of every older version gone on from, each in turn',
  takes: '<folder or files>',
  examples: [
    'driftengine saves saves/',
    'driftengine saves saves/1.2-harbour.json --out saves.jpg',
  ],
  notes: [
    'Keep one save of each version you publish in a folder of the project. This loads each with forTools({ …, load: (save) => … }), lets the game go on, and fails where it stops, says something on the console, or never gets ready.',
    'Saves that carry their version and are brought up step by step: SaveSlots, readSave and writeSave of @driftengine/core.',
  ],
  options: {
    after: {
      kind: 'number',
      least: 1,
      about: 'How many pictures it goes on for: 60 where left out',
    },
    out: { kind: 'text', short: 'o', about: 'A sheet with a picture of each, .jpg or .png' },
    ...OPENED,
  },
  async run({ given, options, root }) {
    const files = given.flatMap((named) => {
      const at = path.resolve(root, named);
      if (!existsSync(at)) throw new Refusal(`There is no ${named}`);
      return statSync(at).isDirectory()
        ? readdirSync(at)
            .filter((name) => !name.startsWith('.') && statSync(path.join(at, name)).isFile())
            .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))
            .map((name) => path.join(at, name))
        : [at];
    });
    if (files.length === 0)
      throw new Refusal('There is no save to go on from', {
        fix: 'Keep one of each version in a folder, and name the folder: driftengine saves saves/',
      });
    const { after = 60, out } = options;
    const sheet: Captioned[] = [];
    const told = await onStage(stageOf(options, root), async (stage) => {
      stage.needs('load', 'saves to go on from', `load: (save) => …`);
      const all = [];
      for (const [i, file] of files.entries()) {
        const name = path.basename(file);
        /* Each from the game's beginning, so that nothing of the one before it is there. */
        if (i > 0) await stage.again(false);
        const heard = stage.page.complaints().length;
        let wrong: string | null = null;
        try {
          await stage.load(readFileSync(file, 'utf8'));
          await stage.run(after);
        } catch (error) {
          const said = (error as Error).message.split('\n')[0] ?? '';
          /* A page's mistake comes with its stack, whose first line says it again. */
          wrong = /Error: (.*?)(?: Error: |$)/.exec(said)?.[1] ?? said;
        }
        wrong ??= stage.page.complaints()[heard] ?? null;
        const state = wrong === null ? await stage.state() : undefined;
        if (wrong === null) say(`${name}: goes on`);
        else warn(`${name}: ${wrong.slice(0, 300)}`);
        if (out !== undefined)
          sheet.push({
            picture: await stage.picture(),
            says: `${name}${wrong === null ? '' : ': stops'}`,
          });
        all.push({
          save: name,
          goesOn: wrong === null,
          ...(wrong === null ? {} : { wrong }),
          ...(state == null ? {} : { state }),
        });
      }
      return all;
    });
    if (out !== undefined)
      writeWhole(path.resolve(root, out), await encoded(sheetOf(sheet, undefined, 640), out));
    const stopped = told.filter(({ goesOn }) => !goesOn).length;
    say(
      `${told.length} ${told.length === 1 ? 'save' : 'saves'}, ${stopped === 0 ? 'and the game goes on from every one' : `${stopped} the game does not go on from`}`,
    );
    return { ok: stopped === 0, saves: told };
  },
});
