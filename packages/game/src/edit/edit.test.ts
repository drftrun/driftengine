import { describe, expect, it } from 'vitest';
import { createProject } from '../project/create.ts';
import { fromFiles, toFiles } from '../project/files.ts';
import { actionsUsed, referencesIn } from '../project/references.ts';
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
  renamePart,
  renameShader,
  reparent,
  setField,
  worldPosition,
} from './operations.ts';
import { groupEntities, ungroupEntities } from './groups.ts';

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

  /* An island with three pines and a rock between them, all hanging from it. */
  function island(): ProjectData {
    const project = createProject('Test');
    const scene = project.scenes['main'];
    if (scene === undefined) throw new Error('no scene');
    scene.entities = {
      island: { name: 'Island', position: [10, 0, 0] },
      'pine-1': { name: 'Pine', parent: 'island', position: [2, 0, 0] },
      rock: { name: 'Rock', parent: 'island', position: [0, 0, 5] },
      'pine-2': { name: 'Pine', parent: 'island', position: [4, 0, 2] },
      'pine-3': { name: 'Pine', parent: 'island', position: [6, 0, 4] },
    };
    return project;
  }
  const round = (at: readonly number[]): number[] => at.map((one) => Math.round(one * 1e6) / 1e6);

  it('GROUPING MOVES NOTHING, and the group is named for what it holds and stands where they did', () => {
    const project = island();
    const pines = ['pine-1', 'pine-2', 'pine-3'];
    const made = groupEntities(project, MAIN, pines);
    if (typeof made === 'string') throw new Error(made);
    const entities = applyEdits(project, made.edits).project.scenes['main']?.entities ?? {};
    /* In the middle of the three, hanging where they hung, and first where the first of them was. */
    expect(entities[made.id]).toEqual({ name: 'Pine', parent: 'island', position: [4, 0, 2] });
    expect(Object.keys(entities)).toEqual([
      'island',
      made.id,
      'pine-1',
      'rock',
      'pine-2',
      'pine-3',
    ]);
    for (const id of pines) expect(entities[id]?.parent).toBe(made.id);
    expect(entities['rock']?.parent).toBe('island');
    expect(round(worldPosition(entities, 'pine-1'))).toEqual([12, 0, 0]);
    expect(round(worldPosition(entities, 'pine-2'))).toEqual([14, 0, 2]);
    expect(round(worldPosition(entities, 'pine-3'))).toEqual([16, 0, 4]);
    /* Things with different names make a plain group. */
    const mixed = groupEntities(project, MAIN, ['pine-1', 'rock']);
    expect(typeof mixed === 'string' ? mixed : mixed.label).toBe('Group 2 things');
  });

  it('will not group things that hang from different places, and takes a child along with its parent', () => {
    const project = island();
    const scene = project.scenes['main'];
    if (scene === undefined) throw new Error('no scene');
    scene.entities['boat'] = { name: 'Boat', position: [0, 0, 0] };
    expect(groupEntities(project, MAIN, ['boat', 'pine-1'])).toMatch(/different places/);
    /* A pine asked for with its own island is in the group already, through the island. */
    const both = groupEntities(project, MAIN, ['island', 'pine-1']);
    expect(typeof both === 'string' ? both : both.label).toBe('Group Island');
  });

  it('UNGROUPING MOVES NOTHING, even out of a group that is turned and scaled', () => {
    const project = createProject('Test');
    const scene = project.scenes['main'];
    if (scene === undefined) throw new Error('no scene');
    scene.entities = {
      group: { name: 'Group', position: [5, 1, 0], rotation: [0, 90, 0], scale: [2, 2, 2] },
      post: { name: 'Post', parent: 'group', position: [1, 0, 0], rotation: [0, 0, 30] },
      lamp: { name: 'Lamp', parent: 'post', position: [0, 1, 0] },
    };
    const lampBefore = round(worldPosition(scene.entities, 'lamp'));
    const done = ungroupEntities(project, MAIN, ['group']);
    const entities = applyEdits(project, done.edits).project.scenes['main']?.entities ?? {};
    expect(done.ids).toEqual(['post']);
    expect(entities['group']).toBeUndefined();
    /* Twice a metre along x, turned a quarter to the left: two metres towards -z. */
    expect(entities['post']?.parent).toBeUndefined();
    expect(round(entities['post']?.position ?? [])).toEqual([5, 1, -2]);
    expect(round(entities['post']?.rotation ?? [])).toEqual([0, 90, 30]);
    expect(entities['post']?.scale).toEqual([2, 2, 2]);
    /* What hangs from it comes along untouched, and stands where it stood. */
    expect(entities['lamp']).toEqual(scene.entities['lamp']);
    expect(round(worldPosition(entities, 'lamp'))).toEqual(lampBefore);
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

  it('A FILE THAT IS CALLED SOMETHING ELSE IS STILL THE ONE EVERYBODY MEANS', () => {
    const project = createProject('Names');
    const main = project.scenes['main'];
    if (main === undefined) throw new Error('A new game has a scene.');
    project.materials = { gold: { name: 'Gold', surface: { color: '#d4af37' } } };
    project.prefabs = {
      coin: {
        name: 'Coin',
        root: 'root',
        entities: {
          root: {
            name: 'Coin',
            components: {
              shape: { material: 'gold' },
              /* It makes others like itself. */
              spawner: { prefab: 'coin' },
              model: { wears: 'lid=gold;base=iron' },
            },
          },
        },
      },
    };
    main.entities['one'] = { name: 'One', components: { prefab: { prefab: 'coin' } } };
    const apply = (made: ReturnType<typeof renamePart>): string => {
      if (made === null) throw new Error('It is there.');
      Object.assign(project, applyEdits(project, made.edits).project);
      return made.id;
    };
    expect(apply(renamePart(project, 'prefabs', 'coin', 'Big coin'))).toBe('big-coin');
    expect(Object.keys(project.prefabs)).toEqual(['big-coin']);
    expect(project.scenes['main']?.entities['one']?.components?.['prefab']).toEqual({
      prefab: 'big-coin',
    });
    expect(project.prefabs['big-coin']?.entities['root']?.components?.['spawner']).toEqual({
      prefab: 'big-coin',
    });
    apply(renamePart(project, 'materials', 'gold', 'Old gold'));
    const worn = project.prefabs['big-coin']?.entities['root']?.components;
    expect(worn?.['shape']).toEqual({ material: 'old-gold' });
    expect(worn?.['model']).toEqual({ wears: 'lid=old-gold;base=iron' });
    /* The scene the game starts in is the one it started in. */
    expect(apply(renamePart(project, 'scenes', 'main', 'Harbour'))).toBe('harbour');
    expect(project.game.start).toBe('harbour');
    expect(validate(project).filter((one) => one.message.includes('not there'))).toEqual([]);
    /* And another name that makes the same file changes the name alone. */
    expect(renamePart(project, 'scenes', 'harbour', 'HARBOUR')?.edits).toEqual([
      { set: ['scenes', 'harbour', 'name'], to: 'HARBOUR' },
    ]);
  });

  it('a sound of the project is found where a field can hold one of ours or a file', () => {
    const project = createProject('Heard');
    project.game.settings = { menuMusic: 'assets/tune.ogg', winMusic: 'fanfare' };
    expect(referencesIn(project).filter((one) => one.kind === 'asset')).toEqual([
      { kind: 'asset', value: 'assets/tune.ogg', path: ['game', 'settings', 'menuMusic'] },
    ]);
  });
});

describe('a shader called something else', () => {
  const worn = (to: string): ProjectData => {
    const project = createProject('Worn');
    project.shaders = { 'shaders/force-field.glsl': 'void surface(inout Surface s) {}' };
    const main = project.scenes['main'];
    if (main === undefined) throw new Error('no scene');
    main.entities['ball'] = {
      name: 'Ball',
      components: { forceField: { speed: 3 } },
      rules: [
        {
          when: { type: 'start' },
          do: [
            { type: 'change', who: 'self', property: 'forceField.speed', value: 1 },
            { type: 'change', who: 'self', property: 'forceFieldTwo.speed', value: 1 },
          ],
        },
      ],
    };
    project.timelines['hit'] = {
      name: 'Hit',
      length: 1,
      tracks: [{ target: 'ball', property: 'forceField.speed', keys: [] }],
    };
    return applyEdits(project, renameShader(project, 'shaders/force-field.glsl', to).edits).project;
  };

  it('IS FOLLOWED BY WHAT WEARS IT, and by each rule and timeline that names a setting of it', () => {
    const after = worn('shaders/bubble.glsl');
    expect(Object.keys(after.shaders)).toEqual(['shaders/bubble.glsl']);
    const ball = after.scenes['main']?.entities['ball'];
    expect(ball?.components).toEqual({ bubble: { speed: 3 } });
    expect(ball?.rules?.[0]?.do.map((one) => one['property'])).toEqual([
      'bubble.speed',
      'forceFieldTwo.speed',
    ]);
    expect(after.timelines['hit']?.tracks[0]?.property).toBe('bubble.speed');
  });

  it('KEEPS WHAT WEARS IT where both names make the same component', () => {
    const after = worn('shaders/forceField.glsl');
    expect(Object.keys(after.shaders)).toEqual(['shaders/forceField.glsl']);
    expect(after.scenes['main']?.entities['ball']?.components).toEqual({
      forceField: { speed: 3 },
    });
  });
});
