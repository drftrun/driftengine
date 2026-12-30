import { expect, it } from 'vitest';
import { createEnvironment } from '@driftengine/core';
import { createProject } from '../project/create.ts';
import type { EntityData } from '../project/types.ts';
import { Play } from '../runtime/play.ts';
import { gatherLight } from './gather.ts';
import type { LitBy } from './gather.ts';

const box = (x: number, more: object = {}, others: object = {}): EntityData =>
  ({
    name: `box ${x}`,
    position: [x, 0, 0],
    components: { shape: { kind: 'box', size: [1, 1, 1], color: '#ff0000', ...more }, ...others },
  }) as unknown as EntityData;
const lamp = (more: object = {}): EntityData =>
  ({
    name: 'lamp',
    position: [0, 2, 0],
    components: { light: { kind: 'point', strength: 2, range: 5, ...more } },
  }) as unknown as EntityData;

function play(entities: Record<string, EntityData>): Play {
  const project = createProject('Lit');
  const main = project.scenes['main'];
  if (main === undefined) throw new Error('no scene');
  main.entities = entities;
  return new Play({ project, scene: 'main' });
}
const BY: LitBy = {
  env: createEnvironment({
    directionalColor: [2, 2, 2],
    directionalDir: [0, 1, 0],
    ambient: [0, 0, 0],
    ambientGround: [0, 0, 0],
  }),
  isShaded: (thing) => thing.id === 'shaded',
  placed: () => null,
  averageOf: async () => [0.5, 0.5, 0.5],
  lampOf: () => ({
    x: 0,
    y: 2,
    z: 0,
    r: 1,
    g: 1,
    b: 1,
    radius: 5,
    flicker: 0,
    shadowNear: 0.1,
    sourceRadius: 0.1,
  }),
  grounds: () => [],
  falloff: 'smooth',
};
const none = async (): Promise<never> => {
  throw new Error('no models here');
};

it('WHAT STANDS STILL AND HAS A PLAIN SURFACE IS LIT, once for all that are alike; what has another shades it, and what moves is not there', async () => {
  const { scene, pieces } = await gatherLight(
    play({
      a: box(0),
      b: box(3),
      other: box(6, { color: '#00ff00' }),
      glass: box(9, { finish: 'glass' }),
      varnished: box(12, { finish: 'lacquer' }),
      shaded: box(15),
      rolling: box(18, {}, { body: { kind: 'loose' } }),
    }),
    BY,
    none,
  );
  expect([...pieces.values()].map(({ of, things }) => [of, things])).toEqual([
    ['shape', ['a', 'b']],
    ['shape', ['other']],
  ]);
  expect(scene.meshes.filter(({ role }) => role === 'around')).toHaveLength(3);
  expect(scene.meshes.map(({ copies }) => copies?.length)).toEqual([2, 1, 1, 1, 1]);
  /* In its own colour, since it is drawn with this mesh, and what light meets is half of that for its pattern. */
  expect([...(scene.meshes[0]?.mesh.colors.subarray(0, 3) ?? [])]).toEqual([1, 0, 0]);
  const worn = scene.meshes[0]?.material as { picture: { rgba: Uint8Array } } | undefined;
  expect(worn?.picture.rgba[0]).toBe(188);
  expect(scene.sun).toEqual({ toward: [0, 1, 0], color: [2, 2, 2] });
  expect(scene.sky).toBeNull();
});

it('A LAMP THAT FLICKERS, IS LIT BY NIGHT ONLY OR WAS TAKEN OUT IS NOT IN IT', async () => {
  const { lamps, scene } = await gatherLight(
    play({
      a: box(0),
      still: lamp(),
      flame: lamp({ flicker: 0.3 }),
      night: lamp({ night: true }),
      out: lamp({ baked: false }),
    }),
    BY,
    none,
  );
  expect(Object.keys(lamps)).toEqual(['still']);
  expect(scene.lamps).toHaveLength(1);
});
