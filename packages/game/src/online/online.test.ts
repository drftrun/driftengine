import { LoopbackNetwork } from '@driftengine/network';
import type { Impairment } from '@driftengine/network';
import { expect, it } from 'vitest';
import { createProject } from '../project/create.ts';
import type { EntityData, ProjectData, Rule } from '../project/types.ts';
import type { Cue } from '../runtime/cues.ts';
import { NO_INPUT } from '../runtime/input.ts';
import type { InputFrame } from '../runtime/input.ts';
import { Play } from '../runtime/play.ts';
import { Guesting } from './guest.ts';
import { Hosting } from './host.ts';
import { lineOver } from '@driftengine/network';

/** A field with two places to start, somebody with a gun, and whatever a test is about. */
function field(things: Readonly<Record<string, EntityData>> = {}, rules: Rule[] = []): ProjectData {
  const project = createProject('Online');
  const scene = project.scenes[project.game.start];
  if (scene === undefined) throw new Error('a project has a scene');
  project.game.online = { players: 4, each: ['kills'] };
  project.game.variables = { kills: 0, health: 100, opened: 0 };
  scene.entities = {
    ground: {
      name: 'Ground',
      position: [0, -0.5, 0],
      components: { shape: { size: [80, 1, 80] }, body: {} },
    },
    player: {
      name: 'Player',
      tags: ['player'],
      components: {
        character: { moves: 'world' },
        health: { amount: 100, shown: 'health', atZero: 'respawn', hurtBy: 'shot', damage: 60 },
      },
    },
    gun: {
      name: 'Gun',
      parent: 'player',
      position: [0, 0.2, 0.9],
      components: {
        launcher: { control: 'player', aim: 'facing', action: 'fire', every: 0.2, speed: 30 },
      },
    },
    west: { name: 'West', tags: ['start'], position: [-10, 0, 0], components: {} },
    east: { name: 'East', tags: ['start'], position: [10, 0, 0], components: {} },
    ...things,
  };
  scene.rules = rules;
  return project;
}

const SLOW: Impairment = { latencyMs: 60, jitterMs: 25, loss: 0.08 };
const STEP_MS = 1000 / 60;

interface Table {
  readonly host: Play;
  readonly guest: () => Play;
  readonly run: (steps: number, hosts?: InputFrame, guests?: InputFrame) => void;
  readonly heard: { readonly host: Cue[]; readonly guest: Cue[] };
}

/** One who runs the game and one who plays along, with a line between them that is as bad as it is said to be. */
function table(project: ProjectData, bad: Impairment = SLOW, before = 0): Table {
  const [sure, fast] = [new LoopbackNetwork(), new LoopbackNetwork()];
  const ends = (self: number, seed: number): ReturnType<typeof lineOver> =>
    lineOver(
      sure.open({ self, impairment: { latencyMs: bad.latencyMs ?? 0 } }),
      fast.open({ self, impairment: bad, seed }),
    );
  const scene = project.game.start;
  const hosting = new Hosting({ id: 1, name: 'Ana' });
  const host = new Play({ project, scene, seed: 7, seats: hosting.seats(), me: 1, role: 'host' });
  hosting.open(host, 7);
  const guesting = new Guesting(
    ends(2, 5),
    (asked, seed, me) => new Play({ project, scene: asked, seed, seats: [], me, role: 'guest' }),
  );
  const heard = { host: [] as Cue[], guest: [] as Cue[] };
  for (let i = 0; i < before; i += 1) hosting.step(NO_INPUT);
  hosting.welcome(2, 'Bo', ends(1, 9));
  return {
    host,
    guest: () => {
      if (guesting.play === null) throw new Error('the guest has not been told of a scene yet');
      return guesting.play;
    },
    heard,
    run(steps, a = NO_INPUT, b = NO_INPUT) {
      for (let i = 0; i < steps; i += 1) {
        sure.advance(STEP_MS);
        fast.advance(STEP_MS);
        heard.host.push(...hosting.step(a));
        heard.guest.push(...guesting.step(b));
      }
    },
  };
}

const press = (
  frame: Partial<{ move: [number, number]; held: string[]; pressed: string[] }>,
): InputFrame => ({
  ...NO_INPUT,
  sticks: frame.move === undefined ? {} : { move: frame.move },
  held: new Set(frame.held),
  pressed: new Set(frame.pressed),
});

const at = (play: Play, id: string): readonly number[] => {
  const thing = play.find(id);
  if (thing === undefined) throw new Error(`${id} is not there`);
  return [thing.x, thing.y, thing.z];
};
const apart = (a: readonly number[], b: readonly number[]): number =>
  Math.hypot(...a.map((one, i) => one - (b[i] as number)));

it('SOMEBODY WHO JOINS IS IN THE SAME GAME: the same things, in the same places, with a player of their own', () => {
  const { host, guest, run } = table(field());
  run(90);
  const ids = (play: Play): string[] => play.things.map((one) => one.id).sort();
  expect(ids(guest())).toEqual(ids(host));
  expect(guest().me?.thing?.id).toBe('player@2');
  expect(host.me?.thing?.id).toBe('player@1');
  for (const id of ['player@1', 'player@2'])
    expect(apart(at(host, id), at(guest(), id))).toBeLessThan(0.05);
  expect(guest().seats.map((seat) => seat.name)).toEqual(['Ana', 'Bo']);
});

it('what they press moves them at once where they are, and the other sees them go, smoothly', () => {
  const { host, guest, run } = table(field());
  run(60);
  const from = at(guest(), 'player@2');
  run(3, NO_INPUT, press({ move: [0, 1] }));
  expect(apart(from, at(guest(), 'player@2'))).toBeGreaterThan(0.02);
  let last = at(host, 'player@2');
  let most = 0;
  for (let i = 0; i < 90; i += 1) {
    run(1, press({ move: [0, 1] }), press({ move: [0, 1] }));
    const now = at(host, 'player@2');
    most = Math.max(most, apart(last, now));
    last = now;
  }
  /* A step at a run is a tenth of a metre. A line that loses one in twelve shows no jump three times as long. */
  expect(most).toBeLessThan(0.3);
  run(60);
  expect(apart(at(host, 'player@2'), at(guest(), 'player@2'))).toBeLessThan(0.05);
  expect(apart(at(host, 'player@1'), at(guest(), 'player@1'))).toBeLessThan(0.05);
});

it('A SHOT HITS WHO IT HIT WHERE IT WAS FIRED, the host says what that does, and the point is theirs', () => {
  const { host, guest, run } = table(
    field({}, [
      {
        when: { type: 'beaten', who: '#player' },
        do: [{ type: 'add', variable: 'kills', amount: 1 }],
      },
    ]),
  );
  run(60);
  const ana = host.me?.thing;
  if (ana == null) throw new Error('the host plays too');
  host.teleport(ana, 10, 1, 7);
  run(30);
  run(4, NO_INPUT, press({ move: [0, -1] }));
  run(1, NO_INPUT, press({ held: ['fire'] }));
  /* Seen at once by whoever fired it. */
  expect(guest().things.some((one) => one.id.startsWith('shot~g2.'))).toBe(true);
  run(110, NO_INPUT, press({ held: ['fire'] }));
  run(60);
  const [, bo] = host.seats;
  expect(host.value('kills', bo ?? null)).toBe(1);
  expect(host.value('kills', host.me)).toBe(0);
  expect(guest().value('kills', guest().me)).toBe(1);
  expect(apart([ana.x, ana.z], [10, 7])).toBeGreaterThan(3);
  run(400);
  expect(guest().things.filter((one) => one.id.startsWith('shot~'))).toHaveLength(0);
  expect(host.things.filter((one) => one.id.startsWith('shot~'))).toHaveLength(0);
});

it('what rules do is done for everybody: a door opens, a thing is made, a thing goes, and it is heard', () => {
  const { host, guest, run, heard } = table(
    field(
      {
        door: { name: 'Door', position: [10, 1, -8], components: { shape: {} } },
        lamp: { name: 'Lamp', position: [0, 3, 0], components: { light: { strength: 1 } } },
      },
      [
        {
          when: { type: 'near', who: 'door', action: 'use', by: 'player', reach: 30 },
          do: [
            { type: 'glide', who: 'door', by: [0, 3, 0], seconds: 0.5 },
            { type: 'change', who: 'lamp', property: 'light.strength', value: 5 },
            { type: 'add', variable: 'opened', amount: 1 },
            { type: 'say', text: 'It opens', seconds: 2 },
            { type: 'destroy', who: 'west' },
          ],
        },
      ],
    ),
  );
  run(60);
  expect(guest().rules.hint).toBe('Press E');
  run(1, NO_INPUT, press({ pressed: ['use'] }));
  run(90);
  for (const play of [host, guest()]) {
    expect(at(play, 'door')[1]).toBeCloseTo(4, 2);
    expect(play.find('lamp')?.number('light', 'strength')).toBe(5);
    expect(play.number('opened')).toBe(1);
    expect(play.find('west')).toBeUndefined();
  }
  /* Only the one who opened it is told so. */
  expect(heard.guest.filter((one) => one.kind === 'say')).toHaveLength(1);
  expect(heard.host.filter((one) => one.kind === 'say')).toHaveLength(0);
});

it('one who comes late finds it as it is by then: what went, what was made, and what moves by itself', () => {
  const project = field(
    {
      lift: {
        name: 'Lift',
        position: [0, 1, 8],
        components: {
          shape: {},
          body: { kind: 'moved' },
          motion: {
            kind: 'path',
            points: [
              [0, 0, 0],
              [0, 6, 0],
            ],
            speed: 2,
          },
        },
      },
      maker: {
        name: 'Maker',
        position: [0, 5, -20],
        components: { spawner: { prefab: 'crate', every: 1, first: 0.5, alive: 3 } },
      },
    },
    [{ when: { type: 'after', seconds: 1 }, do: [{ type: 'destroy', who: 'east' }] }],
  );
  project.prefabs['crate'] = {
    name: 'Crate',
    root: 'crate',
    entities: { crate: { name: 'Crate', components: { shape: {}, body: { kind: 'loose' } } } },
  };
  const { host, guest, run } = table(project, SLOW, 500);
  run(120);
  const ids = (play: Play): string[] => play.things.map((one) => one.id).sort();
  expect(ids(guest())).toEqual(ids(host));
  expect(ids(host).filter((one) => one.startsWith('crate~'))).toHaveLength(3);
  expect(host.find('east')).toBeUndefined();
  /* It is shown as it was a moment ago, so it is where it was then: no further off than it goes in a quarter of a second. */
  expect(apart(at(host, 'lift'), at(guest(), 'lift'))).toBeLessThan(0.5);
  for (const id of ids(host).filter((one) => one.startsWith('crate~')))
    expect(apart(at(host, id), at(guest(), id))).toBeLessThan(0.02);
});

it('the host puts somebody back and they are there at once, whatever they had said before they knew', () => {
  const { host, guest, run } = table(field());
  run(60);
  run(40, NO_INPUT, press({ move: [0, 1] }));
  const bo = host.seats[1]?.thing;
  if (bo == null) throw new Error('the guest is in the game');
  host.teleport(bo, -20, 1, 20);
  run(1, NO_INPUT, press({ move: [0, 1] }));
  expect(apart([bo.x, bo.z], [-20, 20])).toBeLessThan(0.1);
  for (let i = 0; i < 40; i += 1) {
    run(1, NO_INPUT, press({ move: [0, 1] }));
    expect(bo.x).toBeCloseTo(-20, 1);
  }
  expect(at(guest(), 'player@2')[0]).toBeCloseTo(-20, 1);
});

it('what nobody should be able to send does nothing: another’s shot, a thing that is not there, numbers that are none', () => {
  const project = field();
  const [sure, fast] = [new LoopbackNetwork(), new LoopbackNetwork()];
  const line = (self: number): ReturnType<typeof lineOver> =>
    lineOver(sure.open({ self }), fast.open({ self }));
  const hosting = new Hosting({ id: 1, name: 'Ana' });
  const play = new Play({
    project,
    scene: project.game.start,
    seats: hosting.seats(),
    me: 1,
    role: 'host',
  });
  hosting.open(play, 1);
  const theirs = line(2);
  hosting.welcome(2, 'Bo', line(1));
  const gun = play.find('player@1/gun');
  const before = play.things.length;
  for (const bad of [
    null,
    'words',
    { k: 'did', time: 1, shots: 7, hits: 'x', cues: {}, pressed: 4 },
    { k: 'did', time: 1, pressed: [{}, 'nothing', 'use'], clicked: [1e9, 'a'] },
    {
      k: 'did',
      time: 1,
      shots: [{ by: gun?.serial, shot: { name: 'shot~g2.1', from: [0, 0, 0], speed: [1, 0, 0] } }],
    },
    {
      k: 'did',
      time: 1,
      shots: [{ by: -4, shot: { name: 'shot~g2.1', from: [null, 0, 0], speed: [] } }],
    },
    { k: 'did', time: 1, hits: [['player@1', 3, 0, 0, 0], [null], 5] },
    {
      k: 'did',
      time: 1,
      cues: [{ kind: 'over', won: true, text: '', next: null }, null, { kind: 'scene' }],
    },
  ])
    theirs.sure(bad);
  theirs.fast(new Uint8Array([2, 1, 255, 255]));
  theirs.fast(new Uint8Array(400).fill(255));
  for (let i = 0; i < 5; i += 1) {
    sure.advance(20);
    fast.advance(20);
    const cues = hosting.step(NO_INPUT);
    expect(cues.filter((one) => one.kind === 'over' || one.kind === 'scene')).toHaveLength(0);
  }
  expect(play.things).toHaveLength(before);
  expect(play.over).toBeNull();
});

it('THE NEXT ROUND BEGINS FROM NOTHING FOR EVERYBODY: whoever won the last one has not won this one too', () => {
  const rules: Rule[] = [
    {
      when: { type: 'variable', variable: 'kills', is: '>=', value: 3 },
      once: true,
      do: [{ type: 'win', text: 'Three' }],
    },
  ];
  const project = field({}, rules);
  const sure = new LoopbackNetwork();
  const fast = new LoopbackNetwork();
  const ends = (self: number): ReturnType<typeof lineOver> =>
    lineOver(sure.open({ self, impairment: {} }), fast.open({ self, impairment: {}, seed: self }));
  const hosting = new Hosting({ id: 1, name: 'Ana' });
  const begin = (seed: number): Play => {
    const play = new Play({
      project,
      scene: project.game.start,
      seed,
      seats: hosting.seats(),
      me: 1,
      role: 'host',
    });
    hosting.open(play, seed);
    return play;
  };
  const guesting = new Guesting(
    ends(2),
    (scene, seed, me) => new Play({ project, scene, seed, seats: [], me, role: 'guest' }),
  );
  const heard: Cue[] = [];
  const run = (steps: number): void => {
    for (let i = 0; i < steps; i += 1) {
      sure.advance(STEP_MS);
      fast.advance(STEP_MS);
      hosting.step(NO_INPUT);
      heard.push(...guesting.step(NO_INPUT));
    }
  };
  let host = begin(1);
  hosting.welcome(2, 'Bo', ends(1));
  run(30);
  host.setVariable('kills', 3, host.seats.find((one) => one.id === 2) ?? null);
  run(30);
  expect(host.over).toBe('won');
  expect(heard.filter((one) => one.kind === 'over')).toHaveLength(1);

  host = begin(2);
  run(60);
  expect(host.seats.map((one) => [one.name, one.own.get('kills')])).toEqual([
    ['Ana', 0],
    ['Bo', 0],
  ]);
  expect(host.over).toBeNull();
  expect(heard.filter((one) => one.kind === 'over')).toHaveLength(1);
});

it('ONE WHO COMES WHEN IT IS OVER IS TOLD THAT IT IS, and is in the next round', () => {
  const project = field({}, [
    {
      when: { type: 'variable', variable: 'opened', is: '>=', value: 1 },
      do: [{ type: 'win', text: 'Done' }],
    },
    { when: { type: 'after', seconds: 0.2 }, do: [{ type: 'set', variable: 'opened', value: 1 }] },
  ]);
  const { host, run, heard } = table(project, {}, 60);
  expect(host.over).toBe('won');
  run(40);
  expect(heard.guest.filter((one) => one.kind === 'over')).toMatchObject([{ text: 'Done' }]);
});
