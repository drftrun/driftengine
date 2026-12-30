import { describe, expect, it } from 'vitest';

import { applyEdits } from '../edit/edits.ts';
import { createProject } from '../project/create.ts';
import type { ProjectData } from '../project/types.ts';
import { compileScripts } from '../runtime/compile.ts';
import { behaviourFrom, behaviourOf, behaviourText, lettingIn } from './behaviour.ts';

const DOOR =
  'import { half } from "./sums"\n\ncomponent Door {\n    open: f32 = 0\n}\n\nsystem Doors {\n    writes Door\n    update {\n        for e in query<Door>() {\n            e.Door.open = half(e.Door.open)\n        }\n    }\n}\n';
const SUMS = 'fn half(x: f32) -> f32 {\n    return x / 2\n}\n';
const PLACE = ['scenes', 'main'];

/** A game with a door in it, and one with nothing but a model. */
function games(): { from: ProjectData; to: ProjectData } {
  const from = createProject('From');
  from.scripts = {
    'scripts/door.drs': DOOR,
    'scripts/sums.drs': SUMS,
    'scripts/other.drs': 'component Other {\n    x: f32 = 1\n}\n',
  };
  const to = createProject('To');
  (to.scenes['main'] as { entities: Record<string, unknown> }).entities['gate'] = {
    name: 'Gate',
    components: { model: { file: 'assets/gate.drft' } },
  };
  return { from, to };
}
const declared = async (project: ProjectData) => (await compileScripts(project.scripts)).components;
const kept = async (from: ProjectData) => {
  const thing = {
    name: 'Door',
    components: { model: { file: 'assets/gate.drft' }, Door: { open: 0.4 }, body: {} },
  };
  const made = behaviourOf(from, thing, await declared(from));
  if (made === null) throw new Error('nothing kept');
  return made;
};

describe('what an object does, in its own file', () => {
  it('IS THE SCRIPTS IT NEEDS AND WHAT THEY ARE SET TO, and nothing else of the game', async () => {
    const { from } = games();
    const made = await kept(from);
    expect(made).toEqual({
      scripts: { 'scripts/door.drs': DOOR, 'scripts/sums.drs': SUMS },
      wears: { Door: { open: 0.4 } },
    });
    expect(behaviourFrom(behaviourText(made))).toEqual(made);
    expect(
      behaviourOf(from, { name: 'Rock', components: { body: {} } }, await declared(from)),
    ).toBeNull();
  });

  it('LET INTO ANOTHER GAME IT IS A SCRIPT OF THAT GAME, which compiles and is on the thing', async () => {
    const { from, to } = games();
    const { project: next } = applyEdits(
      to,
      lettingIn(to, PLACE, 'gate', 'gate', await kept(from), []),
    );
    const { diagnostics, components } = await compileScripts(next.scripts);
    expect(diagnostics).toEqual([]);
    expect(components.map((one) => one.path)).toEqual(['scripts/door.drs']);
    expect(next.scenes['main']?.entities['gate']?.components?.['Door']).toEqual({ open: 0.4 });
    /* A second of them brings nothing new. */
    const again = lettingIn(next, PLACE, 'gate', 'gate', await kept(from), components);
    expect(again.map((one) => ('set' in one ? one.set[0] : ''))).toEqual(['scenes']);
  });

  it('A SCRIPT OF THE SAME NAME IS KEPT, the file’s goes beside it, and two of one component are refused in words', async () => {
    const { from, to } = games();
    to.scripts = { 'scripts/door.drs': 'component Hatch {\n    x: f32 = 1\n}\n' };
    const { project: next } = applyEdits(
      to,
      lettingIn(to, PLACE, 'gate', 'Old gate', await kept(from), await declared(to)),
    );
    expect(Object.keys(next.scripts).sort()).toEqual([
      'scripts/door.drs',
      'scripts/old-gate/door.drs',
      'scripts/old-gate/sums.drs',
    ]);
    expect((await compileScripts(next.scripts)).diagnostics).toEqual([]);
    to.scripts = { 'scripts/mine.drs': 'component Door {\n    wide: f32 = 1\n}\n' };
    const mine = await declared(to);
    const brought = await kept(from);
    expect(() => lettingIn(to, PLACE, 'gate', 'gate', brought, mine)).toThrow(
      /scripts\/mine\.drs has a component called Door/,
    );
  });

  it('WHAT COMES FROM OUTSIDE IS TAKEN FOR A SCRIPT ONLY WHERE IT IS ONE', () => {
    for (const bad of [
      '',
      '[]',
      '{}',
      '{"scripts":{}}',
      '{"scripts":{"scripts/../a.drs":"x"}}',
      '{"scripts":{"code/main.ts":"x"}}',
      '{"scripts":{"scripts/a.drs":3}}',
      undefined,
      4,
    ])
      expect(behaviourFrom(bad)).toBeNull();
    expect(
      behaviourFrom('{"scripts":{"scripts/a.drs":"x"},"wears":{"model":{"file":"y"},"A":{"b":1}}}'),
    ).toEqual({ scripts: { 'scripts/a.drs': 'x' }, wears: { A: { b: 1 } } });
  });
});
