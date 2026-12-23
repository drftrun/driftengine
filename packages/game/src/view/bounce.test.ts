import type { RendererApi } from '@driftengine/core';
import { expect, it } from 'vitest';

import { createProject } from '../project/create.ts';
import type { ComponentData, ProjectData } from '../project/types.ts';
import { Play } from '../runtime/play.ts';
import { Bounce } from './bounce.ts';

/** What the tracer is told of a shape: its colour, and what it gives off. */
function told(shape: ComponentData): { readonly albedo: number[]; readonly emissive: number[] } {
  const empty = createProject('Light');
  const { start } = empty.game;
  const project: ProjectData = {
    ...empty,
    scenes: {
      [start]: {
        ...(empty.scenes[start] as ProjectData['scenes'][string]),
        entities: { one: { name: 'One', components: { shape: { kind: 'box', ...shape } } } },
      },
    },
  };
  const play = new Play({ project, scene: start, model: () => undefined });
  play.settle();
  const seen: { albedo: number[]; emissive: number[] }[] = [];
  const renderer = {
    addDistanceField: (_field: unknown, _at: unknown, albedo: number[], emissive: number[]) =>
      seen.push({ albedo: [...albedo], emissive: [...(emissive ?? [])] }),
  } as unknown as RendererApi;
  new Bounce(renderer).declare(play, [0, 0, 5], 1);
  expect(seen).toHaveLength(1);
  return seen[0] as (typeof seen)[number];
}

it('A SHAPE THAT GLOWS LIGHTS WHAT IS ROUND IT WHERE LIGHT IS TRACED, by its colour as much as it glows', () => {
  /* #ff8000 in light is 1, 0.2159 and 0: 0.5020 to the power the display encodes by. */
  const lava = told({ color: '#ff8000', glow: 2 });
  expect(lava.albedo[1]).toBeCloseTo(0.2159, 3);
  expect(lava.emissive[0]).toBeCloseTo(2, 5);
  expect(lava.emissive[1]).toBeCloseTo(0.4317, 3);
  expect(lava.emissive[2]).toBeCloseTo(0, 5);
  expect(told({ color: '#ff8000' }).emissive).toEqual([0, 0, 0]);
});

it('and not where a picture says what of it glows, since how much that is of it is not known', () => {
  expect(told({ color: '#ffffff', glow: 2, glowMap: 'lights.png' }).emissive).toEqual([0, 0, 0]);
});
