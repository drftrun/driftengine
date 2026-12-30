---
title: Marks and small effects
description: Holes, scorches and footprints, snow that is pressed in, chips that lie, smoke that lamps can light, hot air, gusts and a wood of cards.
covers: ['Marks and small effects']
packages: ['@driftengine/core', '@driftengine/assets', '@driftengine/cli']
---

# Marks and small effects

A place where nothing ever leaves a trace is a stage set. Somebody walks through snow and it is as smooth as
before; a pillar is struck and four sparks fly. What is on this page is what a game leaves behind where something
happened. None of it needs a picture from a painter, and every one of these is one or two draws, however
many there are.

![Holes, a crack, a scorch, a splash and rows of footprints on a lit wall and floor; and a stone room with chips of stone and beetles on its boards.](pictures/marks.webp)

## Marks

```ts sample=snippets/effects.ts#marks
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
```

A mark has a colour, a relief and a roughness of its own, so every lamp there is lights it, and a hole is dark on the
side the lamp is on. `markPictures` draws six kinds from numbers: hole, crack, scorch, splash, scrape and
footprint. `lay` answers which one it was, and `take` lets one go.

A store keeps so many and no more, and its oldest fades before its place is needed. Give each kind of thing a store
of its own, or a long walk pushes every hole out of the wall.

## Ground that is pressed in

```ts sample=snippets/effects.ts#snow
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
```

A foot, a wheel or a body presses in, and what it pushed out stands round it as a rim: `rim` is how much of it, little
for snow, which packs, and most of it for mud. `drag` is a wheel's way from one place to the next. With `fillSec` it
slowly fills again. Rules ask the same ground they see: `heightAt` for where the next foot stands, and `pressedAt` for a
sound. Only the squares somebody trod on are sent to the card.

## Chips and beetles

```ts sample=snippets/effects.ts#debris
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
```

`Debris` falls, bounces and lies where it ends up, without a body in the physics world for each piece: it only asks that
world where something solid is. `Swarm` is many small animals that run over floors, up walls and round edges, toward what
draws them (`to`) and away from whoever comes near (`from`).

## Smoke that a lamp can light

A flat picture of smoke is as bright in a cellar as in the sun. These have six more in them, how the same smoke looks
with a light from each side, so it is bright where the lamp is and dark in a dark hall:

```sh
npx driftengine fx puff -o public/effects
```

```ts sample=snippets/effects.ts#puffs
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
```

![A fire, steam, dust and a blast side by side over a floor, lit by one lamp; and grass that bends in gusts and stands still behind a wall.](pictures/effects.webp)

`fx` bakes `fire`, `puff`, `jet` and `blast` out of a small simulation of air, on your own processor. `BURSTS` has what a
burst does in time, dust, sparks, grit, smoke and a blast, each a handful of numbers to change. A burst is worked out
from its seed and the time, and nothing is remembered between two pictures. So slow motion, a pause, a rewind and a
replay on another machine show the same sparks.

[Particles](particles.md) is the page for pools and materials of your own.

## Hot air

```ts sample=snippets/effects.ts#air
const { normal: bends, size } = hotAirPicture();
const waves = renderer.createSurfaceTexture(new ImageData(bends, size, size), { wrap: 'repeat' });
const column = renderer.createMesh(hotAirMesh(1.2, 2));

/** After everything that is to waver, which is what stands behind it. */
export function drawHotAir(now: number, facing: mat4): void {
  renderer.setMaterial({ normal: waves, ...hotAirMoves(now) });
  renderer.drawTranslucentMesh(column, facing, 1, HOT_AIR);
  renderer.setMaterial(null);
}
```

A card that bends what stands behind it, over a fire or a road. It bends nothing at its rim, so there is no edge to be
seen, and it bends by a share of the picture, so it wavers as much on a phone as on a wall.

## Wind by place

```ts sample=snippets/effects.ts#wind
const wind = new WindPlaces({ gusts: 0.35, shelters: [] });
renderer.setWindPlaces(wind);
/** Once a picture. What sways bends with it, and a flame or a rule asks `wind.at(x, y, z)`. */
export const blows = () => wind.follow(field, camera.position[0], camera.position[2]);
```

`WindField` is one wind for a whole world. This adds gusts that travel with it and the lee of what stands in it: hand
`shelters` the boxes of your walls, and grass behind one stands still. What bends in the picture bends in its shadow. Eight
shelters count at a time, those nearest to the eye.

## Far away

A tree of a hundred thousand triangles is forty pixels high on the next hill.

```sh
npx driftengine far public/oak.drft --round 16
```

```ts sample=snippets/effects.ts#far
/** `npx driftengine far public/oak.drft` writes the pictures and this. */
declare const oaks: FarSheet;
const wood = new FarAway({ most: 4000, sheet: oaks });
for (let i = 0; i < 4000; i += 1) wood.put((i % 80) * 6 - 240, 0, -120 - Math.floor(i / 80) * 6, i);

/** A quarter of them at a time is turned to the eye. */
let quarter = 0;
export const turnWood = () => wood.look(camera.position, 4, (quarter = (quarter + 1) % 4));
```

The command photographs the model from all round it, its colour and which way it looks everywhere. `FarAway` shows the
picture of the side that is looked at, on a card that the sun lights as it lights the tree. Upload `wood.data` and draw it
as the marks are drawn, with `cutout: 0.5` on its material. The mesh takes over well before somebody gets there: from near
by, the change from one side to the next is seen.
