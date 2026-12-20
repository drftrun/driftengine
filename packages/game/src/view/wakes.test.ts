import { describe, expect, it } from 'vitest';
import { Camera } from '@driftengine/core';
import { createProject } from '../project/create.ts';
import type { SceneData } from '../project/types.ts';
import { Play } from '../runtime/play.ts';
import { NO_INPUT } from '../runtime/input.ts';
import { Wakes } from './wakes.ts';

const run = (): Play => {
  const project = createProject('Wakes');
  const main = project.scenes['main'] as SceneData;
  main.entities = {
    sea: { name: 'Sea', components: { water: { size: 0, waves: 0, swim: false } } },
    boat: { name: 'Boat', position: [0, -0.3, -10], components: { boat: { floats: false } } },
    crate: { name: 'Crate', position: [-8, 0, -14], components: { shape: {}, body: {} } },
    oar: {
      name: 'Oar',
      position: [3, 2, -12],
      components: { held: {}, shape: { kind: 'cylinder', size: [0.05, 2, 0.05] } },
    },
  };
  return new Play({ project, scene: 'main' });
};

/** The most the water stands from level, and the most foam, anywhere in a square of the field round a place. */
const marked = (wakes: Wakes, x: number, z: number, half: number): [number, number] => {
  let [most, foam] = [0, 0];
  for (let dx = -half; dx <= half; dx += 0.25)
    for (let dz = -half; dz <= half; dz += 0.25) {
      most = Math.max(most, Math.abs(wakes.field.heightAt(x + dx, z + dz)));
      foam = Math.max(foam, wakes.field.foamAt(x + dx, z + dz));
    }
  return [most, foam];
};

describe('what moves through the water marks it', () => {
  it('A BOAT UNDER WAY LEAVES ITS WAKE AND FOAM BEHIND IT, and one that is still leaves the water level', () => {
    const play = run();
    const boat = play.find('boat');
    if (boat === undefined) throw new Error('no boat');
    const wakes = new Wakes();
    const camera = new Camera();
    for (let i = 0; i < 30; i += 1) wakes.update(play, camera, 1 / 60);
    expect(marked(wakes, 0, -10, 4)).toEqual([0, 0]);
    /* Four metres a second along +x for a second, from x 0 to x 4. */
    for (let i = 1; i <= 60; i += 1) {
      boat.node.setPosition((4 * i) / 60, -0.3, -10);
      boat.node.updateWorld();
      wakes.update(play, camera, 1 / 60);
    }
    const [height, foam] = marked(wakes, 1.5, -10, 1.5);
    expect(height).toBeGreaterThan(0.002);
    expect(foam).toBeGreaterThan(0.1);
  });

  it('PUSHES THE WATER WHERE A BLADE GOES INTO IT, and leaves a puddle of foam where it comes out', () => {
    const play = run();
    const oar = play.find('oar');
    if (oar === undefined) throw new Error('no oar');
    const wakes = new Wakes();
    const camera = new Camera();
    wakes.update(play, camera, 1 / 60);
    /* Two metres long, hanging from its top: its lower end is a metre under its middle, at y 1 and then y -0.2. */
    oar.node.setPosition(3, 0.8, -12);
    oar.node.updateWorld();
    wakes.update(play, camera, 1 / 60);
    const [height, foamIn] = marked(wakes, 3, -12, 0.75);
    expect(height).toBeGreaterThan(0.005);
    expect(foamIn).toBeGreaterThan(0.02);
    oar.node.setPosition(3, 2, -12);
    oar.node.updateWorld();
    wakes.update(play, camera, 1 / 60);
    const [, foamOut] = marked(wakes, 3, -12, 0.75);
    expect(foamOut).toBeGreaterThan(foamIn + 0.1);
  });

  it('A BOAT TURNED ON THE SPOT STIRS THE WATER AT ITS BOW AND ITS STERN, where its hull sweeps through it', () => {
    const play = run();
    const boat = play.find('boat');
    if (boat === undefined) throw new Error('no boat');
    const wakes = new Wakes();
    const camera = new Camera();
    wakes.update(play, camera, 1 / 60);
    /* A quarter turn in a second, about its middle: the bow, two metres out, sweeps at three metres a second. */
    for (let i = 1; i <= 60; i += 1) {
      const half = ((Math.PI / 2) * i) / 60 / 2;
      boat.node.rotation.set([0, Math.sin(half), 0, Math.cos(half)]);
      boat.node.markMoved();
      boat.node.updateWorld();
      wakes.update(play, camera, 1 / 60);
    }
    /* Turned a quarter about +y, its bow at +z has come round to +x. */
    expect(marked(wakes, 2, -10, 0.75)[0]).toBeGreaterThan(0.002);
    expect(marked(wakes, -2, -10, 0.75)[0]).toBeGreaterThan(0.002);
  });

  it('ANYTHING SOLID MOVED THROUGH THE WATER MOVES IT, though it is not a boat', () => {
    const play = run();
    const crate = play.find('crate');
    if (crate === undefined) throw new Error('no crate');
    const wakes = new Wakes();
    const camera = new Camera();
    wakes.update(play, camera, 1 / 60);
    for (let i = 1; i <= 60; i += 1) {
      crate.node.setPosition(-8 + (2 * i) / 60, 0, -14);
      crate.node.updateWorld();
      wakes.update(play, camera, 1 / 60);
    }
    expect(marked(wakes, -6.5, -14, 1)[0]).toBeGreaterThan(0.002);
  });

  it('A BOAT CARRIED ROUND BY THE SWELL DOES NOT MARK THE WATER: it moves with the water, not through it', () => {
    const project = createProject('Swell');
    const main = project.scenes['main'] as SceneData;
    main.world = { ...main.world, wind: 1.4 };
    main.entities = {
      sea: { name: 'Sea', components: { water: { size: 0, waves: 1, swim: false } } },
      boat: { name: 'Boat', position: [0, 0, -10], components: { boat: { drift: 0 } } },
    };
    const play = new Play({ project, scene: 'main' });
    const wakes = new Wakes();
    const camera = new Camera();
    for (let i = 0; i < 240; i += 1) {
      play.step(NO_INPUT);
      wakes.update(play, camera, 1 / 60);
    }
    /* Carried a good part of a metre round its orbit in that time, and the water round it as level as it was. */
    expect(marked(wakes, 0, -10, 4)[0]).toBeLessThan(0.002);
  });

  it('THE WATER THAT CAN BE MARKED LIES AHEAD OF THE EYE, whichever way it looks, wide or close', () => {
    for (const everything of [true, false]) {
      const wakes = new Wakes(everything);
      for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2, 0.7]) {
        const [play, camera] = [run(), new Camera()];
        camera.yaw = yaw;
        camera.pitch = 0;
        camera.updateMatrices(1);
        const [from, way] = [new Float32Array(3), new Float32Array(3)];
        camera.rayThrough(from, way, 50, 50, 100, 100);
        wakes.update(play, camera, 1 / 60);
        const { field } = wakes;
        const x = field.originX + field.size / 2 - (camera.position[0] as number);
        const z = field.originZ + field.size / 2 - (camera.position[2] as number);
        /* Its middle is some metres along the line of sight, and to neither side of it by more than a cell. */
        const along = x * (way[0] as number) + z * (way[2] as number);
        const aside = x * (way[2] as number) - z * (way[0] as number);
        expect([yaw, along > 8, Math.abs(aside) < field.cell * 1.5]).toEqual([yaw, true, true]);
      }
    }
  });
});
