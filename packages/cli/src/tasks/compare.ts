import path from 'node:path';
import { writeWhole } from '../cache.ts';
import { apart, frozenAs } from '../game/frozen.ts';
import { type Captioned, encoded, mark, sheetOf } from '../game/sheet.ts';
import { buildOf, nameOf, taken } from '../game/shots.ts';
import { onStage } from '../game/stage.ts';
import { STAGE_OPTIONS, stageOf } from '../game/stageOptions.ts';
import type { Texels } from '../pictures.ts';
import { Refusal, defineTask } from '../task.ts';
import { say, warn } from '../voice.ts';

export const compare = defineTask({
  name: 'compare',
  about: 'What changed in the pictures since they were frozen, side by side and marked',
  takes: '<before> [now | another]',
  examples: [
    'driftengine compare before now',
    'driftengine compare before now --lets 0.5',
    'driftengine compare monday friday -o week.jpg',
  ],
  notes: [
    'It ends with 1 where more has changed than --lets says. "now" is taken from the project as it is on disk, by a server of its own, so it is never an old build.',
  ],
  options: {
    out: {
      kind: 'text',
      short: 'o',
      about: 'The sheet to write: .driftengine/compare.jpg where left out',
    },
    lets: {
      kind: 'number',
      least: 0,
      most: 100,
      about: 'How much of a picture may differ, in percent: 0.05 where left out',
    },
    all: { kind: 'flag', about: 'Put the ones on the sheet too that are the same' },
    ...STAGE_OPTIONS,
  },
  async run({ given, options, root }) {
    const [before, after = 'now'] = given;
    if (before === undefined)
      throw new Refusal('What is it to be compared with?', {
        fix: 'driftengine freeze before, then driftengine compare before now',
      });
    const { out = '.driftengine/compare.jpg', lets = 0.05 } = options;
    const was = frozenAs(root, before);
    const [wide, high] = was.about.size.split('x');
    let build = '';
    let now: (index: number) => Texels[];
    if (after === 'now') {
      build = buildOf(root);
      if (build === was.about.build)
        warn(`nothing has changed on disk since "${before}": both are ${build}`);
      const pictures = await onStage(
        stageOf(
          { backend: was.about.backend, ...options, size: options.size ?? `${wide}x${high}` },
          root,
        ),
        async (stage) => {
          if (stage.gpu !== was.about.gpu)
            warn(
              `"${before}" was drawn by ${was.about.gpu} and this by ${stage.gpu}: some of what differs is the card`,
            );
          const all: Texels[][] = [];
          for (const { shot } of was.about.shots)
            all.push((await taken(stage, shot)).map(({ picture }) => picture));
          return all;
        },
      );
      now = (i) => pictures[i] ?? [];
    } else {
      const other = frozenAs(root, after);
      build = other.about.build;
      now = (i) => {
        const name = nameOf(was.about.shots[i]!.shot);
        const same = other.about.shots.find(({ shot }) => nameOf(shot) === name);
        return same === undefined ? [] : other.pictures(same.files);
      };
    }
    const rows: Captioned[] = [];
    const changed: { shot: string; percent: number }[] = [];
    was.about.shots.forEach(({ shot, files }, i) => {
      const [first, second] = [was.pictures(files), now(i)];
      first.forEach((a, k) => {
        const b = second[k];
        const name = `${nameOf(shot)}${first.length > 1 ? ` ${k + 1}/${first.length}` : ''}`;
        if (b === undefined) {
          changed.push({ shot: name, percent: 100 });
          warn(`${name}: there is none in "${after}"`);
          return;
        }
        const { share, places } = apart(a, b);
        const percent = Math.round(share * 1e5) / 1e3;
        if (percent > lets) {
          changed.push({ shot: name, percent });
          say(
            `  ${name}: ${percent}% differs, in ${places.length} ${places.length === 1 ? 'place' : 'places'}`,
          );
        } else if (options.all !== true) return;
        const marked = { ...b, rgba: b.rgba.slice() };
        for (const place of places) mark(marked, place);
        rows.push(
          { picture: a, says: `${name}  ${before} ${was.about.build}` },
          { picture: marked, says: `${name}  ${after} ${build}  ${percent}%` },
        );
      });
    });
    if (rows.length > 0)
      writeWhole(path.resolve(root, out), await encoded(sheetOf(rows, 2, 900), out));
    say(
      changed.length === 0
        ? `All of it looks as it did in "${before}"`
        : `${changed.length} ${changed.length === 1 ? 'picture has' : 'pictures have'} changed: ${out}`,
    );
    return {
      ok: changed.length === 0,
      before: was.about.build,
      after: build,
      changed,
      ...(rows.length > 0 ? { file: out } : {}),
    };
  },
});
