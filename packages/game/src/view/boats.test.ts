import { describe, expect, it } from 'vitest';
import { createDryHulls } from '@driftengine/core';
import type { RendererApi } from '@driftengine/core';
import { createProject } from '../project/create.ts';
import type { SceneData } from '../project/types.ts';
import { NO_INPUT } from '../runtime/input.ts';
import { Play } from '../runtime/play.ts';
import { Boats } from './boats.ts';

describe('a boat, drawn', () => {
  it('KEEPS THE WATER OUT OF ITSELF AS FAR AS ITS WATERLINE, and no further, which is narrower than its gunwale', () => {
    const project = createProject('Dry');
    const main = project.scenes['main'] as SceneData;
    main.entities = {
      sea: { name: 'Sea', components: { water: { size: 0, waves: 0, swim: false } } },
      boat: {
        name: 'Boat',
        position: [0, -0.22, 0],
        components: { boat: { length: 5, beam: 1.8, depth: 0.6, floats: false } },
      },
      ashore: { name: 'Ashore', position: [10, 0.5, 0], components: { boat: { floats: false } } },
    };
    const play = new Play({ project, scene: 'main' });
    play.step(NO_INPUT);
    /* Drawing needs no device to say where hulls are: a renderer that makes nothing will do. */
    const boats = new Boats({ createMesh: () => ({}) } as unknown as RendererApi);
    boats.update(play, 1);
    const dry = boats.dry(play, 0, 0, createDryHulls());
    /* 0.22 deep of 0.6: sqrt(1 - (1 - 0.3667)^2) = 0.7743 of its half beam of 0.9, inside its planks by 0.96: 0.669. */
    expect(dry.count).toBe(1);
    expect(dry.sizes[1]).toBeCloseTo(0.669, 3);
    expect(dry.sizes[0]).toBeCloseTo(2.45, 3);
  });

  it('KEEPS NO WATER OUT WHERE IT IS UNDER IT: a boat sunk below its gunwale is full, and the sea is whole over it', () => {
    const project = createProject('Sunk');
    const main = project.scenes['main'] as SceneData;
    main.entities = {
      sea: { name: 'Sea', components: { water: { size: 0, waves: 0, swim: false } } },
      /* Its keel 0.9 under the water and its gunwale, 0.6 over the keel, 0.3 under: under the water whole. */
      sunk: {
        name: 'Sunk',
        position: [0, -0.9, 0],
        components: { boat: { length: 5, beam: 1.8, depth: 0.6, floats: false } },
      },
      /* Its gunwale a hand over the water: still afloat, so still dry inside. */
      low: {
        name: 'Low',
        position: [8, -0.5, 0],
        components: { boat: { length: 5, beam: 1.8, depth: 0.6, floats: false } },
      },
    };
    const play = new Play({ project, scene: 'main' });
    play.step(NO_INPUT);
    const boats = new Boats({ createMesh: () => ({}) } as unknown as RendererApi);
    boats.update(play, 1);
    const dry = boats.dry(play, 0, 0, createDryHulls());
    expect(dry.count).toBe(1);
    expect(dry.places[0]).toBeCloseTo(8, 3);
  });
});
