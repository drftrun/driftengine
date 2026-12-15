import { expect, it } from 'vitest';
import { createProject } from '../project/create.ts';
import type { EntityData, ProjectData, Rule } from '../project/types.ts';
import type { Cue } from './cues.ts';
import { NO_INPUT } from './input.ts';
import type { InputFrame } from './input.ts';
import { Play } from './play.ts';
import { seatFor } from './seats.ts';

/** A field with somebody on it who shoots, two places to start, and whatever else a test is about. */
function field(
  more: {
    readonly things?: Readonly<Record<string, EntityData>>;
    readonly player?: EntityData['components'];
    readonly rules?: Rule[];
    readonly own?: Rule[];
  } = {},
): ProjectData {
  const project = createProject('Several');
  const scene = project.scenes[project.game.start];
  if (scene === undefined) throw new Error('a project has a scene');
  project.game.online = { players: 4, each: ['kills'] };
  project.game.variables = { kills: 0, health: 100, flags: 0 };
  scene.entities = {
    ground: {
      name: 'Ground',
      position: [0, -0.5, 0],
      components: { shape: { size: [80, 1, 80] }, body: {} },
    },
    player: {
      name: 'Player',
      tags: ['player'],
      rules: more.own ?? [],
      components: {
        character: { moves: 'world' },
        health: { amount: 100, shown: 'health', atZero: 'respawn', hurtBy: 'shot', damage: 60 },
        ...more.player,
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
    ...more.things,
  };
  scene.rules = more.rules ?? [];
  return project;
}

const press = (
  frame: Partial<{ move: [number, number]; held: string[]; pressed: string[] }>,
): InputFrame => ({
  ...NO_INPUT,
  sticks: frame.move === undefined ? {} : { move: frame.move },
  held: new Set(frame.held),
  pressed: new Set(frame.pressed),
});

const two = (project: ProjectData): Play =>
  new Play({
    project,
    scene: project.game.start,
    seats: [seatFor(1, 'Ana'), seatFor(2, 'Bo')],
    role: 'together',
  });

const run = (play: Play, steps: number, a: InputFrame, b: InputFrame): Cue[] => {
  const cues: Cue[] = [];
  for (let i = 0; i < steps; i += 1) {
    const [, second] = play.seats;
    if (second !== undefined) second.input = b;
    play.step(a);
    cues.push(...play.takeCues());
  }
  return cues;
};

it('EVERYBODY WHO PLAYS IS A COPY OF THE PLAYER, with what it holds, and starts where nobody else does', () => {
  const play = two(field());
  const [ana, bo] = play.seats;
  expect(play.tagged('player').map((one) => one.id)).toEqual(['player@1', 'player@2']);
  expect([ana?.thing?.x, bo?.thing?.x]).toEqual([-10, 10]);
  expect(ana?.thing?.children.map((one) => one.id)).toEqual(['player@1/gun']);
  expect(play.things.filter((one) => one.seat === 2).map((one) => one.key)).toEqual([
    'player',
    'gun',
  ]);
  /* By its name in the file it is whoever asks. */
  expect(play.find('player', bo?.thing?.children[0] ?? null)).toBe(bo?.thing);
});

it('each of them goes where they say, and nobody else with them', () => {
  const play = two(field());
  const [ana, bo] = play.seats;
  run(play, 60, press({ move: [0, 1] }), press({ move: [1, 0] }));
  expect(ana?.thing?.z).toBeLessThan(-3);
  expect(ana?.thing?.x).toBeCloseTo(-10, 1);
  expect(bo?.thing?.x).toBeGreaterThan(13);
  expect(bo?.thing?.z).toBeCloseTo(0, 1);
});

it('A SHOT COUNTS FOR WHO FIRED IT: one loses health, comes back somewhere, and the other has the point', () => {
  const play = two(
    field({
      rules: [
        {
          when: { type: 'beaten', who: '#player' },
          do: [{ type: 'add', variable: 'kills', amount: 1 }],
        },
      ],
    }),
  );
  const [ana, bo] = play.seats;
  if (ana?.thing == null || bo?.thing == null) throw new Error('both are there');
  play.teleport(bo.thing, -10, 1, 6);
  /* Facing each other along z: one step that way, and then fire. */
  run(play, 4, press({ move: [0, -1] }), NO_INPUT);
  run(play, 100, press({ held: ['fire'] }), NO_INPUT);
  expect(play.value('kills', ana)).toBe(1);
  expect(play.value('kills', bo)).toBe(0);
  expect(play.value('health', ana)).toBe(100);
  expect(bo.thing.gone).toBe(false);
  expect(Math.abs(bo.thing.z - 6)).toBeGreaterThan(2);
});

it('what each has is theirs and what all have is everybody’s, for rules and on the screen', () => {
  const play = two(
    field({
      things: {
        coin: {
          name: 'Coin',
          position: [-10, 0.5, -3],
          components: { shape: {}, pickup: { adds: 'kills' } },
        },
        flag: {
          name: 'Flag',
          position: [10, 0.5, -3],
          components: { shape: {}, pickup: { adds: 'flags' } },
        },
      },
    }),
  );
  const [ana, bo] = play.seats;
  run(play, 60, press({ move: [0, 1] }), press({ move: [0, 1] }));
  expect([play.value('kills', ana), play.value('kills', bo)]).toEqual([1, 0]);
  expect([play.value('flags', ana), play.value('flags', bo)]).toEqual([1, 1]);
});

it('a rule that speaks because of one player speaks to that one, and the end is who won it', () => {
  const play = two(
    field({
      rules: [
        {
          when: { type: 'press', action: 'use' },
          do: [{ type: 'say', text: 'You have {kills}' }],
        },
        {
          when: { type: 'variable', variable: 'kills', is: '>=', value: 2 },
          do: [{ type: 'win', text: 'First to two' }],
        },
      ],
    }),
  );
  const [, bo] = play.seats;
  play.setVariable('kills', 1, bo);
  const said = run(play, 1, NO_INPUT, press({ pressed: ['use'] }));
  expect(said).toContainEqual({ kind: 'say', text: 'You have 1', who: '', seconds: 3, to: 2 });
  play.setVariable('kills', 2, bo);
  const over = run(play, 2, NO_INPUT, NO_INPUT).find((one) => one.kind === 'over');
  expect(over).toMatchObject({ won: true, whose: 2, text: 'First to two' });
});

it('somebody comes and somebody goes while it is played, and rules hear of both', () => {
  const play = two(
    field({
      rules: [
        { when: { type: 'join' }, do: [{ type: 'add', variable: 'flags', amount: 1 }] },
        { when: { type: 'quit' }, do: [{ type: 'add', variable: 'flags', amount: 10 }] },
      ],
    }),
  );
  run(play, 5, NO_INPUT, NO_INPUT);
  play.join(seatFor(3, 'Cy'));
  run(play, 2, NO_INPUT, NO_INPUT);
  expect(play.tagged('player')).toHaveLength(3);
  expect(play.number('flags')).toBe(1);
  play.quit(1);
  run(play, 2, NO_INPUT, NO_INPUT);
  expect(play.tagged('player').map((one) => one.id)).toEqual(['player@2', 'player@3']);
  expect(play.number('flags')).toBe(11);
  expect(play.things.some((one) => one.seat === 1)).toBe(false);
});

it('the same inputs are the same game, whoever of them it is played for', () => {
  const told = (me: number): string => {
    const project = field({
      things: {
        crate: {
          name: 'Crate',
          position: [-10, 1, -4],
          components: { shape: {}, body: { kind: 'loose' } },
        },
      },
    });
    const play = new Play({
      project,
      scene: project.game.start,
      seats: [seatFor(1, ''), seatFor(2, '')],
      me,
      role: 'together',
    });
    for (let i = 0; i < 240; i += 1) {
      const inputs = [
        press({ move: [0, 1], held: i % 50 < 25 ? ['fire'] : [] }),
        press({ move: [-1, 0.2] }),
      ];
      play.seats.forEach((seat, k) => {
        seat.input = inputs[k] as InputFrame;
        seat.yaw = 0.3 * k;
      });
      play.step(inputs[me - 1] as InputFrame);
    }
    return JSON.stringify(play.things.map((one) => [one.id, one.x, one.y, one.z]));
  };
  expect(told(1)).toBe(told(2));
});

it('A GAME FOR ONE IS WHAT IT WAS: no seats, and its player is the thing in the file', () => {
  const project = field();
  delete project.game.online;
  const play = new Play({ project, scene: project.game.start });
  expect(play.seats).toHaveLength(0);
  expect(play.find('player')?.id).toBe('player');
  expect(play.hero?.id).toBe('player');
});
