import { describe, expect, it } from 'vitest';
import { createProject } from '../project/create.ts';
import { fromFiles, toFiles } from '../project/files.ts';
import { actionsUsed } from '../project/references.ts';
import { sayRule } from '../project/say.ts';
import type { ProjectData, Rule } from '../project/types.ts';
import { validate } from '../project/validate.ts';
import { GameDocument, touches } from './document.ts';
import { applyEdits } from './edits.ts';
import {
  addEntity,
  duplicateEntities,
  makePrefab,
  removeEntities,
  reparent,
  setField,
  worldPosition,
} from './operations.ts';

const MAIN = ['scenes', 'main'] as const;

function withGuard(): ProjectData {
  const project = createProject('Test');
  const scene = project.scenes['main'];
  if (scene === undefined) throw new Error('no scene');
  scene.entities['guard'] = {
    name: 'Guard',
    position: [4, 0, 0],
    components: { mind: { target: 'player' } },
  };
  scene.entities['lamp'] = {
    name: 'Lamp',
    parent: 'guard',
    position: [0, 2, 0],
    components: { light: {} },
    rules: [
      {
        when: { type: 'touch', who: 'guard', by: 'player' },
        do: [{ type: 'show', who: 'lamp', how: 'hide' }],
      },
    ],
  };
  return project;
}

describe('a document', () => {
  it('TAKES EVERY CHANGE BACK EXACTLY, and never writes to what it was given', () => {
    const start = withGuard();
    const frozen = JSON.stringify(start);
    const doc = new GameDocument(start);
    doc.apply(addEntity(doc.project, MAIN, { name: 'Coin', components: { pickup: {} } }));
    doc.apply(removeEntities(doc.project, MAIN, ['guard']));
    doc.apply({
      label: 'list',
      edits: [{ insert: ['scenes', 'main', 'rules', 0], to: { when: { type: 'start' }, do: [] } }],
    });
    doc.apply({ label: 'list', edits: [{ remove: ['scenes', 'main', 'rules', 0] }] });
    expect(doc.project.scenes['main']?.entities['lamp']).toBeUndefined();
    const after = JSON.stringify(doc.project);
    while (doc.undo() !== null);
    expect(doc.project).toEqual(JSON.parse(frozen));
    expect(JSON.stringify(start)).toBe(frozen);
    while (doc.redo() !== null);
    expect(doc.project).toEqual(JSON.parse(after));
  });

  it('makes one step of a drag and a second step of the next drag', () => {
    const doc = new GameDocument(createProject());
    const drag = (x: number): void => {
      doc.apply({ ...setField(MAIN, 'player', 'character', 'speed', x, 'Speed') });
    };
    drag(7);
    drag(8);
    doc.seal();
    drag(9);
    doc.undo();
    expect(
      doc.project.scenes['main']?.entities['player']?.components?.['character']?.['speed'],
    ).toBe(8);
    doc.undo();
    expect(
      doc.project.scenes['main']?.entities['player']?.components?.['character']?.['speed'],
    ).toBeUndefined();
    expect(doc.undoLabel).toBeNull();
  });

  it('says where a change was made', () => {
    const doc = new GameDocument(createProject());
    let heard = 0;
    doc.listen((paths) => {
      if (touches(paths, 'scenes', 'main', 'entities', 'player')) heard += 1;
    });
    doc.apply(setField(MAIN, 'player', 'character', 'speed', 7, 'Speed'));
    doc.apply(setField(MAIN, 'camera', 'camera', 'fov', 70, 'View'));
    expect(heard).toBe(1);
  });

  it('refuses a path that would reach the prototype of everything', () => {
    expect(() => applyEdits(createProject(), [{ set: ['__proto__', 'x'], to: 1 }])).toThrow(
      /not a place/,
    );
  });
});

describe('operations', () => {
  it('A COPY POINTS AT ITS OWN PARTS, and a tag spelled like an id is left alone', () => {
    const project = withGuard();
    const made = duplicateEntities(project, MAIN, ['guard']);
    const { project: after } = applyEdits(project, made.edits);
    const entities = after.scenes['main']?.entities ?? {};
    expect(made.ids).toEqual(['guard-2']);
    expect(entities['lamp-2']?.parent).toBe('guard-2');
    expect(entities['lamp-2']?.rules?.[0]?.when).toEqual({
      type: 'touch',
      who: 'guard-2',
      by: 'player',
    });
    expect(entities['lamp-2']?.rules?.[0]?.do[0]?.['who']).toBe('lamp-2');
    /* `player` is both an entity here and the tag the mind looks for. */
    const both = duplicateEntities(project, MAIN, ['player', 'guard']);
    const copied = applyEdits(project, both.edits).project.scenes['main']?.entities['guard-2'];
    expect(copied?.components?.['mind']?.['target']).toBe('player');
  });

  it('will not hang a thing from its own child', () => {
    const project = withGuard();
    expect(reparent(project, MAIN, 'guard', 'lamp')).toMatch(/cannot hang from itself/);
    expect(reparent(project, MAIN, 'lamp', null)).toMatchObject({ label: 'Move Lamp' });
  });

  it('a prefab holds the branch and leaves one copy standing where it stood', () => {
    const project = withGuard();
    const made = makePrefab(project, 'main', 'guard');
    if (typeof made === 'string') throw new Error(made);
    const { project: after } = applyEdits(project, made.edits);
    expect(Object.keys(after.prefabs['guard']?.entities ?? {})).toEqual(['guard', 'lamp']);
    expect(after.scenes['main']?.entities['guard']).toEqual({
      name: 'Guard',
      position: [4, 0, 0],
      components: { prefab: { prefab: 'guard' } },
    });
    expect(after.scenes['main']?.entities['lamp']).toBeUndefined();
  });

  it('finds where a thing is through what it hangs from', () => {
    /* Two metres in front of something turned a quarter to its left and twice as large: four along x. */
    const at = worldPosition(
      {
        a: { name: 'a', position: [10, 0, 0], rotation: [0, 90, 0], scale: [2, 2, 2] },
        b: { name: 'b', parent: 'a', position: [0, 1, 2] },
      },
      'b',
    );
    expect(at.map((one) => Math.round(one * 1e6) / 1e6)).toEqual([14, 2, 0]);
  });
});

describe('files', () => {
  it('come back as the project they were', () => {
    const project = withGuard();
    project.scripts['scripts/door.drs'] = 'component Door { open: bool = false }\n';
    project.assets['assets/coin.glb'] = { kind: 'model', size: 12, credit: 'Somebody, CC0' };
    const files = toFiles(project);
    const read = fromFiles(
      [...files.keys(), 'assets/coin.glb'],
      (path) => files.get(path),
      () => 12,
    );
    expect(read.problems).toEqual([]);
    expect(read.project).toEqual(project);
  });

  it('one broken scene is said by name and the rest still opens', () => {
    const files = toFiles(withGuard());
    files.set('scenes/attic.json', '{ "name": ');
    const read = fromFiles(
      files.keys(),
      (path) => files.get(path),
      () => 0,
    );
    expect(read.problems).toHaveLength(1);
    expect(read.problems[0]?.path).toBe('scenes/attic.json');
    expect(Object.keys(read.project.scenes)).toEqual(['main']);
  });
});

describe('validation', () => {
  it('has nothing to say about a new game', () => {
    expect(validate(createProject())).toEqual([]);
  });

  it('SAYS WHAT IS WRONG AND WHERE: a missing prefab, a wrong number, an unknown component', () => {
    const project = withGuard();
    const guard = project.scenes['main']?.entities['guard'];
    if (guard === undefined) throw new Error('no guard');
    guard.components = { mind: { sight: -1 }, wings: {}, Door: {}, spawner: { prefab: 'rat' } };
    const found = validate(project).map((one) => [one.path.slice(3).join('.'), one.severity]);
    expect(found).toContainEqual(['guard.components.mind.sight', 'error']);
    expect(found).toContainEqual(['guard.components.wings', 'error']);
    expect(found).toContainEqual(['guard.components.Door', 'error']);
    expect(found).toContainEqual(['guard.components.spawner.prefab', 'error']);
    expect(validate(project, new Set(['Door'])).some((one) => one.message.includes('Door'))).toBe(
      false,
    );
  });
});

describe('a rule as a sentence', () => {
  it('reads as one, with names where the file has ids', () => {
    const rule: Rule = {
      when: { type: 'touch', who: 'self', by: 'player' },
      if: [{ type: 'variable', variable: 'score', is: '>=', value: 3 }],
      do: [
        { type: 'destroy', who: 'guard' },
        { type: 'sound', built: 'win' },
      ],
    };
    expect(sayRule(rule, { entities: withGuard().scenes['main']?.entities })).toBe(
      'When player touches this and score is at least 3, remove Guard, then play the sound Win.',
    );
  });
});

describe('the files of a project', () => {
  it('WRITES A PLACE ON ONE LINE and reads the same project back', () => {
    const project = createProject('Lines');
    const files = toFiles(project);
    expect(files.get('scenes/main.json')).toContain('"position": [0, 5, 9]');
    const back = fromFiles(
      files.keys(),
      (path) => files.get(path),
      () => 0,
    );
    expect(back.problems).toEqual([]);
    expect(back.project).toEqual(project);
  });

  it('KNOWS WHICH INPUTS A GAME ASKS FOR, said or usual, so a phone shows those and no others', () => {
    const project = createProject('Keys');
    expect([...actionsUsed(project)].sort()).toEqual(['jump', 'move']);
    const player = project.scenes['main']?.entities['player'];
    if (player !== undefined) {
      player.components = { ...player.components, launcher: {} };
      player.rules = [{ when: { type: 'press' }, do: [] }];
    }
    expect([...actionsUsed(project)].sort()).toEqual(['fire', 'jump', 'move', 'use']);
  });

  it('SOMEBODY WHO CANNOT JUMP IS OFFERED NO BUTTON FOR IT, until a rule or a script lets them', () => {
    const project = createProject('Boat');
    const player = project.scenes['main']?.entities['player'];
    if (player === undefined) throw new Error('A new game has a player.');
    player.components = { ...player.components, character: { jumpHeight: 0 } };
    expect([...actionsUsed(project)]).toEqual(['move']);
    project.scripts['scripts/legs.drs'] = 'game.change(player, "character.jumpHeight", 2.0)';
    expect([...actionsUsed(project)].sort()).toEqual(['jump', 'move']);
    project.scripts = {};
    player.rules = [
      {
        when: { type: 'start' },
        do: [{ type: 'set', property: 'character.jumpHeight', value: 2 }],
      },
    ];
    expect([...actionsUsed(project)].sort()).toEqual(['jump', 'move']);
  });
});
