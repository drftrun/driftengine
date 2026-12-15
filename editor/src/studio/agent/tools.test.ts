import { describe, expect, it } from 'vitest';
import { createProject, toFiles } from '@driftengine/game';
import { Session } from '../session.ts';
import type { Library, StoredProject } from '../store/library.ts';
import { TOOLS, callTool, pathFrom } from './tools.ts';
import type { ToolHost } from './tools.ts';

function host(): ToolHost {
  const kept = {
    save: () => Promise.resolve(),
    putAsset: () => Promise.resolve(),
    dropAsset: () => Promise.resolve(),
  } as unknown as Library;
  const stored: StoredProject = {
    id: 'x',
    name: 'Test',
    updated: 0,
    cover: null,
    data: createProject('Test'),
  };
  const session = new Session(kept, stored, new Map());
  return {
    session,
    turn: 'turn 1',
    look: () => Promise.resolve(new Blob(['picture'])),
    facts: () => undefined,
  };
}

describe('what an agent can do', () => {
  it('every tool is described, and answers to its name', async () => {
    const one = host();
    for (const tool of TOOLS) {
      expect(tool.description.length).toBeGreaterThan(20);
      const answer = await callTool(one, tool.name, {});
      expect(answer.text).not.toContain('There is no tool');
    }
  });

  it('WRITES AND EDITS, says what is wrong now, and is taken back in one step', async () => {
    const one = host();
    const before = one.session.project;
    const wrote = await callTool(one, 'write', {
      why: 'Add a coin',
      files: [
        {
          path: 'prefabs/coin.json',
          content: JSON.stringify({
            root: 'coin',
            entities: { coin: { name: 'Coin', components: { shape: {}, pickup: {} } } },
          }),
        },
        {
          path: 'assets/face.svg',
          content:
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 8"><circle r="4" cx="4" cy="4"/></svg>',
        },
      ],
    });
    expect(wrote.text).toContain('Nothing is wrong');
    const edited = await callTool(one, 'edit', {
      why: 'Put a spawner down',
      edits: [
        { set: 'scenes/main/entities/maker', to: { components: { spawner: { prefab: 'coin' } } } },
        { set: 'scenes/main.json/entities/player/components/character/speed', to: 9 },
        {
          insert: 'scenes/main/rules/0',
          to: { when: { type: 'start' }, do: [{ type: 'say', text: 'Go' }] },
        },
      ],
    });
    expect(edited.failed).toBeUndefined();
    expect(edited.text).toContain('Nothing is wrong');
    const { project } = one.session;
    expect(project.scenes['main']?.entities['maker']?.components?.['spawner']).toEqual({
      prefab: 'coin',
    });
    expect(project.scenes['main']?.entities['player']?.components?.['character']?.['speed']).toBe(
      9,
    );
    expect(project.assets['assets/face.svg']?.kind).toBe('image');
    one.session.undo();
    expect(toFiles(one.session.project)).toEqual(toFiles(before));
  });

  it('REFUSES WHAT WOULD NOT BE A PROJECT and changes nothing', async () => {
    const one = host();
    const before = one.session.project;
    for (const [tool, input] of [
      ['edit', { why: 'x', edits: [{ set: 'scenes/main/entities/player', to: 5 }] }],
      ['edit', { why: 'x', edits: [{ set: 'scenes/main/entities/player/position', to: [1, 2] }] }],
      ['edit', { why: 'x', edits: [{ set: 'secrets/key', to: 1 }] }],
      ['edit', { why: 'x', edits: [{ set: 'game/name', remove: 'game/id', to: 1 }] }],
      ['edit', { why: 'x', edits: 'everything' }],
      ['write', { why: 'x', files: [{ path: '../../etc/passwd', content: '' }] }],
      ['write', { why: 'x', files: [{ path: 'scenes/main.json', content: '{ not json' }] }],
      ['write', { why: 'x', files: [{ path: 'scenes/main.json', content: '{"entities": []}' }] }],
      [
        'write',
        { why: 'x', files: [{ path: 'assets/a.svg', content: '<svg onload="alert(1)"/>' }] },
      ],
      [
        'write',
        {
          why: 'x',
          files: [
            {
              path: 'assets/a.svg',
              content: '<svg><image href="https://example.com/a.png"/></svg>',
            },
          ],
        },
      ],
      ['delete_files', { paths: ['scenes/main.json'] }],
    ] as const) {
      const answer = await callTool(one, tool, input);
      expect([tool, JSON.stringify(input), answer.failed]).toEqual([
        tool,
        JSON.stringify(input),
        true,
      ]);
      expect(one.session.project).toBe(before);
    }
  });

  it('says what it broke, where, in the answer to the change', async () => {
    const answer = await callTool(host(), 'edit', {
      why: 'x',
      edits: [{ set: 'scenes/main/entities/player/components/mind', to: { sight: -4 } }],
    });
    expect(answer.text).toMatch(/1 problem/);
    expect(answer.text).toContain('scenes/main/entities/player/components/mind/sight');
  });

  it('starts from a game, plays it, and reads a thing of it', async () => {
    const one = host();
    const started = await callTool(one, 'start_from', { game: 'garden' });
    expect(started.text).toContain('Star Garden');
    const run = await callTool(one, 'try_out', {
      seconds: 3,
      inputs: [{ at: 0, for: 3, go_to: 'star-1' }],
    });
    expect(run.text).toContain('score 0 → 1');
    expect((await callTool(one, 'read', { paths: ['scenes/island.json#player'] })).text).toContain(
      '"character"',
    );
    expect((await callTool(one, 'look', {})).images).toEqual([btoa('picture')]);
  });

  it('reads a path the way it is said', () => {
    expect(pathFrom('scenes/main.json#door/position')).toEqual([
      'scenes',
      'main',
      'entities',
      'door',
      'position',
    ]);
    expect(pathFrom('scripts/house/door.drs')).toEqual(['scripts', 'scripts/house/door.drs']);
    expect(pathFrom('/scenes/main/rules/2/do/0/')).toEqual(['scenes', 'main', 'rules', 2, 'do', 0]);
    expect(pathFrom('game.json/variables/score')).toEqual(['game', 'variables', 'score']);
  });

  it('writes every kind of file a project has', async () => {
    const one = host();
    const answer = await callTool(one, 'write', {
      why: 'One of each',
      files: [
        { path: 'materials/gold.json', content: '{ "name": "Gold", "color": "#d4af37" }' },
        {
          path: 'prefabs/coin.json',
          content: '{ "name": "Coin", "root": "a", "entities": { "a": {} } }',
        },
        { path: 'code/main.ts', content: 'export default {};' },
      ],
    });
    expect(answer.failed, answer.text).not.toBe(true);
    expect(one.session.project.materials['gold']?.name).toBe('Gold');
    expect(one.session.project.code['code/main.ts']).toBe('export default {};');
  });
});
