import { describe, expect, it } from 'vitest';
import { createGame, createScene } from '../project/create.ts';
import type { ComponentData, EntityData, ProjectData, Triple } from '../project/types.ts';
import { NO_INPUT } from './input.ts';
import type { InputFrame } from './input.ts';
import { Play } from './play.ts';
import { seatFor } from './seats.ts';

const thing = (
  position: Triple,
  components: Record<string, ComponentData>,
  tags: string[] = [],
): EntityData => ({ name: 'One', position, tags, components });

/** Somebody with a gun, seen over the shoulder, and somebody else twelve metres on. */
const range = (aside: number): ProjectData => ({
  game: {
    ...createGame('Range'),
    start: 'main',
    online: { players: 4 },
  },
  scenes: {
    main: {
      ...createScene('Main'),
      world: { ground: true },
      entities: {
        me: thing(
          [0, 0, 0],
          {
            person: { topColor: '#112233' },
            character: { faces: 'look' },
            launcher: { aim: 'camera', speed: 60, every: 0.1, prefab: 'bolt', life: 2 },
          },
          ['player'],
        ),
        mark: thing([0, 0, -12], { person: {}, character: { control: 'none' }, health: {} }),
        camera: thing([0, 3, 6], {
          camera: { kind: 'orbit', distance: 3, height: 0.6, aside },
        }),
      },
    },
  },
  prefabs: {
    bolt: {
      name: 'Bolt',
      root: 'bolt',
      entities: {
        bolt: thing([0, 0, 0], { shape: { size: [0.1, 0.1, 0.4] }, life: { touch: true } }, [
          'danger',
        ]),
      },
    },
  },
  moves: {},
  screens: {},
  materials: {},
  animations: {},
  timelines: {},
  scripts: {},
  code: {},
  shaders: {},
  assets: {},
});

const pressing = (more: Partial<InputFrame>): InputFrame => ({ ...NO_INPUT, ...more });
const walk = (right: number, up: number): InputFrame => pressing({ sticks: { move: [right, up] } });

describe('somebody who aims', () => {
  it.each([0, 0.7, -0.7])(
    'HITS WHAT IS UNDER THE CROSS, seen from %f to the side of the one who shoots',
    (aside) => {
      const play = new Play({ project: range(aside), scene: 'main', scripts: null });
      play.camera.yaw = 0;
      play.camera.pitch = 0;
      play.step(NO_INPUT);
      const mark = play.find('mark');
      /* The middle of the picture is as far to the side as the camera is, so that is where they stand. */
      if (mark !== undefined) play.teleport(mark, aside, 0, -12);
      play.step(NO_INPUT);
      for (let i = 0; i < 40 && mark?.gone === false; i += 1)
        play.step(pressing({ held: new Set(['fire']), pressed: new Set(i === 0 ? ['fire'] : []) }));
      const hurt = mark?.memory.get('hurt') as { amount: number } | undefined;
      expect(hurt?.amount).toBeLessThan(3);
    },
  );

  it('faces where they look whichever way they walk, and others face the way they go', () => {
    const turned = (faces: string): number => {
      const project = range(0);
      const me = project.scenes['main']?.entities['me'];
      if (me?.components !== undefined) me.components['character'] = { faces };
      const play = new Play({ project, scene: 'main', scripts: null });
      play.camera.yaw = 0;
      for (let i = 0; i < 30; i += 1) play.step(walk(1, 0));
      const thingNow = play.find('me');
      expect(thingNow?.x).toBeGreaterThan(1);
      const [, y = 0, , w = 1] = thingNow?.node.rotation ?? [];
      return Math.abs(Math.round((2 * Math.atan2(y, w) * 180) / Math.PI));
    };
    expect(turned('look')).toBe(180);
    expect(turned('walk')).toBe(90);
  });
});

describe('several in one room', () => {
  const wears = (seats: readonly number[]): Record<string, string> => {
    const play = new Play({
      project: range(0),
      scene: 'main',
      scripts: null,
      seats: seats.map((id) => seatFor(id, `P${id}`)),
      role: 'together',
    });
    return Object.fromEntries(
      play.seats.map((seat) => {
        expect(seat.thing?.text('person', 'topColor')).toBe(seat.color);
        return [seat.id, seat.color];
      }),
    );
  };

  it('EACH HAS A COLOUR OF THEIR OWN, the first the one they were made with, and it is the same at every computer', () => {
    const all = wears([1, 2, 3, 4]);
    expect(all[1]).toBe('#112233');
    expect(new Set(Object.values(all)).size).toBe(4);
    /* Somebody who comes after others have gone is who they were to everybody who stayed. */
    expect(wears([3, 4])).toEqual({ 3: all[3], 4: all[4] });
  });
});

it('WHOEVER BEGINS LOOKS THE WAY THEY WERE PLACED, alone and at the start they were given', () => {
  const project = range(0);
  const { entities } = project.scenes['main'] ?? { entities: {} };
  const me = entities['me'];
  if (me !== undefined) entities['me'] = { ...me, rotation: [0, 90, 0] };
  const towards = (play: Play): number[] => {
    const { yaw } = play.camera;
    return [-Math.sin(yaw), -Math.cos(yaw)].map((one) => Math.round(one * 100) / 100 + 0);
  };
  /* A quarter turn to the left of +z is +x. */
  const alone = { ...project, game: { ...project.game, online: undefined } } as ProjectData;
  expect(towards(new Play({ project: alone, scene: 'main', scripts: null }))).toEqual([1, 0]);

  entities['start'] = { ...thing([5, 0, 5], {}, ['start']), rotation: [0, 180, 0] };
  const seats = [seatFor(1, 'Ana')];
  expect(towards(new Play({ project, scene: 'main', scripts: null, seats, role: 'host' }))).toEqual(
    [0, -1],
  );
});
