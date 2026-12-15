import { describe, expect, it } from 'vitest';
import { createProject } from '../project/create.ts';
import type { EntityData, ProjectData, SceneData } from '../project/types.ts';
import { NO_INPUT } from './input.ts';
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
});
