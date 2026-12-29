import { describe, expect, it } from 'vitest';
import { createProject } from '../project/create.ts';
import type { EntityData, ProjectData, SceneData } from '../project/types.ts';
import type { Cue } from './cues.ts';
import { NO_INPUT } from './input.ts';
import type { InputFrame } from './input.ts';
import { Play } from './play.ts';
import { filledWords } from './rules.ts';

type Entities = Record<string, EntityData>;

function game(add: Entities = {}, scene: Partial<SceneData> = {}): ProjectData {
  const project = createProject('Test');
  const main = project.scenes['main'] as SceneData;
  Object.assign(main, scene);
  main.entities = { ...main.entities, ...add };
  return project;
}

const walking = (
  right: number,
  up: number,
  held: string[] = [],
  pressed: string[] = [],
): InputFrame => ({
  ...NO_INPUT,
  sticks: { move: [right, up] },
  held: new Set(held),
  pressed: new Set(pressed),
});

function run(play: Play, seconds: number, input: InputFrame = NO_INPUT): Cue[] {
  const cues: Cue[] = [];
  for (let i = 0; i < Math.round(seconds * 60); i += 1) {
    play.step(i === 0 ? input : { ...input, pressed: new Set() });
    cues.push(...play.takeCues());
  }
  return cues;
}

const at = (play: Play, id: string): [number, number, number] => {
  const thing = play.find(id);
  if (thing === undefined) throw new Error(`no ${id}`);
  return [thing.x, thing.y, thing.z];
};

describe('a character', () => {
  it('STANDS ON THE GROUND AT ITS OWN HEIGHT, walks the way the camera looks, and turns to face it', () => {
    const play = new Play({ project: game(), scene: 'main' });
    run(play, 1);
    expect(at(play, 'player')[1]).toBeCloseTo(0, 1);
    run(play, 1, walking(0, 1));
    const [x, , z] = at(play, 'player');
    /* The camera stands at +z looking along -z, so "up" is away from it: six metres a second for about a second. */
    expect(x).toBeCloseTo(0, 2);
    expect(z).toBeLessThan(-5);
    expect(z).toBeGreaterThan(-6.3);
    const m = play.find('player')?.node.worldMatrix as Float32Array;
    expect(m[10]).toBeLessThan(-0.95);
  });

  it('walks to the right of a camera that was turned', () => {
    const project = game();
    (project.scenes['main'] as SceneData).entities['camera'] = {
      name: 'Camera',
      position: [9, 5, 0],
      rotation: [0, 90, 0],
      components: { camera: {} },
    };
    const play = new Play({ project, scene: 'main' });
    run(play, 0.5);
    run(play, 1, walking(0, 1));
    /* Turned a quarter to the left it looks along -x. */
    expect(at(play, 'player')[0]).toBeLessThan(-5);
    expect(Math.abs(at(play, 'player')[2])).toBeLessThan(0.1);
  });

  it('STAYS IN THE WORLD WHERE IT IS TOLD TO, and falls out of it as ever where it is not', () => {
    const lowest = (stays: boolean): number => {
      const project = game();
      const player = (project.scenes['main'] as SceneData).entities['player'] as EntityData;
      player.components = { ...player.components, character: { speed: 40, stays } };
      const play = new Play({ project, scene: 'main' });
      run(play, 0.5);
      let low = at(play, 'player')[1];
      for (let i = 0; i < 1200; i += 1) {
        play.step(walking(0, 1));
        low = Math.min(low, at(play, 'player')[1]);
      }
      return low;
    };
    expect(lowest(true)).toBeGreaterThan(-1);
    expect(lowest(false)).toBeLessThan(-20);
  });

  it('jumps as high as it was told to, twice where it may', () => {
    const height = (airJumps: number): number => {
      const project = game();
      const player = (project.scenes['main'] as SceneData).entities['player'] as EntityData;
      player.components = { ...player.components, character: { jumpHeight: 2, airJumps } };
      const play = new Play({ project, scene: 'main' });
      run(play, 0.5);
      const from = at(play, 'player')[1];
      let top = from;
      for (let i = 0; i < 120; i += 1) {
        play.step(walking(0, 0, i < 20 || (i >= 24 && i < 30) ? ['jump'] : []));
        top = Math.max(top, at(play, 'player')[1]);
      }
      return top - from;
    };
    expect(height(0)).toBeGreaterThan(1.7);
    expect(height(0)).toBeLessThan(2.1);
    expect(height(1)).toBeGreaterThan(3);
  });

  it('starts again where it was placed when it falls out of the world', () => {
    const play = new Play({ project: game({}, { world: { floor: -5 } }), scene: 'main' });
    run(play, 7, walking(1, 0));
    expect(at(play, 'player')[1]).toBeGreaterThan(-5.5);
    const said = new Play({
      project: game(
        {},
        {
          world: { floor: -5 },
          rules: [
            {
              when: { type: 'message', message: 'fell' },
              do: [{ type: 'add', variable: 'falls' }],
            },
          ],
        },
      ),
      scene: 'main',
    });
    run(said, 12, walking(1, 0));
    expect(said.number('falls')).toBeGreaterThanOrEqual(1);
  });
});

describe('a checkpoint', () => {
  it('IS WHERE A FALL STARTS AGAIN FROM, standing on its ground', () => {
    const play = new Play({
      project: game(
        {
          flag: {
            name: 'Flag',
            position: [4, 1.5, 0],
            components: { shape: { size: [2, 3, 2] }, body: { kind: 'zone' } },
            rules: [{ when: { type: 'touch' }, do: [{ type: 'home' }] }],
          },
        },
        { world: { floor: -5 } },
      ),
      scene: 'main',
    });
    const before = at(play, 'player')[1];
    let back: readonly number[] | null = null;
    for (let i = 0; i < 900 && back === null; i += 1) {
      const y = at(play, 'player')[1];
      play.step(walking(1, 0));
      if (at(play, 'player')[1] - y > 3) back = at(play, 'player');
    }
    expect(back?.[0]).toBeCloseTo(4, 0);
    expect(back?.[1]).toBeCloseTo(before, 1);
  });
});

describe('solid things', () => {
  it('a loose box falls, comes to rest, and is pushed by whoever walks into it', () => {
    const play = new Play({
      project: game({
        box: {
          name: 'Box',
          position: [0, 3, -3],
          components: { shape: {}, body: { kind: 'loose', mass: 5 } },
        },
      }),
      scene: 'main',
    });
    run(play, 2);
    expect(at(play, 'box')[1]).toBeCloseTo(0.5, 1);
    const before = at(play, 'box')[2];
    run(play, 1.5, walking(0, 1));
    expect(at(play, 'box')[2]).toBeLessThan(before - 0.5);
  });

  it('REMOVING ONE BODY LEAVES EVERY OTHER THING ITS OWN', () => {
    const add: Entities = {};
    for (let i = 0; i < 6; i += 1)
      add[`box-${i}`] = {
        name: `Box ${i}`,
        position: [i * 3 - 9, 2, -6],
        components: { shape: {}, body: { kind: 'loose' } },
      };
    const play = new Play({ project: game(add), scene: 'main' });
    run(play, 0.2);
    play.destroy(play.find('box-1') as never);
    play.destroy(play.find('ground') as never);
    run(play, 0.5);
    /* With the ground gone they all fall, each in its own column. */
    for (const i of [0, 2, 3, 4, 5]) {
      const [x, y] = at(play, `box-${i}`);
      expect(x).toBeCloseTo(i * 3 - 9, 1);
      expect(y).toBeLessThan(1);
    }
    expect(play.find('box-1')).toBeUndefined();
  });

  it('a lift carries who stands on it', () => {
    const lift: EntityData = {
      name: 'Lift',
      position: [0, 0.1, 0],
      components: {
        shape: { size: [4, 0.2, 4] },
        body: { kind: 'moved' },
        motion: {
          kind: 'path',
          points: [
            [0, 0, 0],
            [0, 4, 0],
          ],
          speed: 2,
          ends: 'stop',
        },
      },
    };
    const project = game({ lift });
    ((project.scenes['main'] as SceneData).entities['player'] as EntityData).position = [1, 1.3, 0];
    const play = new Play({ project, scene: 'main' });
    run(play, 3);
    expect(at(play, 'lift')[1]).toBeCloseTo(4.1, 2);
    expect(at(play, 'player')[1]).toBeCloseTo(4.2, 1);
  });
});

describe('play', () => {
  it('A PICKUP IS TAKEN, COUNTED AND HEARD, and the last one wins the game', () => {
    const coin = (x: number): EntityData => ({
      name: 'Coin',
      position: [x, 0.6, 0],
      tags: ['coin'],
      components: { shape: { kind: 'sphere', size: [0.5, 0.5, 0.5] }, pickup: {} },
    });
    const project = game(
      { a: coin(3), b: coin(6) },
      {
        rules: [
          { when: { type: 'none', tag: 'coin' }, do: [{ type: 'win', text: 'All {score}!' }] },
        ],
      },
    );
    const play = new Play({ project, scene: 'main' });
    const cues = run(play, 2, walking(1, 0));
    expect(play.number('score')).toBe(2);
    expect(cues.filter((one) => one.kind === 'sound' && one.built === 'coin')).toHaveLength(2);
    expect(play.over).toBe('won');
    expect(cues.find((one) => one.kind === 'over')).toMatchObject({ won: true, text: 'All 2!' });
  });

  it('an enemy follows, hurts, and the game is lost', () => {
    const enemy: EntityData = {
      name: 'Enemy',
      position: [6, 0.9, 0],
      tags: ['danger'],
      components: {
        shape: { kind: 'capsule', size: [0.7, 1.8, 0.7] },
        mind: { kind: 'chase', sight: 20, keep: 0.2, area: 50 },
      },
    };
    const project = game({ enemy });
    const player = (project.scenes['main'] as SceneData).entities['player'] as EntityData;
    player.components = {
      ...player.components,
      health: { amount: 2, safe: 0.5, atZero: 'lose', shown: 'health' },
    };
    const play = new Play({ project, scene: 'main' });
    run(play, 6);
    expect(play.over).toBe('lost');
    expect(play.number('health')).toBe(0);
  });

  it('a wall hides the player from who looks for them', () => {
    const enemy: EntityData = {
      name: 'Enemy',
      position: [8, 0.9, 0],
      components: {
        shape: { kind: 'capsule', size: [0.7, 1.8, 0.7] },
        mind: { kind: 'chase', sight: 20 },
      },
    };
    const wall: EntityData = {
      name: 'Wall',
      position: [4, 2, 0],
      components: { shape: { size: [0.5, 4, 30] }, body: {} },
    };
    const play = new Play({ project: game({ enemy, wall }), scene: 'main' });
    run(play, 3);
    expect(at(play, 'enemy')[0]).toBeCloseTo(8, 1);
  });

  it('a launcher throws, the shot hurts what it hits, and is gone', () => {
    const project = game({
      target: {
        name: 'Target',
        position: [0, 1, -8],
        tags: ['enemy'],
        components: {
          shape: { size: [2, 2, 2] },
          body: {},
          health: { amount: 2, hurtBy: 'shot', safe: 0 },
        },
      },
    });
    const player = (project.scenes['main'] as SceneData).entities['player'] as EntityData;
    player.rotation = [0, 180, 0];
    player.components = { ...player.components, launcher: { every: 0.5, from: [0, 0.3, 0.8] } };
    const play = new Play({ project, scene: 'main' });
    run(play, 0.3);
    run(play, 2.2, walking(0, 0, ['fire']));
    expect(play.find('target')).toBeUndefined();
    run(play, 1);
    expect(play.tagged('shot').length).toBeLessThanOrEqual(1);
  });

  it('a spawner keeps as many as it was told to, and each copy has rules of its own', () => {
    const project = game({
      nest: {
        name: 'Nest',
        position: [10, 1, 0],
        components: { spawner: { prefab: 'rat', every: 0.2, alive: 3 } },
      },
    });
    project.prefabs['rat'] = {
      name: 'Rat',
      root: 'rat',
      entities: {
        rat: {
          name: 'Rat',
          tags: ['rat'],
          components: { shape: {}, body: { kind: 'loose' } },
          rules: [{ when: { type: 'click' }, do: [{ type: 'show', who: 'tail', how: 'hide' }] }],
        },
        tail: {
          name: 'Tail',
          parent: 'rat',
          position: [0, 0, 1],
          components: { shape: { size: [0.1, 0.1, 1] } },
        },
      },
    };
    const play = new Play({ project, scene: 'main' });
    run(play, 3);
    const rats = play.tagged('rat');
    expect(rats).toHaveLength(3);
    const [first, second] = rats;
    play.step({ ...NO_INPUT, clicked: [first?.id ?? ''] });
    expect(first?.children[0]?.hidden).toBe(true);
    expect(second?.children[0]?.hidden).toBe(false);
  });

  it('a car drives forward, steers, and stops at the handbrake', () => {
    const project = game({
      car: {
        name: 'Car',
        position: [0, 1.2, -10],
        rotation: [0, 180, 0],
        components: { shape: { size: [1.8, 0.8, 4] }, vehicle: {} },
      },
    });
    const main = project.scenes['main'] as SceneData;
    delete main.entities['player'];
    (main.entities['ground'] as EntityData).components = {
      shape: { size: [400, 1, 400] },
      body: { friction: 0.9 },
    };
    const play = new Play({ project, scene: 'main' });
    run(play, 1);
    const from = at(play, 'car');
    expect(from[1]).toBeGreaterThan(0.3);
    run(play, 3, walking(0, 1));
    const fast = at(play, 'car');
    expect(fast[2]).toBeLessThan(from[2] - 8);
    run(play, 2, walking(1, 1));
    /* Facing -z, the right is +x. */
    expect(at(play, 'car')[0]).toBeGreaterThan(fast[0] + 1);
    run(play, 3, walking(0, 0, ['jump']));
    const stopped = at(play, 'car');
    run(play, 0.5, walking(0, 0, ['jump']));
    expect(
      Math.hypot(at(play, 'car')[0] - stopped[0], at(play, 'car')[2] - stopped[2]),
    ).toBeLessThan(0.3);
  });

  it('A CRATE IN A ROUGH SEA IS CARRIED ROUND BY ITS WAVES, rising and swaying with the water, and goes nowhere on the whole', () => {
    const project = game(
      {
        lake: { name: 'Sea', position: [0, 2, 0], components: { water: { size: 200, waves: 1 } } },
        crate: {
          name: 'Crate',
          position: [5, 2, 5],
          components: { shape: {}, body: { kind: 'loose', mass: 300 } },
        },
      },
      { world: { wind: 1.4 } as SceneData['world'] },
    );
    const play = new Play({ project, scene: 'main' });
    run(play, 3);
    const seen: [number, number, number][] = [];
    for (let i = 0; i < 12 * 60; i += 1) {
      run(play, 1 / 60);
      seen.push(at(play, 'crate'));
    }
    const range = (axis: 0 | 1 | 2): number =>
      Math.max(...seen.map((p) => p[axis])) - Math.min(...seen.map((p) => p[axis]));
    expect(range(1)).toBeGreaterThan(0.2);
    expect(Math.max(range(0), range(2))).toBeGreaterThan(0.2);
    /* Round and back, as the water goes: twelve seconds later it is near where it began. */
    const [first, last] = [
      seen[0] as [number, number, number],
      seen[seen.length - 1] as [number, number, number],
    ];
    expect(Math.hypot(last[0] - first[0], last[2] - first[2])).toBeLessThan(2.5);
  });

  it('things float in a lake', () => {
    const project = game({
      lake: { name: 'Lake', position: [0, 2, 0], components: { water: { size: 100 } } },
      crate: {
        name: 'Crate',
        position: [5, 1, 5],
        components: { shape: {}, body: { kind: 'loose', mass: 500 } },
      },
    });
    const play = new Play({ project, scene: 'main' });
    run(play, 6);
    expect(at(play, 'crate')[1]).toBeGreaterThan(1.6);
    expect(at(play, 'crate')[1]).toBeLessThan(2.4);
    /* Their feet are off the bottom: the water holds them up. */
    expect(at(play, 'player')[1]).toBeGreaterThan(0.1);
  });
});

describe('rules and timelines', () => {
  it('A DOOR OPENS WHEN ITS BUTTON IS PRESSED NEAR IT, after a wait, and says so before', () => {
    const project = game({
      door: {
        name: 'Door',
        position: [0, 1, -2],
        components: { shape: { size: [2, 2, 0.2] }, body: {} },
        rules: [
          {
            when: { type: 'near', action: 'use', hint: 'Press {use}' },
            if: [{ type: 'variable', variable: 'key', is: '=', value: true }],
            do: [
              { type: 'wait', seconds: 0.5 },
              { type: 'glide', who: 'self', by: [0, 3, 0], seconds: 1 },
              { type: 'send', message: 'opened' },
            ],
          },
        ],
      },
    });
    project.game.variables['key'] = false;
    const play = new Play({ project, scene: 'main' });
    run(play, 0.2);
    expect(play.rules.hint).toBe('Press E');
    run(play, 2, walking(0, 0, [], ['use']));
    expect(at(play, 'door')[1]).toBeCloseTo(1, 3);
    play.setVariable('key', true);
    run(play, 0.45, walking(0, 0, [], ['use']));
    expect(at(play, 'door')[1]).toBeCloseTo(1, 3);
    run(play, 1.2);
    expect(at(play, 'door')[1]).toBeCloseTo(4, 2);
    /* And the way is free. */
    run(play, 1, walking(0, 1));
    expect(at(play, 'player')[2]).toBeLessThan(-4);
  });

  it('two rules that set each other off are stopped and said, and the game goes on', () => {
    const play = new Play({
      project: game(
        {},
        {
          rules: [
            { when: { type: 'message', message: 'a' }, do: [{ type: 'send', message: 'b' }] },
            { when: { type: 'message', message: 'b' }, do: [{ type: 'send', message: 'a' }] },
            { when: { type: 'start' }, do: [{ type: 'send', message: 'a' }] },
          ],
        },
      ),
      scene: 'main',
    });
    const cues = run(play, 0.5, walking(1, 0));
    expect(cues.some((one) => one.kind === 'log' && one.level === 'error')).toBe(true);
    expect(play.tick).toBe(30);
  });

  it('a timeline moves a thing, speaks on time, and plays backwards from the middle', () => {
    const project = game(
      { gate: { name: 'Gate', position: [5, 0, 0], components: { shape: {} } } },
      {
        rules: [
          { when: { type: 'start' }, do: [{ type: 'play', timeline: 'open' }] },
          { when: { type: 'message', message: 'half' }, do: [{ type: 'add', variable: 'score' }] },
          {
            when: { type: 'ended', timeline: 'open' },
            do: [{ type: 'set', variable: 'done', value: true }],
          },
        ],
      },
    );
    project.timelines['open'] = {
      name: 'Open',
      length: 2,
      tracks: [
        {
          target: 'gate',
          property: 'position',
          keys: [
            { at: 0, value: [5, 0, 0] },
            { at: 2, value: [5, 4, 0] },
          ],
        },
        { target: '', property: 'message', keys: [{ at: 1, value: 'half' }] },
      ],
    };
    const play = new Play({ project, scene: 'main' });
    run(play, 0.5);
    expect(at(play, 'gate')[1]).toBeCloseTo(1, 1);
    expect(play.number('score')).toBe(0);
    run(play, 0.6);
    expect(play.number('score')).toBe(1);
    play.timelines.start('open', 'back', null);
    run(play, 1.3);
    expect(at(play, 'gate')[1]).toBeCloseTo(0, 2);
    expect(play.variables.get('done')).toBe(true);
  });
});

it('THE SAME SEED AND THE SAME INPUTS ARE THE SAME GAME, to the last bit', () => {
  const once = (): number[] => {
    const enemy: EntityData = {
      name: 'Enemy',
      position: [6, 0.9, 5],
      tags: ['danger'],
      components: {
        shape: { kind: 'capsule', size: [0.7, 1.8, 0.7] },
        mind: { kind: 'wander', area: 6 },
      },
    };
    const add: Entities = { enemy };
    for (let i = 0; i < 12; i += 1)
      add[`box-${i}`] = {
        name: 'Box',
        position: [(i % 4) * 0.9, 1 + i * 0.8, -4],
        rotation: [i * 7, i * 13, 0],
        components: { shape: {}, body: { kind: 'loose' } },
      };
    const play = new Play({ project: game(add), scene: 'main', seed: 7 });
    run(play, 2, walking(0.1, 1, ['jump']));
    run(play, 2, walking(-1, 0.3));
    return play.things.flatMap((one) => [...one.node.worldMatrix]);
  };
  expect(once()).toEqual(once());
});

it('WORDS NAME THE CONTROL THE SCREEN SHOWS to somebody who plays by touch, and keys to anybody else', () => {
  const touched = new Play({ project: game(), scene: 'main', touch: true });
  expect(filledWords(touched, 'Walk with {move} and jump with {jump}.')).toBe(
    'Walk with the stick and jump with Jump.',
  );
});

it('words name the keys of an input, a stick by all four of them', () => {
  const play = new Play({ project: game(), scene: 'main' });
  expect(filledWords(play, 'Walk with {move} and jump with {jump}.')).toBe(
    'Walk with W A S D and jump with Space.',
  );
});
