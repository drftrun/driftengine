import { afterEach, describe, expect, it } from 'vitest';
import { componentKind, useOwnKinds } from '../project/componentTable.ts';
import { createProject } from '../project/create.ts';
import { fromFiles, toFiles } from '../project/files.ts';
import { shaped } from '../project/shape.ts';
import type { EntityData, ProjectData } from '../project/types.ts';
import { validate } from '../project/validate.ts';
import { NO_INPUT } from '../runtime/input.ts';
import { Play } from '../runtime/play.ts';
import { component, field } from './component.ts';
import { defineCode } from './contract.ts';
import type { GameCode } from './contract.ts';
import { hostFor } from './hosts.ts';

const hover = component('hover', {
  help: 'Goes up.',
  fields: { speed: field.number(2, 'Metres a second.', { min: 0 }), upTo: field.number(10) },
});

const gameWith = (entities: Record<string, EntityData>): ProjectData => {
  const made = createProject('Hovering');
  const scene = made.scenes[made.game.start];
  if (scene === undefined) throw new Error('a new project has a scene');
  scene.entities = entities;
  return made;
};

const box = (components: EntityData['components']): EntityData => ({
  name: 'Box',
  position: [0, 1, 0],
  components: { shape: {}, ...components },
});

const run = (project: ProjectData, code: GameCode, steps: number): [Play, string[]] => {
  const said: string[] = [];
  useOwnKinds(code.components ?? []);
  const play = new Play({
    project,
    scene: project.game.start,
    scripts: hostFor({ scripts: [], code, say: (text) => said.push(text) }),
  });
  for (let i = 0; i < steps; i += 1) play.step(NO_INPUT);
  return [play, said];
};

afterEach(() => useOwnKinds([]));

describe('a component of the game’s own', () => {
  it('is looked up, filled and checked like ours', () => {
    useOwnKinds([hover]);
    expect(componentKind('hover')?.fields.map((one) => one.label)).toEqual(['Speed', 'Up to']);
    const good = gameWith({ a: box({ hover: {} }) });
    const bad = gameWith({ a: box({ hover: { speed: 'fast' } }) });
    const wrong = (project: ProjectData): string[] =>
      validate(project, new Set())
        .map((one) => one.path.join('.'))
        .filter((path) => path.includes('entities'));
    expect(wrong(good)).toEqual([]);
    expect(wrong(bad).some((path) => path.endsWith('hover.speed'))).toBe(true);
    useOwnKinds([]);
    expect(wrong(good).some((path) => path.endsWith('components.hover'))).toBe(true);
  });

  it('cannot take the name of one of ours', () => {
    useOwnKinds([component('shape', { help: 'Not this.' })]);
    expect(componentKind('shape')?.group).toBe('Look');
  });
});

describe('code in a scene', () => {
  it('moves what has its component, with the defaults nobody wrote', () => {
    const code = defineCode({
      components: [hover],
      scene: (play) => ({
        step: (dt) => {
          for (const thing of play.having('hover')) {
            const { position } = thing.node;
            thing.node.setPosition(
              position[0] as number,
              (position[1] as number) + thing.number('hover', 'speed') * dt,
              position[2] as number,
            );
          }
        },
      }),
    });
    const [play, said] = run(gameWith({ a: box({ hover: {} }), b: box({}) }), code, 60);
    expect(said).toEqual([]);
    expect(play.find('a')?.y).toBeCloseTo(3, 4);
    expect(play.find('b')?.y).toBeCloseTo(1, 4);
  });

  it('is called in order within a step, and told when the scene ends', () => {
    const heard: string[] = [];
    const code = defineCode({
      scene: () => ({
        before: () => heard.push('before'),
        step: () => heard.push('step'),
        after: () => heard.push('after'),
        end: () => heard.push('end'),
      }),
    });
    const [play] = run(gameWith({ a: box({}) }), code, 1);
    play.dispose();
    expect(heard).toEqual(['before', 'step', 'after', 'end']);
  });

  it('stops a part that fails, says so once, and goes on with the others', () => {
    let steps = 0;
    const code = defineCode({
      scene: () => ({
        before: () => {
          throw new Error('no door here');
        },
        step: () => {
          steps += 1;
        },
      }),
    });
    const [, said] = run(gameWith({ a: box({}) }), code, 30);
    expect(said).toEqual(['scene.before Error: no door here']);
    expect(steps).toBe(30);
  });
});

describe('the files of it', () => {
  it('go to a folder and come back, with nothing hidden or outside code/', () => {
    const made = gameWith({ a: box({}) });
    made.code = { 'code/main.ts': 'export default {}', 'code/look/sky.wgsl': 'fn a() {}' };
    const files = toFiles(made);
    files.set('code/.env', 'SECRET=1');
    files.set('src/main.ts', 'not ours');
    const back = fromFiles(
      files.keys(),
      (path) => files.get(path),
      () => 0,
    );
    expect(back.project.code).toEqual(made.code);
  });

  it('are refused where a path leaves the folder', () => {
    const made = gameWith({ a: box({}) });
    expect('project' in shaped({ ...made, code: { 'code/main.ts': '' } })).toBe(true);
    for (const path of ['code/../game.json', 'main.ts', 'code/run.exe'])
      expect('why' in shaped({ ...made, code: { [path]: '' } })).toBe(true);
  });

  it('may be missing from a project saved before there were any', () => {
    const { code: _, ...older } = gameWith({ a: box({}) });
    const read = shaped(older);
    expect('project' in read && read.project.code).toEqual({});
  });
});
