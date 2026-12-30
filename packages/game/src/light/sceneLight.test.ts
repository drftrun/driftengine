import { expect, it } from 'vitest';
import { writeDrft } from '@driftengine/drft';
import { shapeMesh } from '../view/solidsMesh.ts';
import { packSceneLight, readSceneLight, stillThere } from './sceneLight.ts';
import type { SceneLight } from './sceneLight.ts';

const at = (x: number): number[] => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, 0, 0, 1];
const crate = (() => {
  const mesh = shapeMesh('box', [1, 1, 1]);
  return { ...mesh, lightmapUvs: new Float32Array((mesh.positions.length / 3) * 2).fill(0.25) };
})();
const LIGHT: SceneLight = {
  pages: [
    {
      width: 4,
      height: 4,
      irradiance: new Uint32Array(16).fill(0x80402010),
      direction: new Uint8Array(64).fill(128),
      holds: ['sky', 'lamps'],
    },
  ],
  pieces: [
    {
      of: 'shape',
      mesh: crate,
      page: 0,
      things: ['a', 'b'],
      stood: Float32Array.from([...at(0), ...at(3)]),
      regions: Float32Array.from([0.5, 0.5, 0, 0, 0.5, 0.5, 0.5, 0]),
      looks: ['red', 'red'],
    },
    {
      of: 'assets/hut.glb|wood',
      mesh: crate,
      page: 0,
      things: ['hut'],
      stood: Float32Array.from(at(9)),
      regions: Float32Array.from([0.25, 0.25, 0.5, 0.5]),
      looks: [''],
    },
  ],
  lamps: { lamp: 'bright' },
  sky: 'noon',
  air: null,
  made: { density: 8, rays: 64, texels: 900, seconds: 1.5 },
};

it('A SCENE’S LIGHT COMES BACK FROM ITS FILE AS IT WENT IN, whose is whose and where', () => {
  const read = readSceneLight(packSceneLight(LIGHT).buffer as ArrayBuffer);
  expect(read).toMatchObject({
    lamps: { lamp: 'bright' },
    sky: 'noon',
    made: { texels: 900 },
    air: null,
  });
  expect(read?.pieces.map(({ of, things, looks, page }) => [of, things, looks, page])).toEqual([
    ['shape', ['a', 'b'], ['red', 'red'], 0],
    ['assets/hut.glb|wood', ['hut'], [''], 0],
  ]);
  expect([...(read?.pieces[1]?.stood ?? [])]).toEqual(at(9));
  expect([...(read?.pieces[0]?.regions ?? [])]).toEqual([0.5, 0.5, 0, 0, 0.5, 0.5, 0.5, 0]);
  expect(read?.pieces[0]?.mesh.lightmapUvs?.length).toBe(crate.lightmapUvs.length);
  expect(read?.pages[0]?.holds).toEqual(['sky', 'lamps']);
  /* Another model is no light. */
  expect(readSceneLight(writeDrft({ meshes: [crate] }))).toBeNull();
});

it('WHAT WAS MOVED BY A HAIR STANDS WHERE IT STOOD, and by a centimetre it does not', () => {
  const stood = Float32Array.from([...at(0), ...at(3)]);
  expect(stillThere(stood, 16, at(3.0005))).toBe(true);
  expect(stillThere(stood, 16, at(3.01))).toBe(false);
  expect(stillThere(stood, 0, at(3))).toBe(false);
});
