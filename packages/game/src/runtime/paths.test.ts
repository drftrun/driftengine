import { describe, expect, it } from 'vitest';
import { createProject } from '../project/create.ts';
import type { EntityData, ProjectData, SceneData } from '../project/types.ts';
import { NO_INPUT } from './input.ts';
import { groundKnown, prepareWays } from './paths.ts';
import { Play } from './play.ts';

/* A floor, and a wall across it ten metres wide with the way round at either end. */
function yard(findsWay: boolean): ProjectData {
  const project = createProject('Test');
  const main = project.scenes['main'] as SceneData;
  const things: Record<string, EntityData> = {
    floor: {
      name: 'Floor',
      position: [0, -0.5, 0],
      components: { shape: { size: [40, 1, 40] }, body: { kind: 'fixed' } },
    },
    wall: {
      name: 'Wall',
      position: [0, 1.5, 0],
      components: { shape: { size: [10, 3, 0.4] }, body: { kind: 'fixed' } },
    },
    guard: {
      name: 'Guard',
      position: [0, 0.9, -4],
      components: {
        shape: { kind: 'capsule', size: [0.6, 1.8, 0.6] },
        character: { control: 'none' },
        mind: { kind: 'patrol', points: [[0, 0, 8]], findsWay },
      },
    },
  };
  main.entities = things;
  return project;
}

const furthest = (findsWay: boolean): number => {
  const play = new Play({ project: yard(findsWay), scene: 'main' });
  let most = -Infinity;
  for (let i = 0; i < 60 * 12; i += 1) {
    play.step(NO_INPUT);
    most = Math.max(most, play.find('guard')?.z ?? -Infinity);
  }
  return most;
};

describe('a mind that finds its way', () => {
  it('GOES ROUND THE WALL TO WHAT IS BEHIND IT, where one walking straight stays on its side', () => {
    /* Its point is four metres behind the wall. Round the end it gets there; straight at it, it never crosses. */
    expect(furthest(true)).toBeGreaterThan(3);
    expect(furthest(false)).toBeLessThan(0);
  }, 30_000);

  it('ITS GROUND IS MADE BEFORE THE FIRST STEP AND NOT WHEN IT FIRST NEEDS IT, which is in the middle of a game', () => {
    const made = new Play({ project: yard(true), scene: 'main' });
    made.step(NO_INPUT);
    expect(groundKnown(made)).toBe(true);
    /* A game where nobody finds a way has none to make, now or when one who does comes later. */
    const none = new Play({ project: yard(false), scene: 'main' });
    none.step(NO_INPUT);
    expect(groundKnown(none)).toBe(false);
  });

  it('AND WHERE IT COMES OUT OF A SPAWNER LATER, as a guard called by an alarm does, for that is the middle of a game too', () => {
    const spawned = (findsWay: boolean): Play => {
      const project = yard(true);
      const { entities } = project.scenes['main'] as SceneData;
      const guard = entities['guard'] as EntityData;
      (guard.components as Record<string, Record<string, unknown>>)['mind'] = {
        kind: 'patrol',
        points: [[0, 0, 8]],
        ...(findsWay ? {} : { findsWay }),
      };
      project.prefabs['guard'] = {
        name: 'Guard',
        root: 'guard',
        entities: { guard: { ...guard, position: [0, 0.9, 0] } },
      };
      entities['guard'] = {
        name: 'Gate',
        position: [0, 0, -4],
        components: { spawner: { prefab: 'guard', first: 2, total: 1 } },
      };
      return new Play({ project, scene: 'main' });
    };
    const one = spawned(true);
    one.step(NO_INPUT);
    expect(one.having('mind')).toHaveLength(0);
    expect(groundKnown(one)).toBe(true);
    let most = -Infinity;
    for (let i = 0; i < 60 * 14; i += 1) {
      one.step(NO_INPUT);
      most = Math.max(most, one.having('mind')[0]?.z ?? -Infinity);
    }
    expect(most).toBeGreaterThan(3);
    const none = spawned(false);
    none.step(NO_INPUT);
    expect(groundKnown(none)).toBe(false);
  }, 30_000);

  it('a run whose ground was made ready while it loaded goes as one that made it at its first step', () => {
    const [ready, not] = [yard(true), yard(true)].map(
      (project) => new Play({ project, scene: 'main' }),
    ) as [Play, Play];
    prepareWays(ready);
    for (let i = 0; i < 300; i += 1) for (const play of [ready, not]) play.step(NO_INPUT);
    const at = (play: Play): unknown[] => [play.find('guard')?.x, play.find('guard')?.z];
    expect(at(ready)).toEqual(at(not));
  }, 30_000);
});
