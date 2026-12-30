import path from 'node:path';
import { unevenPictures } from '@driftengine/animation';
import type { ShownRate } from '@driftengine/animation';
import { writeWhole } from '../cache.ts';
import type { PageTools } from '../game/pageTools.ts';
import { type Captioned, encoded, sheetOf } from '../game/sheet.ts';
import { SIDES, buildOf, viewOf } from '../game/shots.ts';
import { type Stage, onStage } from '../game/stage.ts';
import { STAGE_OPTIONS, stageOf } from '../game/stageOptions.ts';
import { Refusal, defineTask } from '../task.ts';
import { say, warn } from '../voice.ts';

/** What is let by of each kind while somebody does this: in what `FigureWatch` tells them in. */
const LETS: Readonly<Record<string, Readonly<Record<string, number>>>> = {
  walking: { jerks: 14, races: 6 },
  running: { jerks: 20, races: 12, slides: 200 },
  fighting: { jerks: 30, races: 20, slides: 250 },
  climbing: { jerks: 20, slides: 1e9, floats: 1e9, sinks: 1e9, limps: 1e9, crosses: 1e9 },
  crouching: { jerks: 14, races: 6, limps: 40 },
  still: { jerks: 6, races: 2, slides: 25 },
};
/** Even ones, and two as uneven as on a real screen, where what is counted in steps falls between two pictures. */
const RATES: readonly ShownRate[] = [
  { hz: 30, isUneven: false },
  { hz: 45, isUneven: true },
  { hz: 57, isUneven: true },
  { hz: 60, isUneven: false },
  { hz: 144, isUneven: false },
];

export const watch = defineTask({
  name: 'watch',
  about: 'What nobody does in how people move: feet that slide, hands that leap',
  takes: '',
  examples: [
    'driftengine watch',
    'driftengine watch --act run --as running',
    'driftengine watch --act jump --hz 144 --moments 1',
  ],
  notes: [
    'Each act is played at 30, 60 and 144 pictures a second, and at 45 and 57 that are as uneven as on a real screen, and begun from several moments of a stride. It ends with 1 where anything was found, with a strip of pictures of each.',
  ],
  options: {
    act: { kind: 'many', about: 'What is done. Everything the game has told, where left out' },
    at: { kind: 'text', about: 'Where it is done' },
    as: {
      kind: 'choice',
      of: Object.keys(LETS),
      about: 'Faults in how people move: feet that slide, hands that leap',
    },
    hz: { kind: 'number', least: 10, most: 360, about: 'Only at so many pictures a second' },
    uneven: { kind: 'flag', about: 'With --hz: pictures as uneven as on a real screen' },
    moments: {
      kind: 'number',
      least: 1,
      most: 12,
      about: 'From how many moments of a stride it is begun: 4 where left out',
    },
    from: { kind: 'choice', of: SIDES, about: 'The side the strips are looked at from' },
    out: { kind: 'text', short: 'o', about: 'The strips: .driftengine/watch.jpg where left out' },
    ...STAGE_OPTIONS,
  },
  async run({ options, root }) {
    const { hz, uneven = false, moments = 4, at, out = '.driftengine/watch.jpg' } = options;
    const build = buildOf(root);
    const result = await onStage(stageOf(options, root), async (stage) => {
      stage.needs('figures', 'anybody in the picture', 'figures: () => [hero]');
      await stage.tools();
      const acts = options.act ?? Object.keys(stage.told.acts);
      if (acts.length === 0)
        throw new Refusal('The game told the tools of nothing anybody does', {
          fix: `forTools({ …, acts: { walk: { held: ['KeyW'] } } })`,
        });
      const lets = JSON.stringify(options.as === undefined ? {} : LETS[options.as]);
      const found: Found[] = [];
      let pictures = 0;
      for (const act of acts)
        for (const rate of hz === undefined ? RATES : [{ hz, isUneven: uneven }])
          for (
            let moment = 0;
            moment < (rate.hz === 60 || hz !== undefined ? moments : 1);
            moment++
          ) {
            const seen = await played(stage, { act, rate, moment, moments, at }, lets);
            pictures += seen.reduce((sum, one) => sum + one.pictures, 0);
            for (const { name, found: faults } of seen)
              for (const fault of faults) {
                const same = found.find(
                  (one) =>
                    one.act === act &&
                    one.who === name &&
                    one.kind === fault.kind &&
                    one.joint === fault.joint,
                );
                if (same === undefined)
                  found.push({ act, who: name, rate, moment, times: 1, ...fault });
                else {
                  same.times += 1;
                  if (fault.much > same.much) Object.assign(same, fault, { rate, moment });
                }
              }
          }
      if (pictures === 0)
        throw new Refusal('Nobody was seen', {
          fix: 'figures() has to answer with whoever is drawn while an act goes on',
        });
      const strips: Captioned[] = [];
      for (const fault of found.slice(0, 8))
        strips.push(...(await strip(stage, fault, moments, at, options.from)));
      return { found, pictures, strips };
    });
    for (const { act, who, says, rate, times } of result.found)
      warn(
        `${act}, ${who}: ${says} At ${rate.hz} pictures a second${rate.isUneven ? ' of uneven length' : ''}${times > 1 ? `, and ${times - 1} more times` : ''}`,
      );
    if (result.strips.length > 0) {
      writeWhole(path.resolve(root, out), await encoded(sheetOf(result.strips, 5, 380), out));
      say(`Strips of the first ${Math.min(8, result.found.length)}: ${out}`);
    }
    say(
      result.found.length === 0
        ? `Nothing was found in ${result.pictures} pictures of ${build}`
        : `${result.found.length} found in ${result.pictures} pictures of ${build}`,
    );
    return {
      ok: result.found.length === 0,
      pictures: result.pictures,
      build,
      found: result.found,
      ...(result.strips.length > 0 ? { file: out } : {}),
    };
  },
});

interface Found {
  readonly act: string;
  readonly who: string;
  rate: ShownRate;
  moment: number;
  times: number;
  readonly kind: string;
  readonly joint: string;
  much: number;
  seconds: number;
  says: string;
}
interface Way {
  readonly act: string;
  readonly rate: ShownRate;
  readonly moment: number;
  readonly moments: number;
  readonly at: string | undefined;
}

/** Come to where the act begins: at its place, and so far into what it is begun out of. */
async function begun(
  stage: Stage,
  { act, rate, moment, moments, at }: Way,
): Promise<() => Promise<void>> {
  await stage.again();
  await stage.tools();
  if (at !== undefined) await stage.put(at);
  await stage.run(rate.hz, rate.hz);
  const from = stage.told.acts[act]?.from;
  if (from === undefined || from === null) return async () => {};
  const end = await stage.act(from);
  /* A stride takes about a second: long enough to be in it, and then a share of one more. */
  await stage.run(rate.hz + Math.round((moment / moments) * rate.hz), rate.hz);
  return end;
}

async function played(
  stage: Stage,
  way: Way,
  lets: string,
): Promise<ReturnType<PageTools['found']>> {
  const letGo = await begun(stage, way);
  await stage.page.eval(`__driftenginePage.watch(${lets})`);
  const end = await stage.act(way.act);
  await letGo();
  if (stage.told.acts[way.act]?.held.length) await stage.keys(stage.told.acts[way.act]!.held);
  const { hz, isUneven } = way.rate;
  await stage.run((stage.told.acts[way.act]?.seconds ?? 2) * hz, hz, isUneven);
  await end();
  await stage.run(hz / 2, hz, isUneven);
  return (await stage.page.eval('__driftenginePage.found()')) as ReturnType<PageTools['found']>;
}

/** Which picture a second falls on. */
function pictureAt({ hz, isUneven }: ShownRate, seconds: number): number {
  if (!isUneven) return Math.round(seconds * hz);
  const next = unevenPictures(hz);
  let picture = 0;
  for (let at = 0; at < seconds - 1e-4; at += next()) picture += 1;
  return picture;
}

/** The worst moment again, in five pictures round it. */
async function strip(
  stage: Stage,
  { act, who, rate, moment, kind, joint, seconds }: Found,
  moments: number,
  at: string | undefined,
  from: (typeof SIDES)[number] = 'left',
): Promise<Captioned[]> {
  const letGo = await begun(stage, { act, rate, moment, moments, at });
  const end = await stage.act(act);
  await letGo();
  const worst = pictureAt(rate, seconds);
  await stage.run(Math.max(1, worst - 2), rate.hz, rate.isUneven);
  const out: Captioned[] = [];
  const can = stage.told.has.includes('camera');
  for (let i = -2; i <= 2; i++) {
    if (i > -2) await stage.run(1, rate.hz, rate.isUneven);
    if (can) await stage.view(await viewOf(stage, { of: who, from }));
    out.push({
      picture: await stage.picture(),
      says: `${act} ${kind} ${joint} ${i === 0 ? 'HERE' : i > 0 ? `+${i}` : i} ${rate.hz}HZ`,
    });
  }
  await end();
  if (can) await stage.view(null);
  return out;
}
