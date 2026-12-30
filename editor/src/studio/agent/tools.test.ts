import { describe, expect, it } from 'vitest';
import { createProject, toFiles } from '@driftengine/game';
import { Session } from '../session.ts';
import type { Library, StoredProject } from '../store/library.ts';
import { makeMotion, movementOf } from '../animating/animator.ts';
import { TOOLS, callTool, pathFrom } from './tools.ts';
import type { ModelAsked, ToolHost } from './tools.ts';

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
    animate: (asked) => Promise.resolve(makeMotion(asked)),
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

  it('MAKES A SCREEN, is told what is wrong in it, presses what is on it and sees it on a phone', async () => {
    const looked: unknown[] = [];
    const one: ToolHost = {
      ...host(),
      look: (view) => (looked.push(view), Promise.resolve(new Blob(['picture']))),
    };
    const wares = (step: string): string =>
      JSON.stringify({
        name: 'Wares',
        holds: true,
        shown: true,
        root: {
          type: 'panel',
          children: [
            {
              type: 'button',
              text: 'Buy',
              do: [{ type: step, variable: 'coins', amount: 5 }],
            },
          ],
        },
      });
    const wrong = await callTool(one, 'write', {
      why: 'A shop',
      files: [{ path: 'screens/wares.json', content: wares('ad') }],
    });
    expect(wrong.text).toContain('screens/wares/root/children/0/do/0: No rule can do “ad”.');
    await callTool(one, 'write', {
      why: 'A shop',
      files: [{ path: 'screens/wares.json', content: wares('add') }],
    });
    await callTool(one, 'edit', {
      why: 'Coins',
      edits: [{ set: 'game/variables/coins', to: 0 }],
    });
    expect((await callTool(one, 'describe', {})).text).toContain(
      'Screens: wares “Wares”, which holds the game.',
    );
    const run = await callTool(one, 'try_out', { seconds: 1, inputs: [{ at: 0.2, press: 'Buy' }] });
    expect(run.text).toContain('coins 0 → 5');
    await callTool(one, 'look', { screen: 'wares', size: 'phone' });
    expect(looked).toEqual([expect.objectContaining({ screen: 'wares', size: 'phone' })]);
    const none = await callTool(one, 'look', { screen: 'shop' });
    expect([none.failed, none.text]).toEqual([true, expect.stringContaining('There are wares.')]);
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

  it('MAKES A MOVEMENT OUT OF POSES that people in the game do, and says what a body could not', async () => {
    const one = host();
    const crouch = { hips: [0, 0.6, 0], chest: [0, 30, 0] };
    const made = await callTool(one, 'make_motion', {
      id: 'duck',
      name: 'Duck',
      poses: [
        { at: 0, pose: {} },
        { at: 20, pose: crouch },
        { at: 40, pose: { hips: [0, 0.88, 0], chest: [0, 0, 0] } },
      ],
    });
    expect(made.failed).toBeUndefined();
    expect(made.text).toContain('41 frames');
    expect(made.text).toContain('A body can do all of it.');
    const data = one.session.project.animations['duck'];
    expect(data).toMatchObject({ name: 'Duck', skeleton: 'person', length: 0.667 });
    /* As it is kept and read again its hips go down by what was said, for legs as long as an ordinary person's. */
    const m = movementOf(data as never);
    expect((m.hips[1] as number) - (m.hips[20 * 3 + 1] as number)).toBeCloseTo(
      (0.28 * m.rig.leg) / 0.8,
      1,
    );
    expect((await callTool(one, 'undo', {})).text).toContain('Took back');
    expect(one.session.project.animations['duck']).toBeUndefined();

    const low = await callTool(one, 'make_motion', {
      id: 'kick',
      poses: [
        { at: 0, pose: {} },
        { at: 10, pose: { hips: [0, 0.8, 0.3], rightFoot: { air: [-0.1, 0.6, 0.5] } } },
        { at: 30, pose: { hips: [0, 0.88, 0], rightFoot: { at: [-0.1, 0.1] } } },
      ],
      lands: { limb: 'right foot', at: 10 },
    });
    expect(low.text).toContain('The right knee is still bent');
    expect((await callTool(one, 'make_motion', { id: 'x', from: 'wave' })).text).toContain(
      'no animation called wave',
    );
  });

  it('MAKES A MODEL OUT OF STEPS, keeps it, and a second time changes that one and everything that wears it', async () => {
    const one = host();
    const { workOn } = await import('../modelling/open.ts');
    const able = { ...one, model: (asked: ModelAsked) => workOn(one.session, asked) };
    const made = await callTool(able, 'work_on_model', {
      name: 'stool',
      steps: [
        { do: 'cylinder', name: 'seat', radius: 0.2, height: 0.04, at: [0, 0.45, 0] },
        { do: 'cylinder', name: 'leg', radius: 0.02, height: 0.45, at: [0.14, 0, 0] },
        { do: 'copy', what: 'leg', turn: [0, 120, 0], times: 2 },
      ],
    });
    expect(made.failed).toBeUndefined();
    expect(made.text).toMatch(/Kept as assets\/stool\.drft/);
    expect(made.text).toMatch(/leg 3/);
    const path = 'assets/stool.drft';
    expect(one.session.project.assets[path]?.kind).toBe('model');
    const before = one.session.assets.get(path)?.size;
    await callTool(able, 'work_on_model', { file: path, steps: [{ do: 'remove', what: 'leg*' }] });
    expect(one.session.assets.get(path)?.size).toBeLessThan(before ?? 0);
    const wrong = await callTool(able, 'work_on_model', {
      file: path,
      steps: [{ do: 'move', what: 'leg', by: [0, 1, 0] }],
    });
    expect(wrong.failed).toBe(true);
    expect(wrong.text).toMatch(/No part is called "leg" \(step 1, move\)\. There is seat/);
    const guide = await callTool(able, 'guide', { topic: 'models' });
    expect(guide.text).toMatch(/\*\*cut\*\* \([^)]*with!/);
    expect(guide.text.length).toBeLessThan(14_000);
    const two = await callTool(able, 'guide', { topic: 'models', part: 'cut, bevel, whittle' });
    expect(two.text).toMatch(
      /### cut[\s\S]*with \(parts, needed\)[\s\S]*There is no step "whittle"/,
    );
  });

  it('BAKES THE LIGHT OF THE SCENE AND SEES IT BY ITSELF, and leaves the scene shown as it was', async () => {
    const one = host();
    const heard: unknown[] = [];
    const lit = {
      ...one,
      light: {
        bake: async (rays: number, isWhole: boolean) => {
          heard.push(rays, isWhole);
          return '900 points of light in 1 s';
        },
        age: () => null,
        show: (as: string) => void heard.push(as),
      },
    };
    const made = await callTool(lit, 'bake_light', { good: true });
    expect(made).toMatchObject({
      text: expect.stringMatching(/900 points of light/),
      images: { length: 2 },
    });
    expect(heard).toEqual([256, true, 'all', 'alone', 'all']);
    expect((await callTool(lit, 'bake_light', { only_look: true })).text).toMatch(
      /no baked light yet/,
    );
    expect((await callTool(one, 'bake_light', {})).text).toMatch(/baked in the studio/);
  });
});
