---
title: Baked light
description: A level's light traced once and kept in its file: what shines, a bake to look at in seconds, a look changed without tracing, and people lit by the same bake.
covers: ['Baked light']
packages: ['@driftengine/light', '@driftengine/cli']
areas: ['light']
---

# Baked light

Light in a room is mostly light that has been somewhere else first: down from a lamp, off the floor,
up under the table. Working that out takes minutes, which a picture has not got. For a place that
does not move it is worked out once, on your machine, and kept in the level's file as pages that the
walls wear. A phone then draws it for the price of one more picture.

```sh
npx driftengine light level.drft --lights lights.json -o public/level.drft
```

No other program is needed, and no graphics card. The tracing runs on all of your processor's threads
but one. The package that does it, `@driftengine/light`, is 34.8 KB gzipped and never part of a game.

## What shines

Every surface that glows shines by itself, and so do the lamps that came with the model, unless you name
others. The rest is said in a file, in the terms the game draws with, so that a lamp in the bake is as bright as
the same lamp in the game:

```json
{
  "sun": { "toward": [0.4, 1, 0.3], "color": [3, 2.7, 2.3], "bake": "bounce" },
  "sky": { "above": [0.4, 0.5, 0.7], "below": [0.2, 0.2, 0.2] },
  "lamps": [
    { "x": 2, "y": 2.4, "z": 1, "r": 3, "g": 2, "b": 1, "radius": 8, "sourceRadius": 0.05, "group": "candles" }
  ],
  "meshes": { "floor*": { "density": 2 }, "curtain": { "role": "around" } }
}
```

- **`sun`** is baked as what the walls give back of it, while the sun itself stays with the shadow
  that moves. `"bake": "whole"` puts both in the page, for a sun that never moves and shades nobody.
- **`sky`** is two colours, or a `picture` in `.hdr` or `.exr` with a `strength`.
- **`lamps`** take a `group`, whose light is kept apart from the others for as long as you look for
  the look of a place. `panels` are lamps that are surfaces, such as a window or a strip of light.
- **`falloff`** is how a lamp fades with distance. Where nothing is said it is as the engine's own lamps
  do, evenly down to nothing at their `radius`: a lamp with a radius of 60 metres hardly fades across a
  room. Lamps carried over from Blender and most other programs are meant for `"falloff": "inverseSquare"`,
  where the radius is only how far their light is followed.
- **`openings`** are doors and windows that light comes in by. Rays are sent at them, so a room
  with one small window has less grain for as many of them.
- **`meshes`** goes by the name of an object or of its material. `density` is how much finer than the
  rest it is, and a `role` of `around` shades and gives light back without getting any.

Thin sand or snow over a floor is left where it lies. Where it runs out and the floor looks through,
what lies buried takes its light from beside it; lifted for the bake, it would shade the floor instead.

`--around street.drft` has a level beside this one take part in the same way, and `--only door.drft`
is there for the bake alone: a door that is shut while it is traced.

## A bake to look at, and one for good

```sh
npx driftengine light level.drft --lights lights.json --rays 32 --density 6
```

This is grainy and takes seconds. The grain is smoothed away, and with so few rays small surfaces are
smoothed whole: in a wall of separate stones each comes out evenly lit, one lighter and the next darker,
like a chessboard. That is the preview and not the level, and a bake for good has the light run across
them. `--rays` is how sure it is, 256 where nothing is said, and twice as sure takes four times as long. `--density` is how fine, in texels a metre: 12 shows the shadow
of a chair, and a floor under small things may want 24.

While you move walls about, `--changed` traces only what changed since the last bake, with what is
within three metres of it. Light that comes a long way round stays as it was, so the bake that
players get is a whole one.

## Walls that are laid out by whoever built them

A page is made of flat pieces, each with a rim of its own. For a model they are worked out from its triangles. A wall that is
built from code is better laid out by the code, which knows that a stone's face and its bevels belong together. Write
`lightmapUvs` into the mesh, every piece flat and in metres, anywhere you like as long as no two lie on each other:

```ts sample=snippets/baked-light.ts#own
/** A wall `long` metres by `high` with its light laid out by whoever built it: one piece, flat, and in metres. */
export function wall(long: number, high: number): MeshData {
  return {
    positions: new Float32Array([0, 0, 0, long, 0, 0, long, high, 0, 0, high, 0]),
    normals: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]),
    colors: new Float32Array(12).fill(0.7),
    emissive: new Float32Array(4),
    indices: new Uint32Array([0, 1, 2, 0, 2, 3]),
    lightmapUvs: new Float32Array([0, 0, long, 0, long, high, 0, high]),
  };
}
```

They are taken as they are. Triangles that share a corner stay one piece, and the pieces are put on a page for you. In one level of
laid stone that took 1.75 million texels where pieces worked out from the triangles took 4.2 million, and it leaves no dark
line where a bevel had its place apart from its stone. In the lights, or in the model as an object's own property, a mesh is told
otherwise:

| In the lights, under `meshes` | As a property of the object | What it does                                                   |
| ----------------------------- | --------------------------- | -------------------------------------------------------------- |
| `"layout": "charts"`          | `lightLayout`               | works the pieces out, though it has `lightmapUvs`              |
| `"layout": "shared"`          | `lightLayout`               | lets its pieces lie on each other, as all leaves of a tree may |
| `"density": 2`                | `lightDensity`              | twice as fine as the rest                                      |
| `"role": "around"`            | `lightRole`                 | shades and gives light back, and gets none                     |

Two pieces that lie on each other without `shared` stop the bake, with the name of the mesh and on how many texels they do. Four
texels at a corner are only said.

**A large file is mostly a matter of pieces.** Each keeps two texels free on every side, so a leaf of five centimetres takes 36 texels
for the 4 it covers, and fewer texels a metre change little there. Where rims take more than half of the pages, the bake says so
and names the meshes. Lay such pieces together, or give them the role `around` and let the frame light them.

## The look, without tracing again

What was traced is kept, each part of it by itself. A file with strengths and tints makes new pages out
of the same rays in about a second:

```json
{
  "strength": { "sky": 1.4, "candles": 0.7 },
  "tint": { "bounce": [1, 0.95, 0.88] },
  "limit": 4,
  "least": 0.01
}
```

```sh
npx driftengine light level.drft --lights lights.json --grade grade.json -o public/level.drft
```

The parts are `sun`, which is its own light, `bounce`, which is what the walls give back of it, `sky`,
`glow` and every `group` of lamps. `limit` is what light comes
nearer to and never passes, so that a wall beside a lamp keeps its colour. `least` is what the darkest
corner still has.

Colour adds up as light goes from wall to wall. Between yellow walls, light that was given back six times has lost most of its green and
is red. That is what paint does, and seldom what you had in mind: tint the bounce the other way, `"tint": { "bounce": [0.9, 1, 1.05] }`,
until the far corner has the colour of the wall.

## In the game

`DrftLoader` puts the pages on the walls as they arrive. There is nothing to call:

```ts sample=snippets/baked-light.ts#level
/** The pages are in the file, and the loader puts each on the walls it was made for: nothing else is to be done. */
export function openLevel(renderer: RendererApi): DrftLoader {
  const level = new DrftLoader(renderer, {
    halfLight: matchMedia('(pointer: coarse)').matches,
    checkLight: location.hostname === 'localhost',
  });
  void level.load('/level.drft', { fit: 'none' });
  return level;
}

/** A lamp that is in the pages lights whoever walks past it, and no wall that has its light already. */
export const lamp: PointLightSource = {
  x: 2,
  y: 2.4,
  z: 1,
  r: 3,
  g: 2,
  b: 1,
  radius: 8,
  flicker: 0,
  shadowNear: 0.05,
  sourceRadius: 0.05,
  inLightmap: true,
};
```

A page says what light is in it, and the surfaces that wear it leave that out of what the frame gives
them, so nothing is counted twice. Whatever has no page, a door that swings or somebody walking by, is
lit by the frame as before. `halfLight` holds the pages at half their size, which is a quarter of the
memory, for a phone.

## Lamps that go out

Light only adds up, so what is to flicker, fade or go out is graded into a file of its own and laid over the rest. The first of these is
`dark.json` and the second `lamps.json`; `lamps` is every lamp that has no `group`, and a group goes by its name:

```json
{ "strength": { "lamps": 0 } }
```

```json
{ "strength": { "sun": 0, "bounce": 0, "sky": 0, "glow": 0 } }
```

```sh
npx driftengine light level.drft --lights lights.json --grade dark.json -o public/level.drft
npx driftengine light level.drft --lights lights.json --grade lamps.json -o public/level.lamps.drft
```

```ts sample=snippets/baked-light.ts#lamps
/** One number for every lamp of the place, and for the light that is baked from them. */
export const lamps = { strength: 1 };

/** The level as it is with its lamps out, and the light of the lamps alone laid over it. */
export async function openWithLamps(renderer: RendererApi): Promise<DrftLoader> {
  const bytes = await (await fetch('/level.lamps.drft')).arrayBuffer();
  const level = new DrftLoader(renderer, {
    secondLight: { pages: readDrft(bytes).lightPages, by: lamps },
  });
  await level.load('/level.drft', { fit: 'none' });
  return level;
}

/** Somebody pulls the switch: they flicker, and are out. Called before each picture, with the seconds since. */
export function goOut(seconds: number): void {
  lamps.strength = seconds < 0.4 && Math.sin(seconds * 40) > 0 ? 0.6 : 0;
}
```

`strength` goes from 0 to 1 as it was baked, and over it if you like. The lamps' bounced light and their soft shadows go with
them, and a lacquered floor as well. It takes as much memory again, and a little more time where they are on. Two bakes fit on each
other when they are of the same level at the same density; one that does not is left out, and the console says which page it was.
Dim whatever lights those who walk by, a lamp with `inLightmap`, by the same number.

## Whoever walks there

A wall has a page and a person has none, and would be as bright in the cellar as at the door. So the
bake keeps the light at places in the air as well, over every floor, at the knees and at the head, a
metre and a half apart:

```ts sample=snippets/baked-light.ts#walker
let air: LightSampler | null = null;
const here = new Float32Array(27);

/** Each frame, before somebody at this place is drawn: the light that reaches them there. */
export function lightAt(renderer: RendererApi, level: DrftLoader, x: number, y: number, z: number) {
  if (air === null && level.lightSamples !== null) air = createLightSampler(level.lightSamples);
  if (air === null) return;
  air.at(x, y + 1, z, here);
  renderer.setAmbientSH(here);
}

/** And after them, for what is lit by the environment again. */
export const lightEverywhere = (renderer: RendererApi) => renderer.setAmbientSH(null);
```

`createLightSampler` answers with the nearest four of them, each by how near it is. It does not know
walls: where two rooms of very different light share a thin one, set the places closer with
`--samples 0.7`. In a shaft or on a stair, where there is no floor to go by, list them yourself in the lights:

```json
{ "samples": { "at": [[2, 1.6, 4], [2, 4.6, 4], [2, 7.6, 4]] } }
```

A level baked with `--samples none` keeps no light for anything that moves: a door, a person and a heap of sand that
slides are then lit by the frame alone, and are dark among lit walls.

## When something was moved

Light belongs to a wall as it stood when it was traced. `checkLight` says in the console which mesh was
moved since, and a command says it for a build:

```sh
npx driftengine light public/level.drft --check --lights lights.json
```

It ends with 1 where a wall is not where it was, and says so as well where the lights are other ones
than it was baked with.

## A large world, a kit, a polished floor

- **A world in cells.** Make each cell a file of its own ([large worlds](../worlds/large-worlds.md)). A page of light arrives
  ahead of the first mesh that wears it, so nothing is ever seen dark, and leaves with its cell when that is disposed.
- **A level built from a kit** keeps one piece for many places, and one piece has one place on a page. Say
  `"kits": "opened"` in the lights and each copy becomes a mesh with light of its own. The file grows by what the kit saved.
- **A clear coat** lies over the light: a lacquered floor shines in a baked room. A sheen, hair and skin have no page.
- **The GPU-driven pipeline** takes the same pages, all of one size: `lightPage` of its material, and `lightmapUvs`
  of its mesh with the region already in them. Glass wears none there.

## Light that was baked elsewhere

A model that comes with its light in a picture brings it along as it is made into a `.drft`:

```sh
npx driftengine bake hall.glb --lightmap-uv 1 --light hall-light.exr --light-times 0.318 -o hall.drft
```

`--lightmap-uv` is which of its coordinates lie on the picture. What a page holds here is what a white
surface gives back; a program that writes how much light arrives writes about three times that, which
is what `--light-times` is for. `--light-holds` says what is in it, so that the game leaves it out.

What a wall with a page cannot have beside it, and how to hand over pages from code of your own, is
under [baked lightmaps](../rendering/materials.md#baked-lightmaps).
