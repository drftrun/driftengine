import { createMeshInstances } from '@driftengine/core';
import type { MeshInstances, RendererApi } from '@driftengine/core';
import { expect, it } from 'vitest';
import { createProject } from '../project/create.ts';
import { Play } from '../runtime/play.ts';
import type { Images } from './images.ts';
import type { Shading } from './shading.ts';
import { Shapes } from './shapes.ts';
import { Still } from './still.ts';

/** A scene of two boxes that stand still, and what was last sent to be drawn. */
function drawn(): { play: Play; shapes: Shapes; sent: () => number[][] } {
  const project = createProject('Boxes');
  const [scene] = Object.values(project.scenes);
  if (scene === undefined) throw new Error('a project has a scene');
  for (const key of Object.keys(scene.entities)) delete scene.entities[key];
  for (const [id, x] of [
    ['a', 0],
    ['b', 5],
  ] as const)
    scene.entities[id] = { name: id, position: [x, 0, 0], components: { shape: {} } };
  let last: MeshInstances = createMeshInstances(1);
  const renderer = {
    createMesh: () => ({}),
    createInstanced: () => ({}),
    uploadInstanced: (_: unknown, data: MeshInstances) => (last = data),
  } as unknown as RendererApi;
  const play = new Play({ project, scene: project.game.start });
  return {
    play,
    shapes: new Shapes(
      renderer,
      { white: {} } as unknown as Images,
      { on: () => null, version: 0 } as unknown as Shading,
    ),
    sent: () =>
      Array.from({ length: last.count }, (_, i) => [
        ...last.models.slice(i * 16 + 12, i * 16 + 15),
      ]),
  };
}

it('WHAT IS PUT SOMEWHERE AT ONCE IS DRAWN THERE, though it never moved on the way', () => {
  const { play, shapes, sent } = drawn();
  shapes.update(play, 1);
  expect(sent()).toEqual([
    [0, 0, 0],
    [5, 0, 0],
  ]);
  const a = play.find('a');
  if (a === undefined) throw new Error('a is there');
  play.teleport(a, 2, 1, -3);
  shapes.update(play, 1);
  expect(sent()[0]).toEqual([2, 1, -3]);
});

it('a lamp keeps no shadow of where a thing was before it was put somewhere else', () => {
  const { play } = drawn();
  const still = new Still();
  expect(still.changed(play, 0)).toBe(true);
  expect(still.changed(play, 0)).toBe(false);
  const b = play.find('b');
  if (b === undefined) throw new Error('b is there');
  play.teleport(b, 0, 0, 7);
  expect(still.changed(play, 0)).toBe(true);
  expect(still.changed(play, 0)).toBe(false);
});
