import { applyEdits, createProject, fromFiles, shaped, toFiles, validate } from '@driftengine/game';
import { describe, expect, it } from 'vitest';
import { filesIn } from '../panels/fileTree.ts';
import { openFile } from '../panels/fileMenus.ts';
import type { FileCalls } from '../panels/fileMenus.ts';
import type { Session } from '../session.ts';
import { hasRun, toProgram, toScenes } from './asProgram.ts';

const errors = (project: ReturnType<typeof createProject>): string[] =>
  validate(project)
    .filter((one) => one.severity === 'error')
    .map((one) => one.message);

describe('a game that becomes a program of its own', () => {
  it('KEEPS WHAT IT IS PUBLISHED BY AND THE FILES IT HAD, AND COMES BACK AS A GAME THE EDITOR CAN SHOW', () => {
    const before = createProject('Harbour');
    before.game = { ...before.game, version: '1.4.0', author: 'Ada', variables: { score: 1 } };
    before.game.settings = { servers: 'https://scores.example' };
    const made = applyEdits(before, toProgram(before)).project;
    expect(made.game).toMatchObject({
      custom: true,
      id: before.game.id,
      name: 'Harbour',
      version: '1.4.0',
      author: 'Ada',
      settings: { servers: 'https://scores.example' },
      variables: {},
    });
    expect(Object.keys(made.scenes)).toEqual(Object.keys(before.scenes));
    expect(hasRun(made), 'there is something to play').toBe(true);

    /* With every scene thrown away as well, nothing is wrong with it. */
    const bare = { ...made, scenes: {} };
    expect(errors(bare)).toEqual([]);
    expect('project' in shaped(JSON.parse(JSON.stringify(bare)))).toBe(true);
    /* And out of a folder it is the same again, with no scene put in for the one it does without. */
    const files = toFiles(bare);
    const read = fromFiles(
      files.keys(),
      (path) => files.get(path),
      () => 0,
    );
    expect(read).toEqual({ project: bare, problems: [] });
    expect(errors({ ...bare, code: {} })[0]).toContain('code/main.ts');

    const back = applyEdits(bare, toScenes(bare)).project;
    expect(back.game.custom).toBeUndefined();
    expect(back.scenes[back.game.start]?.entities).not.toEqual({});
    expect(Object.keys(back.game.input)).toContain('move');
    expect(errors(back)).toEqual([]);
  });

  it('does not write over code that is there, whatever it lacks', () => {
    const project = createProject('Code');
    project.code = { 'code/main.ts': 'export default {};' };
    const made = applyEdits(project, toProgram(project)).project;
    expect(made.code).toEqual(project.code);
    expect(hasRun(made)).toBe(false);
  });

  it('IS THERE TO PLAY WHERE ITS FIRST FILE ONLY HANDS ON WHAT ANOTHER MADE, which cannot be seen from it', () => {
    const says = (text: string): boolean => {
      const project = createProject('Handed on');
      project.code = { 'code/main.js': text };
      return hasRun(project);
    };
    for (const text of [
      "/** Somewhere else. */\nimport game from 'duel';\n\nexport default game;\n",
      "import { game as it } from './game.ts';\nexport default it",
      "export { default } from 'duel';",
      "export { game as default } from './game.ts';",
      'export default { run(page) {} };',
    ])
      expect([text, says(text)]).toEqual([text, true]);
    for (const text of [
      'export default {};',
      'const game = {};\nexport default game;',
      "import other from 'duel';\nconst game = {};\nexport default game;",
      "import game from 'duel';",
    ])
      expect([text, says(text)]).toEqual([text, false]);
  });

  it('every file the project is on disk is in the tree, a library as one', () => {
    const project = createProject('Files');
    project.prefabs = { coin: { name: 'Coin', root: 'a', entities: { a: { name: 'A' } } } };
    project.scripts = { 'scripts/door.drs': '' };
    project.code = { 'code/main.ts': '', 'code/data/levels.json': '[]' };
    project.assets = { 'assets/tune.ogg': { kind: 'sound', size: 3 } };
    const shown = filesIn(project).map((one) => one.path);
    expect([...shown].sort()).toEqual(
      [...toFiles(project).keys(), ...Object.keys(project.assets)].sort(),
    );
    project.code['code/lib/dice/index.js'] = '';
    project.code['code/lib/dice/part-1.js'] = '';
    project.code['code/lib/libraries.json'] = '{ "dice": { "version": "1.0.0" } }';
    expect(filesIn(project).map((one) => one.path)).toEqual(
      expect.arrayContaining([...shown, 'code/lib/dice']),
    );
    expect(filesIn(project)).toHaveLength(shown.length + 1);
    /* One that was put there by hand is in no list of libraries, and is a file like any other. */
    project.code['code/lib/duel/index.js'] = '';
    expect(filesIn(project).map((one) => one.path)).toContain('code/lib/duel/index.js');
    expect(filesIn(project)).toHaveLength(shown.length + 2);
  });

  it('A PRESS ON A FILE OPENS IT, whatever it is: words to read, and a picture to look at', () => {
    const project = createProject('Opened');
    project.code = { 'code/main.ts': '' };
    project.assets = {
      'assets/LICENSE.md': { kind: 'other', size: 600 },
      'assets/ui/portraits.webp': { kind: 'image', size: 9000 },
    } as unknown as typeof project.assets;
    const opened: string[] = [];
    const calls = {
      text: (path: string) => opened.push(`text ${path}`),
      look: (path: string) => opened.push(`look ${path}`),
    } as unknown as FileCalls;
    for (const path of ['code/main.ts', 'assets/LICENSE.md', 'assets/ui/portraits.webp'])
      openFile({ project } as unknown as Session, path, calls);
    expect(opened).toEqual([
      'text code/main.ts',
      'look assets/LICENSE.md',
      'look assets/ui/portraits.webp',
    ]);
  });
});
