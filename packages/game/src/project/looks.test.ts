import { expect, it } from 'vitest';
import { createProject } from './create.ts';
import { defaultsOf } from './fields.ts';
import { LOOKS, LOOK_FIELDS, lookOf, worldOf } from './looks.ts';
import type { LookName } from './looks.ts';
import { stagesIn } from './stages.ts';
import type { ProjectData } from './types.ts';
import { validate } from './validate.ts';
import { WORLD } from './worldTable.ts';
import { Play } from '../runtime/play.ts';
import { NO_INPUT } from '../runtime/input.ts';

const names = Object.keys(LOOKS) as LookName[];

it.each(names)('%s IS A WORLD THAT CAN BE, and is known again for what it is', (name) => {
  const project = createProject('Look');
  const scene = project.scenes['main'];
  if (scene === undefined) throw new Error('no scene');
  scene.world = { ...worldOf(name), music: 'calm' };
  expect(validate(project, new Set())).toEqual([]);
  expect(lookOf(scene.world)).toBe(name);
  expect(lookOf({ ...scene.world, fog: 0.987 })).toBeNull();
});

it('ONE LOOK LEAVES NOTHING OF THE ONE BEFORE IT', () => {
  const usual = defaultsOf(WORLD);
  for (const field of LOOK_FIELDS)
    expect([field, Object.hasOwn(usual, field)]).toEqual([field, true]);
  for (const name of names)
    expect(Object.keys(worldOf(name)).sort()).toEqual([...LOOK_FIELDS].sort());
  expect({ ...worldOf('storm'), ...worldOf('noon') }['weather']).toBe('clear');
});

const turned = (from: LookName, to: LookName, seconds: number): Play => {
  const project = createProject('Turn');
  const scene = project.scenes['main'];
  if (scene === undefined) throw new Error('no scene');
  scene.world = { ...worldOf(from) };
  scene.rules = [{ when: { type: 'start' }, do: [{ type: 'look', look: to, seconds }] }];
  return new Play({ project, scene: 'main', scripts: null });
};

it('A RULE TURNS ONE INTO ANOTHER, and the hour goes past midnight and not back through the day', () => {
  const play = turned('night', 'dawn', 2);
  const hours: number[] = [];
  for (let i = 0; i < 150; i += 1) {
    play.step(NO_INPUT);
    hours.push(Number(play.world['hour']));
  }
  expect(hours.every((hour) => hour >= 23 || hour <= 6.41)).toBe(true);
  for (const [field, value] of Object.entries(worldOf('dawn'))) {
    if (typeof value === 'number') expect(Number(play.world[field])).toBeCloseTo(value, 6);
    else expect([field, play.world[field]]).toEqual([field, value]);
  }
});

it('TWO SCENES THAT CAN BE CHOSEN MAKE A CHOICE, and one is none', () => {
  const made = (worlds: Record<string, Record<string, unknown>>): ProjectData => {
    const project = createProject('Stages');
    const main = project.scenes['main'];
    if (main === undefined) throw new Error('no scene');
    return {
      ...project,
      scenes: Object.fromEntries(
        Object.entries(worlds).map(([id, world]) => [id, { ...main, name: id, world }]),
      ) as ProjectData['scenes'],
    };
  };
  expect(stagesIn(made({ one: { stage: true }, two: {} }))).toEqual([]);
  expect(
    stagesIn(
      made({
        one: { stage: true, ...worldOf('snow'), stageWords: 'Cold' },
        menu: {},
        two: { stage: true, hour: 23, stagePicture: 'assets/two.webp' },
      }),
    ),
  ).toEqual([
    { id: 'one', name: 'one', words: 'Cold', picture: null, colors: LOOKS.snow.colors },
    { id: 'two', name: 'two', words: '', picture: 'assets/two.webp', colors: LOOKS.night.colors },
  ]);
});
