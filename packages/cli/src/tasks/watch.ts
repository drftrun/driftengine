import path from 'node:path';
import { writeWhole } from '../cache.ts';
import type { PageTools } from '../game/pageTools.ts';
import { type Captioned, encoded, sheetOf } from '../game/sheet.ts';
import { SIDES, buildOf, viewOf } from '../game/shots.ts';
import { type Stage, onStage } from '../game/stage.ts';
import { STAGE_OPTIONS, stageOf } from '../game/stageOptions.ts';
import { LEAD, aloneWays, pictureAt, rowsOf, takeUp, tellFound } from '../game/watched.ts';
import type { Found, Way } from '../game/watched.ts';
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
/** With `--as still` they hold still from so many seconds after an act began: before that they come to it. */
const COMES_TO_REST = 1;
/** So many of what was found have a strip. */
const STRIPS = 8;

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
    'Each act is played at 30, 60 and 144 pictures a second, at 45 and 57 that are as uneven as on a real screen, and at 8, 11, 15 and 20 as a machine draws that does not keep up, and begun from several moments of a stride. Then all of them are done one after another in two orders, since what somebody did before changes how the next thing comes out. It ends with 1 where anything was found.',
    'What is found is said as soon as an act is through, once for each fault, by the joint that turned; the strips of pictures come after it.',
    'With --bare a game that asks isBare() loads and draws nothing that is only looked at, which is most of what a run takes; its people walk on the same ground.',
    'A game says of its own people when they hold still, with isStill in figures(). --as still says it of everybody who is watched.',
  ],
  options: {
    act: { kind: 'many', about: 'What is done. Everything the game has told, where left out' },
    at: { kind: 'text', about: 'Where it is done' },
    as: {
      kind: 'choice',
      of: Object.keys(LETS),
      about:
        'What they do, and with it how much is let by. still: they stand or kneel, and nothing of them may stir a second after an act began',
    },
    alone: {
      kind: 'flag',
      about: 'Each act only from the beginning, and not one after another in two orders as well',
    },
    bare: {
      kind: 'flag',
      about:
        'For figures and rules alone: the game may leave out all that is only looked at, and no strips are made',
    },
    hz: { kind: 'number', least: 5, most: 360, about: 'Only at so many pictures a second' },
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
    const isBare = options.bare === true;
    const result = await onStage({ ...stageOf(options, root), isBare }, async (stage) => {
      stage.needs('figures', 'anybody in the picture', 'figures: () => [hero]');
      await stage.tools();
      const acts = options.act ?? Object.keys(stage.told.acts);
      if (acts.length === 0)
        throw new Refusal('The game told the tools of nothing anybody does', {
          fix: `forTools({ …, acts: { walk: { held: ['KeyW'] } } })`,
        });
      const only = hz === undefined ? undefined : { hz, isUneven: uneven };
      const how: How = {
        lets: options.as === undefined ? {} : (LETS[options.as] as Record<string, number>),
        stillFrom: options.as === 'still' ? COMES_TO_REST : null,
        at,
      };
      const found: Found[] = [];
      let pictures = 0;
      let told = 0;
      const seenIn = (way: Way, seen: ReturnType<PageTools['found']>): void => {
        pictures += seen.reduce((sum, one) => sum + one.pictures, 0);
        for (const one of seen) takeUp(found, way, one.name, one.found);
      };
      /* Said as soon as it is known: the strips take minutes, and whoever waits wants to know what for. */
      const tellNew = (): void => {
        for (; told < found.length; told++) warn(tellFound(found[told] as Found));
      };
      for (const act of acts) {
        for (const way of aloneWays(act, moments, only)) {
          await begins(stage, way, at);
          seenIn(way, await played(stage, way, how));
        }
        tellNew();
      }
      for (const row of options.alone === true ? [] : rowsOf(acts, only)) {
        for (const way of row) {
          if (way.before.length === 0) await begins(stage, way, at);
          seenIn(way, await played(stage, way, how));
        }
        tellNew();
      }
      if (pictures === 0)
        throw new Refusal('Nobody was seen', {
          fix: 'figures() has to answer with whoever is drawn while an act goes on',
        });
      if (isBare) return { found, pictures, strips: [] };
      if (found.length > 0)
        say(`${found.length} found. Now the strips of the first ${Math.min(STRIPS, found.length)}`);
      const strips: Captioned[] = [];
      for (const fault of found.slice(0, STRIPS))
        strips.push(...(await strip(stage, fault, how, options.from)));
      return { found, pictures, strips };
    });
    if (result.strips.length > 0) {
      writeWhole(path.resolve(root, out), await encoded(sheetOf(result.strips, 5, 380), out));
      say(`The strips: ${out}`);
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
      found: result.found.map(({ way, ...one }) => ({ act: way.act, ...one, way })),
      ...(result.strips.length > 0 ? { file: out } : {}),
    };
  },
});

/** What goes for every run. */
interface How {
  readonly lets: Readonly<Record<string, number>>;
  readonly stillFrom: number | null;
  readonly at: string | undefined;
}

/** The game from its beginning, somewhere, and a second of it. */
async function begins(stage: Stage, { rate }: Way, at: string | undefined): Promise<void> {
  await stage.again();
  await stage.tools();
  if (at !== undefined) await stage.put(at);
  await stage.run(rate.hz, rate.hz);
}

/** What an act is begun out of, for so long that they are in it, and from which moment. The answer ends that. */
async function cameOutOf(
  stage: Stage,
  { act, rate, moment, moments }: Way,
): Promise<() => Promise<void>> {
  const from = stage.told.acts[act]?.from;
  if (from === undefined || from === null) return async () => {};
  const end = await stage.act(from);
  /* A stride takes about a second: long enough to be in it, and then a share of one more. */
  await stage.run(rate.hz + Math.round((moment / moments) * rate.hz), rate.hz);
  return end;
}

/** Into an act, from where they are. `isSeen` is told when what they did before has only the lead left. */
async function into(
  stage: Stage,
  way: Way,
  isSeen: () => Promise<unknown>,
): Promise<() => Promise<void>> {
  const letGo = await cameOutOf(stage, way);
  await isSeen();
  /* Even ones, after which uneven ones begin from their first again: `pictureAt` counts on that. */
  await stage.run(LEAD, way.rate.hz);
  const end = await stage.act(way.act);
  await letGo();
  const held = stage.told.acts[way.act]?.held ?? [];
  if (held.length > 0) await stage.keys(held);
  return end;
}

/** An act to its end, and half a second of what comes after. */
async function played(
  stage: Stage,
  way: Way,
  how: How | null,
): Promise<ReturnType<PageTools['found']>> {
  const end = await into(stage, way, async () => {
    if (how === null) return;
    const from = how.stillFrom === null ? null : how.stillFrom + LEAD / way.rate.hz;
    await stage.page.eval(
      `__driftenginePage.watch(${JSON.stringify(how.lets)}, ${JSON.stringify(from)})`,
    );
  });
  const { hz, isUneven } = way.rate;
  await stage.run((stage.told.acts[way.act]?.seconds ?? 2) * hz, hz, isUneven);
  if (how !== null) await stage.page.eval('__driftenginePage.moves()');
  await end();
  await stage.run(hz / 2, hz, isUneven);
  return how === null
    ? []
    : ((await stage.page.eval('__driftenginePage.found()')) as ReturnType<PageTools['found']>);
}

/** The worst moment again, in five pictures round it. */
async function strip(
  stage: Stage,
  { who, way, kind, joint, seconds }: Found,
  { at }: How,
  from: (typeof SIDES)[number] = 'left',
): Promise<Captioned[]> {
  const { act, rate, before } = way;
  await begins(stage, way, at);
  for (const [i, done] of before.entries())
    await played(stage, { ...way, act: done, before: before.slice(0, i) }, null);
  const end = await into(stage, way, async () => {});
  const worst = pictureAt(rate, seconds);
  /** The first of the five: there is none before the act has begun. */
  const first = Math.max(1, worst - 2);
  await stage.run(first, rate.hz, rate.isUneven);
  const out: Captioned[] = [];
  const can = stage.told.has.includes('camera');
  for (let picture = first; picture < first + 5; picture++) {
    if (picture > first) await stage.run(1, rate.hz, rate.isUneven);
    if (can) await stage.view(await viewOf(stage, { of: who, from }));
    const i = picture - worst;
    out.push({
      picture: await stage.picture(),
      says: `${act} ${kind} ${joint} ${i === 0 ? 'HERE' : i > 0 ? `+${i}` : i} ${rate.hz}HZ`,
    });
  }
  await end();
  if (can) await stage.view(null);
  return out;
}
