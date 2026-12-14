import { describe, expect, it } from 'vitest';
import { compileScripts } from '../runtime/compile.ts';
import { COMPONENTS } from './componentTable.ts';
import { formatGuide, scriptGuide } from './guide.ts';
import { HUD, hudKind } from './hudTable.ts';
import { NO_INPUT } from '../runtime/input.ts';
import { Play } from '../runtime/play.ts';
import { createProject } from './create.ts';
import { DOS, IFS, WHENS } from './rulesTable.ts';
import { shaped } from './shape.ts';
import { validate } from './validate.ts';

describe('the guide to the format', () => {
  it('SAYS EVERY KIND AND EVERY FIELD THERE IS, long and brief', () => {
    for (const guide of [formatGuide(), formatGuide({ brief: true })]) {
      for (const kind of [...COMPONENTS, ...HUD, ...WHENS, ...IFS, ...DOS]) {
        expect(guide).toContain(kind.type);
        for (const field of kind.fields) expect(guide).toContain(field.name);
      }
      expect(guide).not.toContain('undefined');
    }
    expect(formatGuide({ brief: true }).length).toBeLessThan(formatGuide().length * 0.6);
    expect(hudKind('text')).toBeDefined();
  });

  it('GIVES A SCRIPT THAT COMPILES, since an agent copies it as it stands', async () => {
    const source = /```\n([\s\S]*?)```/.exec(scriptGuide([]))?.[1] ?? '';
    const { diagnostics, components } = await compileScripts({ 'scripts/floater.drs': source });
    expect(diagnostics).toEqual([]);
    expect(components.map((one) => one.name)).toEqual(['Floater']);
  });

  it('SHOWS A PREFAB THAT IS ONE, root and all', () => {
    const [, held = ''] = /## A prefab[\s\S]*?```json\n([\s\S]*?)```/.exec(formatGuide()) ?? [];
    const project = createProject('Guide');
    const made = shaped({ ...project, prefabs: { fly: JSON.parse(held) as unknown } });
    expect('why' in made ? made.why : validate(made.project)).toEqual([]);
  });

  it('SHOWS A FIGHT AND A RACE THAT ARE PLAYED AS THEY STAND', () => {
    const held = (title: string): unknown[] => {
      const [part = ''] = new RegExp(`## ${title}[\\s\\S]*?(?=\\n## )`).exec(formatGuide()) ?? [];
      return [...part.matchAll(/```json\n([\s\S]*?)```/g)].map(
        ([, one = '']) => JSON.parse(one) as unknown,
      );
    };
    const play = (entities: unknown, moves: unknown = undefined): Play => {
      const project = createProject('Guide');
      const made = shaped({
        ...project,
        game: { ...project.game, variables: { speed: 0 } },
        scenes: { main: { entities } },
        ...(moves === undefined ? {} : { moves: { heron: moves } }),
      });
      if ('why' in made) throw new Error(made.why);
      expect(validate(made.project)).toEqual([]);
      const run = new Play({ project: made.project, scene: 'main' });
      for (let i = 0; i < 600; i += 1) run.step(NO_INPUT);
      expect(run.takeCues().filter((one) => one.kind === 'log')).toEqual([]);
      return run;
    };
    const [ring, heron] = held('A fight');
    const fight = play(ring, heron);
    expect(fight.number('health1')).toBeLessThan(100);
    const [circuit] = held('A race');
    const race = play(circuit);
    expect(race.variables.get('place')).toBe(2);
    expect(race.variables.get('racers')).toBe(2);
  });
});
