import { describe, expect, it } from 'vitest';
import { createProject } from './create.ts';
import { shaped } from './shape.ts';

const spoiled = (change: (project: Record<string, never>) => void): string => {
  const project = structuredClone(createProject('Shape')) as unknown as Record<string, never>;
  change(project);
  const made = shaped(project);
  return 'why' in made ? made.why : 'it was taken';
};

describe('whether something is a project', () => {
  it('TAKES ONE THAT IS, as it is', () => {
    const project = createProject('Shape');
    expect(shaped(project)).toEqual({ project });
    expect(shaped(JSON.parse(JSON.stringify(project)))).toEqual({ project });
  });

  it('fills in what a person or an agent leaves out', () => {
    const made = shaped({
      game: { name: 'Small' },
      scenes: { main: { entities: { box: { components: { shape: {} } } } } },
    });
    expect(made).toMatchObject({
      project: {
        game: { name: 'Small', start: 'main', saved: [] },
        scenes: { main: { name: 'main', hud: {}, rules: [], entities: { box: { name: 'box' } } } },
        prefabs: {},
      },
    });
  });

  it.each<[string, (project: Record<string, never>) => void, RegExp]>([
    [
      'not an object',
      (one) => ((one as Record<string, unknown>)['scenes'] = 7),
      /scenes has to be an object/,
    ],
    [
      'a thing that is nothing',
      (one) => ((one['scenes']['main']['entities']['player'] as unknown) = null),
      /player has to be an object/,
    ],
    [
      'a place of two numbers',
      (one) => ((one['scenes']['main']['entities']['player']['position'] as unknown) = [1, 2]),
      /position has to be three numbers/,
    ],
    [
      'a place that is not a number',
      (one) =>
        ((one['scenes']['main']['entities']['player']['position'] as unknown) = [1, Number.NaN, 2]),
      /position has to be three numbers/,
    ],
    [
      'rules that are not a list',
      (one) => ((one['scenes']['main']['rules'] as unknown) = {}),
      /rules has to be a list/,
    ],
    [
      'a step with no type',
      (one) => ((one['scenes']['main']['rules'] as unknown) = [{ when: {}, do: [] }]),
      /when.type has to be text/,
    ],
    [
      'an object inside a component',
      (one) =>
        ((one['scenes']['main']['entities']['player']['components']['shape'] as unknown) = {
          size: { x: 1 },
        }),
      /shape.size has to be a number, text/,
    ],
    [
      'a thing that hangs from itself',
      (one) => {
        (one['scenes']['main']['entities']['player'] as Record<string, unknown>)['parent'] =
          'camera';
        (one['scenes']['main']['entities']['camera'] as Record<string, unknown>)['parent'] =
          'player';
      },
      /hangs from itself/,
    ],
    [
      'a file outside assets',
      (one) =>
        ((one['assets'] as Record<string, unknown>)['assets/../game.json'] = {
          kind: 'image',
          size: 1,
        }),
      /has to be under assets/,
    ],
    [
      'a prefab with no root',
      (one) =>
        ((one['prefabs'] as Record<string, unknown>)['coin'] = { root: 'x', entities: { y: {} } }),
      /root has to be the id/,
    ],
    [
      'an id with a path in it',
      (one) => ((one['scenes']['main']['entities'] as Record<string, unknown>)['a/b'] = {}),
      /has an id with something other/,
    ],
  ])('REFUSES %s, and says where', (_, change, why) => {
    expect(spoiled(change)).toMatch(why);
  });

  it('TAKES A PROGRAM AS LARGE AS ALL OF A GAME’S CODE MAY BE in one file, and no larger', () => {
    const withCode = (letters: number): string =>
      spoiled((one) => {
        (one as Record<string, unknown>)['code'] = { 'code/main.js': ' '.repeat(letters) };
      });
    expect(withCode(6 * 1024 * 1024)).toBe('it was taken');
    expect(withCode(6 * 1024 * 1024 + 1)).toMatch(/code\/main\.js/);
  });

  it('refuses what is not a project at all', () => {
    for (const one of [null, 3, 'game', [], {}]) expect(shaped(one)).toHaveProperty('why');
  });
});
