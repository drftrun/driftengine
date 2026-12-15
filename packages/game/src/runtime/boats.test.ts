import { describe, expect, it } from 'vitest';
import { createProject } from '../project/create.ts';
import type { EntityData, ProjectData, SceneData } from '../project/types.ts';
import { NO_INPUT } from './input.ts';
import type { InputFrame } from './input.ts';
import { Play } from './play.ts';
import { tryOut } from './tryOut.ts';

function game(add: Record<string, EntityData>, scene: Partial<SceneData> = {}): ProjectData {
  const project = createProject('Boats');
  const main = project.scenes['main'] as SceneData;
  Object.assign(main, scene);
  main.entities = { ...add };
  return project;
}

const ahead: InputFrame = { ...NO_INPUT, sticks: { move: [0, 1] } };

describe('a boat', () => {
  it('RIDES THE WAVES UNDER IT, rising, falling and tilting with them, and one that does not float stays level', () => {
    const play = new Play({
      project: game(
        {
          sea: { name: 'Sea', components: { water: { size: 0, waves: 1, swim: false } } },
          rides: { name: 'Rides', position: [0, 0, 0], components: { boat: {} } },
          level: { name: 'Level', position: [12, 0, 0], components: { boat: { floats: false } } },
        },
        { world: { wind: 1.4 } as SceneData['world'] },
      ),
      scene: 'main',
    });
    const heights: number[] = [];
    let tilted = 0;
    for (let i = 0; i < 360; i += 1) {
      play.step(NO_INPUT);
      const rides = play.find('rides');
      const level = play.find('level');
      heights.push(rides?.y ?? 0);
      tilted = Math.max(
        tilted,
        Math.abs(rides?.node.rotation[0] ?? 0),
        Math.abs(rides?.node.rotation[2] ?? 0),
      );
      expect(level?.y).toBe(0);
      expect(level?.node.rotation[3]).toBe(1);
    }
    /* A swell of about a metre at this wind: it goes up and down by a good part of that, and never wanders off. */
    expect(Math.max(...heights)).toBeGreaterThan(0.1);
    expect(Math.min(...heights)).toBeLessThan(-0.1);
    expect(Math.max(...heights.map(Math.abs))).toBeLessThan(1.5);
    expect(tilted).toBeGreaterThan(0.005);
  });

  it('DRIFTS WHERE NOTHING MOVES IT, carried round by the waves, set by the wind and turned, and no further than its reach', () => {
    const play = new Play({
      project: game(
        {
          sea: { name: 'Sea', components: { water: { size: 0, waves: 1, swim: false } } },
          adrift: { name: 'Adrift', position: [0, 0, 0], components: { boat: { drift: 2 } } },
          moored: { name: 'Moored', position: [20, 0, 0], components: { boat: { drift: 0 } } },
        },
        { world: { wind: 1.4 } as SceneData['world'] },
      ),
      scene: 'main',
    });
    const heading = (thing: { node: { rotation: Float32Array | number[] } }): number => {
      const [x, y, z, w] = thing.node.rotation as unknown as number[];
      return Math.atan2(
        2 * ((x as number) * (z as number) + (w as number) * (y as number)),
        1 - 2 * ((x as number) ** 2 + (y as number) ** 2),
      );
    };
    let [far, moored, turned, mooredTurned] = [0, 0, 0, 0];
    for (let i = 0; i < 60 * 40; i += 1) {
      play.step(NO_INPUT);
      const adrift = play.find('adrift');
      const held = play.find('moored');
      if (adrift === undefined || held === undefined) throw new Error('no boats');
      far = Math.max(far, Math.hypot(adrift.x, adrift.z));
      moored = Math.max(moored, Math.hypot(held.x - 20, held.z));
      turned = Math.max(turned, Math.abs(heading(adrift)));
      mooredTurned = Math.max(mooredTurned, Math.abs(heading(held)));
    }
    /* Set its two metres off by a wind of seven metres a second, and carried round by the waves a metre more at most. */
    expect(far).toBeGreaterThan(1.5);
    expect(far).toBeLessThan(3.5);
    expect(turned).toBeGreaterThan(0.02);
    /* Moored, it goes only round with the water under it, and back, and keeps its heading. */
    expect(moored).toBeGreaterThan(0.1);
    expect(moored).toBeLessThan(1.5);
    expect(mooredTurned).toBeLessThan(0.01);
  });

  it('DRIFTS NO FURTHER THAN ANOTHER HULL: one boat set down the wind onto another stops against it', () => {
    const play = new Play({
      project: game(
        {
          sea: { name: 'Sea', components: { water: { size: 0, waves: 1, swim: false } } },
          adrift: { name: 'Adrift', position: [0, 0, 0], components: { boat: { drift: 4 } } },
          moored: { name: 'Moored', position: [2.2, 0, 0.8], components: { boat: { drift: 0 } } },
        },
        { world: { wind: 1.4 } as SceneData['world'] },
      ),
      scene: 'main',
    });
    let closest = Infinity;
    for (let i = 0; i < 60 * 40; i += 1) {
      play.step(NO_INPUT);
      const [a, b] = [play.find('adrift'), play.find('moored')];
      if (a === undefined || b === undefined) throw new Error('no boats');
      closest = Math.min(closest, Math.hypot(b.x - a.x, b.z - a.z));
    }
    /* Side by side, a metre and a half broad each: their middles never nearer than the two half-breadths of their hulls. */
    expect(closest).toBeGreaterThan(1.5 * 0.9);
  });

  it('IS ROWED ON THE WATER ITSELF, with no floor under it: it floats at its waterline, the part of its depth it sits in', () => {
    const play = new Play({
      project: game({
        sea: { name: 'Sea', components: { water: { size: 0, waves: 0, swim: false } } },
        player: {
          name: 'Boat',
          position: [0, 0, 0],
          tags: ['player'],
          components: {
            character: { moves: 'world', speed: 4, radius: 0.6 },
            boat: { length: 5, beam: 1.8, depth: 0.6, sits: 0.4 },
          },
        },
      }),
      scene: 'main',
    });
    for (let i = 0; i < 180; i += 1) play.step(ahead);
    const boat = play.find('player');
    /* Its keel 0.4 of 0.6 under the water, and three seconds at four metres a second along -z. */
    expect(boat?.y).toBeCloseTo(-0.24, 2);
    expect(boat?.z ?? 0).toBeLessThan(-8);
  });

  it('RUNS AGROUND WHERE THE WATER IS SHALLOWER THAN ITS KEEL, though the bank is under the water', () => {
    const play = new Play({
      project: game({
        sea: { name: 'Sea', components: { water: { size: 0, waves: 0, swim: false } } },
        /* A bank whose top is eighteen centimetres under the water, from z -10 on: the keel needs twenty-four. */
        bank: {
          name: 'Bank',
          position: [0, -0.38, -20],
          components: { shape: { size: [20, 0.4, 20] }, body: {} },
        },
        player: {
          name: 'Boat',
          position: [0, 0, 0],
          tags: ['player'],
          components: {
            character: { moves: 'world', speed: 4, radius: 0.6 },
            boat: { length: 5, beam: 1.8, depth: 0.6, sits: 0.4 },
          },
        },
      }),
      scene: 'main',
    });
    for (let i = 0; i < 360; i += 1) play.step(ahead);
    /* Stopped with its bow at the bank's edge: its middle two and a half metres short of it. */
    const z = play.find('player')?.z ?? 0;
    expect(z).toBeGreaterThan(-8);
    expect(z).toBeLessThan(-6);
  });

  it('RESTS ON THE GROUND A TROUGH UNCOVERS, and does not follow the sea down into it', () => {
    const play = new Play({
      project: game(
        {
          sea: { name: 'Sea', components: { water: { size: 0, waves: 1, swim: false } } },
          bank: {
            name: 'Bank',
            position: [0, -0.5, 0],
            components: { shape: { size: [20, 0.4, 20] }, body: {} },
          },
          moored: { name: 'Moored', position: [0, -0.2, 0], components: { boat: { drift: 0 } } },
        },
        { world: { wind: 1.4 } as SceneData['world'] },
      ),
      scene: 'main',
    });
    let lowest = Infinity;
    for (let i = 0; i < 60 * 20; i += 1) {
      play.step(NO_INPUT);
      lowest = Math.min(lowest, play.find('moored')?.y ?? 0);
    }
    /* The bank's top is at -0.3, ten centimetres under its keel at rest, and the troughs go down half a metre and more. */
    expect(lowest).toBeGreaterThan(-0.3 - 0.02);
  });

  it('A THING MOVED BY A MOTION RIDES THE WAVES AS WELL, tilting with them and never turned over', () => {
    const play = new Play({
      project: game(
        {
          sea: { name: 'Sea', components: { water: { size: 0, waves: 1, swim: false } } },
          bobbing: {
            name: 'Bobbing',
            position: [0, -1, 0],
            components: {
              shape: { size: [1.4, 2.4, 1.4] },
              body: { kind: 'moved' },
              float: {},
              motion: { kind: 'bob', amount: 0.2, speed: 9 },
            },
          },
        },
        { world: { wind: 1.4 } as SceneData['world'] },
      ),
      scene: 'main',
    });
    let most = 0;
    for (let i = 0; i < 60 * 20; i += 1) {
      play.step(NO_INPUT);
      const q = play.find('bobbing')?.node.rotation;
      if (q !== undefined)
        most = Math.max(
          most,
          2 * Math.asin(Math.min(1, Math.hypot(q[0] as number, q[2] as number))),
        );
    }
    expect(most).toBeGreaterThan(0.02);
    expect(most).toBeLessThan(0.5);
  });

  it('LEANS WITH THE WATER ONLY AS FAR AS IT IS LET: something that hangs upright in it, as a person in a lifebuoy does', () => {
    /* Each in a run of its own, at the same place in the same sea: the same water under both, and nothing between them. */
    const alone = (float: Record<string, number>): Play =>
      new Play({
        project: game(
          {
            sea: { name: 'Sea', components: { water: { size: 0, waves: 1, swim: false } } },
            it: {
              name: 'It',
              position: [0, -0.6, 0],
              components: { shape: { size: [1.4, 2.4, 1.4] }, body: {}, float },
            },
          },
          { world: { wind: 1.4 } as SceneData['world'] },
        ),
        scene: 'main',
      });
    const [plank, upright] = [alone({}), alone({ leans: 0.2 })];
    const tilt = (play: Play): number => {
      const q = play.find('it')?.node.rotation;
      return q === undefined
        ? 0
        : 2 * Math.asin(Math.min(1, Math.hypot(q[0] as number, q[2] as number)));
    };
    let [most, least, beyond] = [0, 0, 0];
    for (let i = 0; i < 60 * 20; i += 1) {
      plank.step(NO_INPUT);
      upright.step(NO_INPUT);
      /*
       * Pitched and rolled by a fifth of the slopes the plank lies along. Taken together the tangent of a lean is the root of
       * tan² p + tan² r + tan² p tan² r, so a fifth of each is never more than a fifth of the plank's: at every step, and not
       * only at the most, which can come at different steps for the two.
       */
      const [p, u] = [Math.tan(tilt(plank)), Math.tan(tilt(upright))];
      beyond = Math.max(beyond, u - 0.2 * p);
      most = Math.max(most, tilt(plank));
      least = Math.max(least, tilt(upright));
    }
    expect(most).toBeGreaterThan(0.05);
    expect(least).toBeGreaterThan(0.01);
    expect(beyond).toBeLessThan(1e-4);
  });

  it('FLOATS ANYTHING GIVEN TO THE WATER as it floats a boat: up and down and round, about where it was put', () => {
    const play = new Play({
      project: game(
        {
          sea: { name: 'Sea', components: { water: { size: 0, waves: 1, swim: false } } },
          buoy: {
            name: 'Buoy',
            position: [4, 0, 4],
            components: { shape: {}, body: {}, float: { drift: 0 } },
          },
        },
        { world: { wind: 1.4 } as SceneData['world'] },
      ),
      scene: 'main',
    });
    const [heights, far] = [[] as number[], [0]];
    for (let i = 0; i < 60 * 20; i += 1) {
      play.step(NO_INPUT);
      const buoy = play.find('buoy');
      if (buoy === undefined) throw new Error('no buoy');
      heights.push(buoy.y);
      far[0] = Math.max(far[0] as number, Math.hypot(buoy.x - 4, buoy.z - 4));
    }
    expect(Math.max(...heights) - Math.min(...heights)).toBeGreaterThan(0.2);
    expect(far[0]).toBeGreaterThan(0.1);
    expect(far[0]).toBeLessThan(1.5);
  });

  it('STOPS SHORT OF SOMEONE IN THE WATER, though the swell lifts and drops them both', () => {
    const play = new Play({
      project: game(
        {
          sea: { name: 'Sea', components: { water: { size: 0, waves: 1, swim: false } } },
          /* A body as tall as a person in a lifebuoy is out of the water, a hand and a half, and the rest under it. */
          swimmer: {
            name: 'Swimmer',
            position: [0, -1.05, -8],
            components: {
              body: { kind: 'moved', shape: 'box', size: [1.4, 2.4, 1.4] },
              float: { leans: 0.2 },
            },
          },
          player: {
            name: 'Boat',
            position: [0, 0, 0],
            tags: ['player'],
            components: {
              character: { moves: 'world', speed: 4, radius: 0.6 },
              boat: { length: 5, beam: 1.8, depth: 0.6 },
            },
          },
        },
        { world: { wind: 1.4 } as SceneData['world'] },
      ),
      scene: 'main',
    });
    let closest = Infinity;
    for (let i = 0; i < 60 * 12; i += 1) {
      play.step(ahead);
      const [boat, them] = [play.find('player'), play.find('swimmer')];
      if (boat !== undefined && them !== undefined)
        closest = Math.min(closest, Math.hypot(boat.x - them.x, boat.z - them.z));
    }
    /* Its bow 2.4 ahead of its middle and their body 0.7 across: never nearer than about three metres, middle to middle. */
    expect(closest).toBeGreaterThan(2.7);
  });

  it('IS ROWED NO FURTHER THAN ITS HULL CAN GO, though whoever rows it is two metres back from the bow', () => {
    const play = new Play({
      project: game({
        floor: {
          name: 'Floor',
          position: [0, -0.5, 0],
          components: { shape: { size: [40, 1, 40] }, body: {} },
        },
        wall: {
          name: 'Wall',
          position: [0, 1, -6],
          components: { shape: { size: [10, 3, 0.5] }, body: {} },
        },
        player: {
          name: 'Boat',
          position: [0, 0, 0],
          tags: ['player'],
          components: {
            character: { moves: 'world', speed: 4, radius: 0.4 },
            boat: { length: 4, beam: 1.5, floats: false },
          },
        },
      }),
      scene: 'main',
    });
    for (let i = 0; i < 240; i += 1) play.step(ahead);
    /* The wall's near face is at z -5.75 and the bow 1.92 m ahead of the middle: it stops a little after -3.83, not at -5.35. */
    const z = play.find('player')?.z ?? 0;
    expect(z).toBeLessThan(-3.2);
    expect(z).toBeGreaterThan(-4.3);
  });

  it('ROWS OFF FROM A HULL IT CAME ALONGSIDE, though that hull rises and falls against it', () => {
    /* As a run that found it had it: an upturned boat riding a light swell, come up to from the south-east and left for the north. */
    const project = game(
      {
        sea: { name: 'Sea', components: { water: { size: 0, waves: 0.35, swim: false } } },
        upturned: {
          name: 'Upturned',
          position: [-26, 0.35, -6],
          rotation: [0, -40, 180],
          components: { boat: { length: 5, beam: 1.9, depth: 0.85, drift: 0 }, body: {} },
        },
        player: {
          name: 'Boat',
          position: [0, 0, -24],
          tags: ['player'],
          components: {
            character: { moves: 'turn', speed: 5.4, radius: 0.6 },
            boat: { length: 5, beam: 1.8, depth: 0.74 },
          },
        },
      },
      { world: { wind: 1.1, weather: 'rain' } as SceneData['world'] },
    );
    const result = tryOut(project, {
      seconds: 16,
      inputs: [
        { at: 1, for: 8.1, go_to: [-23.1, 0, -8] },
        { at: 10.3, for: 9.5, go_to: [-3.9, 0, 21.1] },
      ],
      watch: ['player'],
    });
    /* Left at a little after ten seconds; five seconds on, a boat that rowed off is well to the north. */
    const at = result.text.match(/15 s \[(-?[\d.]+), -?[\d.]+, (-?[\d.]+)\]/);
    expect(at).not.toBeNull();
    expect(Number(at?.[2])).toBeGreaterThan(5);
  });

  it('IS KEPT OFF A SHORE THAT RISES OUT OF THE WATER, which whoever rows it could have walked up', () => {
    const project = game({
      sea: { name: 'Sea', components: { water: { size: 0, waves: 0, swim: false } } },
      /* A slope of ten degrees: its top meets the water at z -14.3 and a hand over it, where a keel would ground, at -14.9. */
      shore: {
        name: 'Shore',
        position: [0, -0.6, -12],
        rotation: [10, 0, 0],
        components: { shape: { size: [10, 0.4, 14] }, body: {} },
      },
      player: {
        name: 'Boat',
        position: [0, 0, 0],
        tags: ['player'],
        components: {
          character: { moves: 'world', speed: 4, radius: 0.6 },
          boat: { length: 5, beam: 1.8, depth: 0.74, floats: false },
        },
      },
    });
    const play = new Play({ project, scene: 'main' });
    for (let i = 0; i < 360; i += 1) play.step(ahead);
    /*
     * Aground before its hull meets the slope: the slope is 0.176 a metre, so it is as deep under the water as the keel sits,
     * 0.35 of 0.74, at 1.47 metres short of where it meets the water, z -12.83; its bow 0.45 of its five metres ahead of its
     * middle, which stops at -10.58.
     */
    const z = play.find('player')?.z ?? 0;
    expect(z).toBeGreaterThan(-10.9);
    expect(z).toBeLessThan(-10.3);
  });
});
