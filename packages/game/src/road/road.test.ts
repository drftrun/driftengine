/** Roads, the cars on them and the races along them. */
import { describe, expect, it } from 'vitest';

import { createProject } from '../project/create.ts';
import type { ComponentData, EntityData, ProjectData, Triple } from '../project/types.ts';
import { validate } from '../project/validate.ts';
import { groundAt } from '../runtime/ground.ts';
import { NO_INPUT } from '../runtime/input.ts';
import { Play } from '../runtime/play.ts';
import { carOf } from '../runtime/vehicle.ts';
import { ROAD_POINTS } from './firstRoad.ts';
import { makeLine, onRoad, roadPlace } from './line.ts';
import type { OnRoad } from './line.ts';
import { raceOf } from './race.ts';
import type { Race } from './race.ts';
import { roadMeshes, roadSolid } from './surface.ts';

const nowhere = (): OnRoad => ({ index: 0, along: 0, left: 0, above: 0, far: 0 });
/** A circle of points, forty metres round its middle. */
const CIRCLE: Triple[] = Array.from({ length: 12 }, (_, i) => [
  Math.sin((i / 12) * Math.PI * 2) * 40,
  0,
  Math.cos((i / 12) * Math.PI * 2) * 40,
]);

describe('the line of a road', () => {
  it('goes through every place it was given, and is as long as it is', () => {
    const line = makeLine(CIRCLE, { loop: true, bank: 0 });
    /* Round a circle of forty metres is 251.3, and the curve is a little inside it. */
    expect(line.length).toBeGreaterThan(249);
    expect(line.length).toBeLessThan(251.4);
    const on = nowhere();
    for (const [x, y, z] of CIRCLE)
      expect(Math.abs(onRoad(line, x, y, z, -1, on).left)).toBeLessThan(0.06);
  });

  it('bends as a circle does, to the left where it goes round that way, and leans in', () => {
    const line = makeLine(CIRCLE, { loop: true, bank: 0.5 });
    /* The points go round from +z towards +x: facing +x at the first, with the middle of the circle on the left. */
    for (const one of line.bend) expect(one).toBeCloseTo(1 / 40, 2);
    for (const one of line.lean) expect(one).toBeGreaterThan(0);
    const [outside, inside] = [
      roadPlace(line, 10, -4, { x: 0, y: 0, z: 0, heading: 0 }).y,
      roadPlace(line, 10, 4, { x: 0, y: 0, z: 0, heading: 0 }).y,
    ];
    expect(outside).toBeGreaterThan(inside + 0.3);
  });

  it('A PLACE ON IT IS FOUND WHERE IT WAS PUT', () => {
    const line = makeLine(ROAD_POINTS, { loop: true, bank: 0.4 });
    const on = nowhere();
    for (const [along, left] of [
      [12, 2],
      [90, -3],
      [200, 0.5],
      [line.length - 1, 1],
    ] as const) {
      const { x, y, z } = roadPlace(line, along, left, { x: 0, y: 0, z: 0, heading: 0 });
      onRoad(line, x, y, z, -1, on);
      expect(Math.abs(on.along - along)).toBeLessThan(0.35);
      expect(on.left).toBeCloseTo(left, 1);
      expect(Math.abs(on.above)).toBeLessThan(0.06);
    }
  });

  it('every face of what is driven on looks up, and the walls look in', () => {
    const line = makeLine(ROAD_POINTS, { loop: true });
    const { positions, indices } = roadSolid(line, { barriers: 'walls', edge: 'kerbs' });
    const normal = (i: number): number => {
      const p = (k: number, c: number): number =>
        positions[(indices[i + k] as number) * 3 + c] as number;
      const [ux, uz, vx, vz] = [
        p(1, 0) - p(0, 0),
        p(1, 2) - p(0, 2),
        p(2, 0) - p(0, 0),
        p(2, 2) - p(0, 2),
      ];
      return uz * vx - ux * vz;
    };
    for (let i = 0; i < indices.length; i += 3) expect(normal(i)).toBeGreaterThan(-1e-3);
    const { surface, beside } = roadMeshes(line, {
      marks: 'lanes',
      barriers: 'rails',
      edge: 'pavement',
      start: true,
    });
    for (let i = 1; i < surface.normals.length; i += 3)
      expect(surface.normals[i]).toBeGreaterThan(0.9);
    expect(beside?.positions.every(Number.isFinite)).toBe(true);
  });
});

const circuit = (
  cars: Record<string, ComponentData>,
  race: ComponentData,
  road: ComponentData = {},
): ProjectData => {
  const project = createProject('Circuit');
  const scene = project.scenes['main'];
  if (scene === undefined) throw new Error('no scene');
  const entities: Record<string, EntityData> = {
    land: {
      name: 'Land',
      components: { terrain: { size: 300, height: 14, hills: 50, seed: 3 }, body: {} },
    },
    road: {
      name: 'Road',
      position: [-30, 2, -20],
      components: { road: { loop: true, width: 11, start: true, ...road } },
    },
    camera: { name: 'Camera', components: { camera: {} } },
    race: { name: 'Race', components: { race } },
  };
  for (const [id, vehicle] of Object.entries(cars))
    entities[id] = {
      name: id,
      position: [0, 3, 0],
      ...(vehicle['control'] === undefined ? { tags: ['player'] } : {}),
      components: { car: {}, vehicle },
    };
  scene.entities = entities;
  return project;
};
const rival = (skill: number): ComponentData => ({ control: 'rival', skill, speed: 42 });

describe('a road over hills', () => {
  it('HAS THE GROUND JUST UNDER IT ALL THE WAY ROUND', () => {
    const play = new Play({ project: circuit({ me: {} }, {}), scene: 'main' });
    const [line] = play.roads;
    const [land] = play.having('terrain');
    const ground = land === undefined ? undefined : play.ground(land);
    if (line === undefined || ground === undefined) throw new Error('no road');
    for (let along = 0; along < line.length; along += 3)
      for (const left of [-5, 0, 5]) {
        const { x, y, z } = roadPlace(line, along, left, { x: 0, y: 0, z: 0, heading: 0 });
        const under = y - (groundAt(ground, x, z) ?? Number.NaN);
        expect(under, `${along} along, ${left} left`).toBeGreaterThan(0.02);
        expect(under, `${along} along, ${left} left`).toBeLessThan(0.75);
      }
  });
});

describe('a race', () => {
  const run = (
    project: ProjectData,
    seconds: number,
    seed = 1,
  ): { readonly play: Play; readonly race: Race } => {
    const play = new Play({ project, scene: 'main', seed });
    const [holder] = play.having('race');
    for (let i = 0; i < seconds * 60 && play.over === null; i += 1) play.step(NO_INPUT);
    const race = holder === undefined ? null : raceOf(play, holder);
    if (race === null) throw new Error('no race');
    return { play, race };
  };

  it('RIVALS GO ROUND, FINISH, AND THE BETTER ONE IS FIRST', () => {
    const { race } = run(
      circuit(
        { slow: rival(0.15), quick: rival(0.95) },
        { laps: 2, count: 1, catchUp: 0, atEnd: 'rules' },
      ),
      110,
    );
    expect(race.racers.map((one) => one.finished > 0)).toEqual([true, true]);
    expect(race.order[0]?.thing.id).toBe('quick');
    /* Nobody was put back on the road on the way: what was driven is what was counted. */
    for (const one of race.racers) expect(one.gone).toBeGreaterThan(race.line.length * 2 - 1);
  });

  it('is the same race every time', () => {
    const [a, b] = [0, 1].map(
      () =>
        run(
          circuit(
            { one: rival(0.5), two: rival(0.6), three: rival(0.7) },
            { laps: 1, atEnd: 'rules' },
          ),
          25,
        ).race,
    );
    expect(a?.racers.map((one) => one.gone)).toEqual(b?.racers.map((one) => one.gone));
  });

  it('holds everybody until the count is over, the player at the back', () => {
    const { play, race } = run(circuit({ me: {}, other: rival(0.5) }, { count: 3 }), 2.5);
    expect(race.stage).toBe('count');
    expect(play.variables.get('announce')).toBe('1');
    expect(race.racers.at(-1)?.thing.id).toBe('me');
    for (const { thing } of race.racers)
      expect(Math.abs(carOf(play, thing).speed)).toBeLessThan(0.3);
    expect(play.variables.get('place')).toBe(2);
  });

  it('puts a player back who left the road, and loses the race for one who never goes', () => {
    const project = circuit({ me: {}, other: rival(0.9) }, { count: 0, laps: 1 });
    const play = new Play({ project, scene: 'main' });
    const me = play.find('me');
    if (me === undefined) throw new Error('nobody');
    for (let i = 0; i < 30; i += 1) play.step(NO_INPUT);
    const race = raceOf(play, play.having('race')[0] as never) as Race;
    const before = race.racers.find((one) => one.thing === me)?.gone ?? 0;
    play.teleport(me, me.x + 60, me.y + 6, me.z);
    for (let i = 0; i < 240; i += 1) play.step(NO_INPUT);
    /* And across the grass is no shorter: what was driven is what counts. */
    expect(race.racers.find((one) => one.thing === me)?.gone).toBeCloseTo(before, 0);
    const [line] = play.roads;
    expect(
      Math.abs(onRoad(line as NonNullable<typeof line>, me.x, me.y, me.z, -1, nowhere()).left),
    ).toBeLessThan(5);
  });

  it('a circuit is a project with nothing wrong in it', () => {
    expect(validate(circuit({ me: {}, other: rival(0.5) }, {}))).toEqual([]);
  });
});
