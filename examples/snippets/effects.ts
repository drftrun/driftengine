/**
 * What a game leaves behind where something happened: marks, tracks, chips, smoke and hot air.
 *
 * A snippet, typechecked with the examples and quoted by the manual's page about marks and small effects.
 */
import {
  BURSTS,
  Bursts,
  Debris,
  FarAway,
  HOT_AIR,
  Marks,
  SoftGround,
  Swarm,
  WindPlaces,
  asksWorld,
  hotAirMesh,
  hotAirMoves,
  hotAirPicture,
  looseStone,
  markMesh,
  solidToMesh,
} from '@driftengine/core';
import type {
  Camera,
  Environment,
  FarSheet,
  PhysicsWorld,
  RendererApi,
  WindField,
} from '@driftengine/core';
import type { mat4 } from 'gl-matrix';
import { loadPuff, markPictures } from '@driftengine/assets';

declare const renderer: RendererApi;
declare const camera: Camera;
declare const environment: Environment;
declare const world: PhysicsWorld;
declare const heightAt: (x: number, z: number) => number;
declare const field: WindField;

type Three = readonly [number, number, number];
const surface = (
  data: Uint8ClampedArray<ArrayBuffer>,
  size: number,
  colorSpace: 'srgb' | 'linear',
) => renderer.createSurfaceTexture(new ImageData(data, size, size), { colorSpace, wrap: 'clamp' });

// #region marks
/* Six kinds drawn from numbers, on one sheet. A picture of your own with the same three maps does as well. */
const sheet = markPictures({ cell: 256 });
const marked = {
  albedo: surface(sheet.color, sheet.size, 'srgb'),
  normal: surface(sheet.normal, sheet.size, 'linear'),
  orm: surface(sheet.orm, sheet.size, 'linear'),
};
/* A store for each: footprints never push a hole out of the wall. */
const holes = new Marks({ most: 256 });
const batch = renderer.createInstanced(renderer.createMesh(markMesh()), 256);

/** Something hit a wall here, and the wall faces this way. */
export const hit = (at: Three, facing: Three) =>
  holes.lay({ at, facing, size: 0.12, turn: Math.random() * 360, cell: sheet.cells.hole });

/** After the walls, once a picture. */
export function drawMarks(dt: number): void {
  if (holes.update(dt)) renderer.uploadInstanced(batch, holes.data);
  renderer.setMaterial(marked);
  renderer.drawInstanced(batch, holes.data);
  renderer.setMaterial(null);
}
// #endregion

// #region snow
const snow = new SoftGround({
  min: [-20, -20],
  max: [20, 20],
  heightAt,
  deep: 0.2,
  fillSec: 120,
});
const squares = snow.tiles.map(({ mesh }) => renderer.createMesh(mesh, { dynamic: true }));

/** A foot comes down. `snow.heightAt` is from then on where the next one stands. */
export const tread = (x: number, z: number) => snow.press(x, z, 0.09, 0.12);

export function eachPicture(dt: number): void {
  snow.update(dt);
  snow.tiles.forEach((tile, i) => {
    if (tile.take()) renderer.updateMesh(squares[i]!, tile.mesh.positions, tile.mesh.normals);
  });
}
// #endregion

// #region debris
const asks = asksWorld(world);
const chips = new Debris({ most: 300, asks });
const beetles = new Swarm({ count: 200, asks, speed: 0.9, size: 0.09 });
export const chip = renderer.createInstanced(
  renderer.createMesh(solidToMesh(looseStone(5), [1, 1, 1])),
  300,
);

/** A pillar is struck: forty pieces fly off it, bounce, and lie where they end up. */
export const struck = (at: Three) =>
  chips.throw({ at, speed: 4, spread: 70, count: 40, size: [0.01, 0.05], seed: at[0] * 1000 });

/** They run from whoever comes near, over the floor and up the walls. */
export function crawl(dt: number, feet: Three): void {
  beetles.from = feet;
  beetles.step(dt);
  if (chips.step(dt)) renderer.uploadInstanced(chip, chips.data);
}
// #endregion

// #region puffs
/* Baked with `npx driftengine fx puff -o public/effects`. */
const puff = await loadPuff(renderer, '/effects/puff.fx.json');
const dust = renderer.createParticles(200, { ...puff.particles, blend: 'alpha', sort: true });
const dusts = new Bursts(200);

/** Something heavy lands. The seed says which dust it is: the same one is the same dust again. */
export const lands = (at: Three, now: number, seed: number) =>
  dusts.begin(BURSTS.dust, { at, when: now, seed });

/** Told by the time and not by what was before, so half speed, a pause and a replay show the same. */
export const drawDust = (now: number) =>
  renderer.drawParticles(dust, dusts.at(now), camera, environment, now);
// #endregion

// #region air
const { normal: bends, size } = hotAirPicture();
const waves = renderer.createSurfaceTexture(new ImageData(bends, size, size), { wrap: 'repeat' });
const column = renderer.createMesh(hotAirMesh(1.2, 2));

/** After everything that is to waver, which is what stands behind it. */
export function drawHotAir(now: number, facing: mat4): void {
  renderer.setMaterial({ normal: waves, ...hotAirMoves(now) });
  renderer.drawTranslucentMesh(column, facing, 1, HOT_AIR);
  renderer.setMaterial(null);
}
// #endregion

// #region wind
const wind = new WindPlaces({ gusts: 0.35, shelters: [] });
renderer.setWindPlaces(wind);
/** Once a picture. What sways bends with it, and a flame or a rule asks `wind.at(x, y, z)`. */
export const blows = () => wind.follow(field, camera.position[0], camera.position[2]);
// #endregion

// #region far
/** `npx driftengine far public/oak.drft` writes the pictures and this. */
declare const oaks: FarSheet;
const wood = new FarAway({ most: 4000, sheet: oaks });
for (let i = 0; i < 4000; i += 1) wood.put((i % 80) * 6 - 240, 0, -120 - Math.floor(i / 80) * 6, i);

/** A quarter of them at a time is turned to the eye. */
let quarter = 0;
export const turnWood = () => wood.look(camera.position, 4, (quarter = (quarter + 1) % 4));
// #endregion
