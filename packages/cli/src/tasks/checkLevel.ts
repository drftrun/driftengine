import { existsSync } from 'node:fs';
import path from 'node:path';
import { type LevelSolids, solidsIn } from '@driftengine/assets';
import { writeWhole } from '../cache.ts';
import { encoded, sheetOf } from '../game/sheet.ts';
import { type Found, type LevelTriangles, MOST_PIECED, Sight, checkLevel } from '../level/check.ts';
import { reachedFrom } from '../level/reach.ts';
import { asLevel, placesIn } from '../level/read.ts';
import { type SaidSun, strangeSuns, sunsIn } from '../level/suns.ts';
import { openAsset, openModel } from '../model/disk.ts';
import type { Triple } from '../model/step.ts';
import { photographed } from '../model/pictures.ts';
import { Refusal, defineTask } from '../task.ts';
import { say, warn } from '../voice.ts';

export const checkLevelTask = defineTask({
  name: 'check-level',
  about: 'Holes, faces from behind, ground that is not solid, things that float',
  takes: '<level.drft or level.json>',
  examples: [
    'driftengine check-level public/town.drft',
    'driftengine check-level town.drft --stand places.json --also water.json --leave "bird*" "fern*" -o worst.png',
    'driftengine check-level square.drft --also cellar.drft --sun 0.4,0.7,-0.5',
    'driftengine check-level town.drft --closed',
    'driftengine check-level town.drft --stand spawns.json --reach --camera 3.5',
  ],
  notes: [
    'It looks a full turn from everywhere somebody can stand, and ends with 1 where a player would call something broken.',
    'A game that builds its level itself writes it as { "parts": [ { "name": "floor", "material": "oak", "positions": [ … ], "indices": [ … ] } ] }, and what it draws that is in no file, water or a sky, with --also.',
    'Places are [ [x, y, z], … ], or { "gate": [x, y, z] }: the feet. They and the level have to come from one build.',
  ],
  options: {
    stand: {
      kind: 'text',
      about: 'A file of places to look from: found over the ground where left out',
    },
    reach: {
      kind: 'flag',
      about: 'From everywhere they get to out of the places of --stand: they walk, drop and climb',
    },
    climb: {
      kind: 'number',
      least: 0,
      most: 20,
      about: 'With --reach: how high they get in one go, in metres: 0.5 where left out',
    },
    camera: {
      kind: 'number',
      least: 0.5,
      most: 50,
      about:
        'How far behind them the camera is, in metres: it is looked from there as well, eight ways',
    },
    eyes: {
      kind: 'number',
      least: 0.1,
      most: 50,
      about: 'How high the eyes are over them: 1.6 where left out',
    },
    closed: {
      kind: 'flag',
      about: 'A room with a roof: what goes up and meets nothing is a hole as well',
    },
    solids: {
      kind: 'text',
      about:
        'What is bumped into, where it is another file: the solids kept in the level where left out',
    },
    also: { kind: 'many', about: 'What is drawn as well: more .drft or .json' },
    leave: { kind: 'many', about: 'Parts to say nothing of, by name or material' },
    sun: {
      kind: 'text',
      about: 'The way to the sun the game shades by, as 0.4,0.7,-0.5: every file is held to it',
    },
    most: { kind: 'number', least: 1, about: 'How many findings are told: 30 where left out' },
    out: {
      kind: 'text',
      short: 'o',
      about: 'A picture of the worst of them, from where they are seen',
    },
  },
  async run({ given, options, root }) {
    const [named] = given;
    if (named === undefined)
      throw new Refusal('No level was named', { fix: 'driftengine check-level public/town.drft' });
    const {
      stand,
      eyes = 1.6,
      closed = false,
      also = [],
      leave = [],
      most = 30,
      out,
      sun,
      reach = false,
      climb = 0.5,
      camera,
    } = options;
    if (reach && stand === undefined)
      throw new Refusal('It is not said where they begin', {
        fix: '--stand spawns.json, with the places the game puts somebody at',
      });
    const began = performance.now();
    const level = await asLevel([named, ...also], root);
    const bumped = await solidsFor(named, options.solids, root);
    const suns = await sunsOf([named, ...also], sun, root);
    let from: readonly Triple[] | undefined =
      stand === undefined ? undefined : placesIn(path.resolve(root, stand), stand);
    if (reach && from !== undefined) {
      const { places: got, isCut } = reachedFrom(new Sight(bumped ?? level), from, climb);
      if (got.length === 0)
        throw new Refusal(`Nobody stands at any of the ${from.length} places of ${stand}`, {
          fix: 'They are the feet, over something that holds: the level and the places have to come from one build',
        });
      if (isCut)
        say('  The level goes on farther than is gone through: begin in more places of it');
      from = got;
    }
    const {
      found: seen,
      places,
      rays,
    } = checkLevel(level, {
      eyes,
      closed,
      leave,
      ...(from === undefined ? {} : { stand: from }),
      ...(camera === undefined ? {} : { camera }),
      ...(bumped === null ? {} : { solids: bumped }),
      shadows: level.shadows,
    });
    const found = [...strangeSuns(suns), ...seen];
    if (level.indices.length / 3 > MOST_PIECED)
      say(
        `  ${(level.indices.length / 3e6).toFixed(1)} million triangles: what floats and where the ground ends is not looked for in more than three. Check a part of it for that`,
      );
    const wrong = found.filter(({ isWrong }) => isWrong);
    for (const one of found.slice(0, most))
      (one.isWrong ? warn : say)(
        `${one.isWrong ? '' : '  '}${one.kind}${one.part === undefined ? '' : ` (${one.part})`}${one.kind === 'another sun' ? '' : ` at ${one.at.join(', ')}`}${one.from === undefined ? '' : `, seen from ${one.from.join(', ')}`}: ${one.says}`,
      );
    if (found.length > most) say(`  and ${found.length - most} more`);
    say(
      `${named}: ${wrong.length} wrong and ${found.length - wrong.length} to look at, from ${places} places with ${rays.toLocaleString('en')} lines of sight in ${((performance.now() - began) / 1000).toFixed(1)} s`,
    );
    let picture: string | undefined;
    if (out !== undefined && seen.length > 0)
      picture = await pictured(named, seen.slice(0, 9), out, root, eyes);
    return {
      ok: wrong.length === 0,
      wrong: wrong.length,
      found,
      places,
      ...(picture === undefined ? {} : { picture }),
    };
  },
});

/** What says where the sun is: the game, where it was asked, and then every file that has one of its own. */
async function sunsOf(
  files: readonly string[],
  said: string | undefined,
  root: string,
): Promise<SaidSun[]> {
  const toward = said?.split(',').map(Number) ?? [];
  if (said !== undefined && (toward.length !== 3 || !toward.every(Number.isFinite)))
    throw new Refusal(`"${said}" is no way to the sun`, { fix: 'Three numbers, as 0.4,0.7,-0.5' });
  const asked = said === undefined ? [] : [{ by: 'the game', toward: toward as never }];
  const own = await Promise.all(
    files.map(async (file) => {
      if (!/\.drft$/i.test(file) || !existsSync(path.resolve(root, file))) return [];
      const { asset } = await openAsset(file, root);
      return sunsIn(path.basename(file), asset.lights);
    }),
  );
  return [...asked, ...own.flat()];
}

async function solidsFor(
  named: string,
  said: string | undefined,
  root: string,
): Promise<LevelTriangles | null> {
  const from = (solids: LevelSolids): LevelTriangles => ({
    positions: solids.positions,
    indices: solids.indices,
    parts: solids.parts,
    partOf: solids.partOf,
  });
  if (said !== undefined) return await asLevel([said], root);
  const file = path.resolve(root, named);
  if (!/\.drft$/i.test(file) || !existsSync(file)) return null;
  const { asset } = await openAsset(named, root);
  const kept = solidsIn(asset.data);
  return kept === null ? null : from(kept);
}

async function pictured(
  named: string,
  found: readonly Found[],
  out: string,
  root: string,
  eyes: number,
): Promise<string> {
  const { model } = await openModel(named, root);
  const pictures = await photographed(
    model,
    found.map(({ at, from }) => {
      const eye = from ?? [at[0] + 2.2, at[1] + eyes, at[2] + 2.2];
      return {
        how: 'look' as const,
        round: 0,
        up: 0,
        near: 1,
        floor: false,
        eye: [...eye] as [number, number, number],
        toward: [...at] as [number, number, number],
      };
    }),
    { root, width: 720, height: 480 },
  );
  const sheet = sheetOf(
    pictures.map((picture, i) => ({
      picture,
      says: `${found[i]!.kind} ${found[i]!.part ?? ''} AT ${found[i]!.at.join(' ')}`,
    })),
    Math.min(3, pictures.length),
    480,
  );
  writeWhole(path.resolve(root, out), await encoded(sheet, out));
  say(`${out}: the first ${pictures.length} of them`);
  return out;
}
