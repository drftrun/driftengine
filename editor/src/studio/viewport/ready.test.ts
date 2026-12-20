/**
 * A picture taken for the agent has to show the game as a player would see it, and the view makes some of it later:
 * people are made and surface patterns drawn off the main thread, and a model is read before what stands on it knows its
 * size. A picture taken without waiting for those showed an empty boat where the keeper rows, and a sea with no islands.
 */
import { describe, expect, it } from 'vitest';
import type { ProjectData } from '@driftengine/game';
import { createGame, createScene } from '@driftengine/game';
import { readyToDraw } from './ready.ts';

const project = (): ProjectData => ({
  game: createGame('Test'),
  scenes: {
    main: {
      ...createScene('main'),
      entities: {
        boat: {
          name: 'Boat',
          position: [0, 0, 0],
          components: { model: { file: 'assets/boat.glb' } },
        },
        gone: {
          name: 'Gone',
          position: [0, 0, 0],
          components: { model: { file: 'assets/missing.glb' } },
        },
      },
    },
  },
  prefabs: {},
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

describe('READY TO DRAW', () => {
  it('WAITS FOR THE PROJECT TO BE PREPARED AND ITS MODELS READ, AND ASKS ONLY FOR MODELS THAT ARE THERE', async () => {
    const order: string[] = [];
    let finishPeople = (): void => undefined;
    const view = {
      prepareProject: () =>
        new Promise<void>((resolve) => {
          finishPeople = () => {
            order.push('people made');
            resolve();
          };
        }),
      prepare: async (paths: Iterable<string>) => {
        order.push(`models ${[...paths].join(',')}`);
      },
    };
    const ready = readyToDraw(view, project(), (path) => path === 'assets/boat.glb').then(() =>
      order.push('ready'),
    );
    await Promise.resolve();
    expect(order).toEqual(['models assets/boat.glb']);
    finishPeople();
    await ready;
    expect(order).toEqual(['models assets/boat.glb', 'people made', 'ready']);
  });
});
