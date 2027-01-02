---
title: Water
description: One water for sea, lake, fountain and canal: waves the wind builds, Fresnel and planar reflections, caustics, and the view from below.
packages: ['@driftengine/core']
covers: ['Surfaces']
---

# Water

The sea, a lake, a fountain basin and a flooded corridor are the same water with different numbers:
every body gets the waves, the Fresnel reflection, the highlight, the fog and the mirror, and
differs only in how dense it is, how built-up its waves are and whether it has edges. The example
is the open sea beside a pier; switch the wind in the strip and watch the sea change.

<!-- run: water -->

## The sea

```ts sample=water/main.ts#sea
/** The sea: no bounds, so it is endless and follows the camera; dense, so it hides its floor. */
const sea = renderer.createWater();
const seaBody: WaterBody = {
  level: 0,
  deepColor: srgbColor(0.03, 0.07, 0.1),
  shallowColor: srgbColor(0.08, 0.16, 0.18),
  density: 0.95,
};
```

`createWater()` builds the surface: a grid that follows the camera and is snapped to whole cells, so
a fixed number of vertices covers an endless ocean without the surface sliding underfoot, with a
flat skirt carrying it to the horizon. The waves are Gerstner waves, so crests are sharp and troughs
broad. Its optional arguments are the cells per side of the wave-bearing sheet, its width in metres
(500) and how far the skirt reaches (4,000).

A `WaterBody` describes what is drawn:

- `level`, the resting height of the surface.
- `deepColor` and `shallowColor`.
- `density`, 0 to 1: how much of what lies beneath the water hides, looking straight down. A sea
  hides its floor; a fountain shows its tiles; 0 is glass. At a grazing angle every water surface is
  a mirror, which is Fresnel and not a property of the liquid.
- `visibility`, 0 to 1, fades the whole surface; 0 draws nothing.
- `mirror`, 0 to 1, how much it reflects regardless of angle. Zero is physics, right for the sea; a
  pool is looked into from above, where Fresnel alone reflects a few per cent, so it may cheat.
- `waveScale`, the waves as a multiple of what the wind builds: 1 for open sea, a fraction for a
  basin.
- `agitation`, 0 to 1, for water the weather cannot reach. Omitted, the body takes its state from
  the wind.

```ts sample=water/main.ts#frame
renderer.beginFrame(HORIZON);
/* The world again, mirrored across the water's plane, for the next water draw to sample. */
const mirrored = renderer.beginPlanarReflection(camera, seaBody.level, HORIZON);
if (mirrored !== null) {
  drawWorld(mirrored);
  renderer.endPlanarReflection();
}
drawWorld(camera);
renderer.drawWater(sea, camera, time, seaBody, env, wind.velocityX, wind.velocityZ);
renderer.drawCaustics(caustics, camera, time, env, wind.velocityX, wind.velocityZ);
renderer.endFrame();
```

`drawWater(water, camera, time, body, env, windX, windZ)` draws a body after the opaque scene and
after the sky, since its far edge fades into what is behind it. Pass the scene's one wind: wind
builds waves, it does not just push them, so a calm sea is nearly flat and a gale raises steep
crests that break into foam. `seaStateForWind(speed)` returns the same steepness and foam the
renderer uses, for anything in the game that needs to agree with what is drawn.

## Where it meets things

```ts sample=water/main.ts#edge
/** What it does where it meets the pier's legs and the shore. `{}` is the same: both are 1 unless said. */
const seaEdge: WaterEdge = { foam: 1, wet: 1, dries: 10 };
seaBody.edge = flag('edge', 'on') === 'on' ? seaEdge : undefined;
```

Without an `edge`, water is a sheet that cuts whatever stands in it along a straight line. With one
it does what water does there, and `{}` is all of it:

- **A film its waves run up things**, higher on the side a swell comes from, uneven along a wall, and
  let down more slowly than it rose.
- **Foam**, where the waves run onto a thing and where something moves through the water beside it:
  threads and patches that drift and dissolve, thick in a gale and almost none in a still pond.
  `foam` is how much, 0 to 2, against what the waves make.
- **A wetted band** above the line, dark and shining and drier the higher, which follows the waves.
  `wet` is how much, 0 to 1. At a low angle it mirrors the sky where the sky is what lies ahead, and
  where a wall does it stays dark.
- **What it has left stays wet and dries**: a wall between two waves is dark up to where the last crest
  stood, a shore as far as the last one ran, and a pool that is drained leaves its sides dark, driest
  at the top. `dries` is how long that takes, in seconds, 10 unless said. A falling level is followed by the
  body's own object, so hand `drawWater` the same one each frame.
- **Its reflection from its foot up**, where a wave off the mirror's own level showed a line of sky
  between a thing and its reflection.
- **A shallow edge that softens**: where the water is a hand deep its floor shows through it, so on a
  shore the sea ends in a film and not in a cut. `shallows` is how deep it has to be to have all of its
  colour, in metres, 0.15 unless said. With 2, a lake shows its bed a long way out and is as dark as
  ever in the middle, and one that is drained clears as it goes.

It holds for anything that writes depth, whoever drew it: a mesh, instances, terrain, a person. A
pane of glass and a splat capture write none and stay dry. The inside of a hull in `dry` is left
alone.

The engine reads where things are from the depth of the picture, so it needs `screenEffects`, takes
one copy of the depth in a frame that shows such water and no other, and knows nothing the picture
does not show: with `waterEdges: 'cheap'` a post has foam before it and none beside it, where
`'full'` looks round it. Water seen from under its surface, in a mirror or in a probe has no edge.

## Bounded bodies

```ts sample=snippets/water.ts#basin
/** A fountain basin: clear enough to see the tiles, a little mirror, and only a breath of wave. */
export const basin: WaterBody = {
  level: 0.6,
  deepColor: srgbColor(0.05, 0.12, 0.14),
  shallowColor: srgbColor(0.2, 0.32, 0.3),
  density: 0.25,
  mirror: 0.35,
  waveScale: 0.12,
  bounds: { centreX: 0, centreZ: 0, halfM: 2.5 },
};
```

`bounds` turns the endless sea into a rectangle of water exactly where it is put: a centre, and half
extents either as one `halfM` for a square or as `halfX` across and `halfZ` along.

```ts sample=snippets/water.ts#channel
/** A canal three metres across and forty long, running north-east. */
export const canal: WaterBody = {
  level: -0.4,
  deepColor: srgbColor(0.03, 0.06, 0.05),
  shallowColor: srgbColor(0.08, 0.14, 0.1),
  density: 0.8,
  waveScale: 0.3,
  bounds: { centreX: 20, centreZ: -10, halfX: 1.5, halfZ: 20, forwardX: 1, forwardZ: -1 },
};
```

`forwardX` and `forwardZ` turn the rectangle to point where a canal runs, given as a direction
because a channel usually arrives as one, from a road graph or a spline's tangent. A canal that bends
is one body per straight run.

```ts sample=snippets/water.ts#tank
/** A flooded corridor: the wind never reaches it, so it says how stirred it is itself. */
export const tank: WaterBody = {
  level: -1,
  deepColor: srgbColor(0.02, 0.03, 0.03),
  shallowColor: srgbColor(0.06, 0.08, 0.07),
  density: 0.9,
  agitation: 0.15,
  bounds: { centreX: 0, centreZ: 40, halfX: 2, halfZ: 12 },
};

/** The sea state the renderer would use for a wind, for gameplay that wants the same answer. */
export const choppy = seaStateForWind(8);
```

## Reflections

The example's frame opens with a planar reflection: `beginPlanarReflection(camera, level, clear)`
returns a camera mirrored across the water's plane, the scene is drawn again from it, and
`endPlanarReflection` finishes the target that the next water draw samples. Draw the same things in
both passes, with the water left out of its own reflection; a function that draws the world for a
given camera, like the example's `drawWorld`, keeps the two the same. It returns `null` when the
profile has no reflection target, so a scene skips the pass without a second branch.

The reflection is one plane, so it is exact for one water level. The target exists when the
`water` and `waterReflections` quality options are on, which they are by default, or when
`planarReflections` asks for it in a scene with no water; `waterReflectionScale` sets its size
against the frame, and `waterReflectionFilterTaps`, 1, 5 or 9, how much water blurs it. A wet road
can sample the same mirror, as [Wet surfaces](wet-surfaces.md) shows; other surfaces reflect probes,
in [Reflections](reflections.md).

## Caustics

```ts sample=water/main.ts#caustics
/** The underside of the deck, two centimetres below it, as a sheet the water lights from below. */
const caustics = renderer.createCaustics([
  {
    spans: [
      { x0: -3, z0: 2, x1: 3, z1: 2, y: 1.58 },
      { x0: -3, z0: -40, x1: 3, z1: -40, y: 1.58 },
    ],
    waterY: 0,
  },
]);
```

Light passing through waves gathers into a moving net on whatever is near the water: the floor of a
pool, the underside of a bridge or a jetty, a cave mouth. `createCaustics(sheets)` takes the lit
surfaces as sheets, each a row of cross-sections, and the `waterY` of the water lighting it. Place a
sheet a couple of centimetres off the surface it lights, on the side it is seen from, as the example
does under the deck. `drawCaustics(caustics, camera, time, env, windX, windZ, strength)` adds the
light after the opaque scene; it is computed from the same wave field as the surface, so the net
moves with the crests above it. It fades out within about a dozen metres of the water.

`createCaustics` returns `null` when the profile has water off or there are no sheets, and
`drawCaustics` accepts `null`, so a world without caustics needs no branch.

## Under the surface

```ts sample=water/main.ts#inside
/** The sea from inside, out of what the body says of itself. `?dive=2` puts the camera two metres under. */
const inside = createUnderLiquid();
const look = (eyeY: number): void => {
  /* A metre over its level a wave may still be over the eye. Whether one is, the renderer sees for itself. */
  env.underwater = eyeY < seaBody.level + 1 ? underLiquid(seaBody, env, inside) : null;
};
```

`env.underwater` is the water the camera is in or near, and null where it is far from any. Its `surfaceY` is the still level of
the body: the renderer sees which wave is over the camera, so a trough that passes leaves it in the air. `underLiquid(body, env, out)`
fills one from the body itself: its colours in the day's light, and a murk that goes by how much of its floor
it hides, so a clear sea shows a wall across a pool and tar shows nothing. Give it a murk per metre
of your own as its last argument: 0.03 is a clear sea, 0.3 a pond, 4 tar. Every field can be set by hand as well:

- **`color`, `surfaceColor`, `darkening`**: what distance goes to looking level and straight up, as much darker
  straight down, and how fast it gets darker with depth.
- **`fogDensity` and `fogMode`**: how thick it is. `exponential` takes the same share with every metre, so what is right
  before the eye is in the water too; `squared`, the default, leaves what is near clear.
- **`absorption`**: what a metre takes of red, green and blue. `[0.22, 0.045, 0.03]` is a sea in which red goes first.
- **`sunGlow`**: the light from above, where the water bends it to.
- **`window`**: the surface from below as water has it. The whole world above is in a round window overhead, bent
  by the waves, and outside it the water is mirrored. What stands over the water hides the sun in it.
- **`lens`**: the surface crosses the picture as a line while the camera goes under, clear air over it and water below it, in
  place of all of it at once.

A beam of light (`drawLightVolume`) fades in the water with distance once its options name the `env`. Draw beams, smoke
and sparks after the water: it is seen through and keeps nothing behind it from being drawn. Rain stops at
the surface: with `env.rain` it rings the water, which is seen from both sides, and none falls below it or under a roof.

## Oil, tar and other liquids

```ts sample=water/main.ts#liquid
/** The same sheet as another liquid: `?liquid=oil`, tar, petrol, mud, milk, blood, acid, lava or paint. */
const named = flag('liquid', 'water');
if (named === 'paint') Object.assign(seaBody, LIQUIDS.paint, paintOf([0.6, 0.02, 0.02]));
else if (named in LIQUIDS && named !== 'water')
  Object.assign(seaBody, LIQUIDS[named as LiquidName]);
```

`LIQUIDS` has whole bodies by name, each to be spread into one of yours: `{ level: 0.4, ...LIQUIDS.tar }`. What makes
them so is the body's `liquid`, and you can write one of your own:

| Field        | What it does                                                                                   |
| ------------ | ---------------------------------------------------------------------------------------------- |
| `index`      | How much it mirrors and bends: 1.333 water, 1.47 oil, 1.63 tar.                                |
| `thickness`  | How thick it runs, 0 to 1. Its waves are lower, slower and smoother, and it foams less.        |
| `film`       | A film of colours on it, as on petrol, 0 to 1.                                                 |
| `foam`       | The colour of its foam and splashes.                                                           |
| `stain`      | How much of itself it leaves on what it has touched, 0 to 1. Water only darkens; paint covers. |
| `stainColor` | The colour it leaves, where that is not its own: a dye, rust.                                  |
| `glow`       | Light of its own, as lava has.                                                                 |
| `crust`      | How much of it has set over the glow, in plates that drift, 0 to 1.                            |

It is a surface with waves and not a fluid: tar does not fold and mud does not heap. If you float something on a thick
one, ask `wavePointAt` at your time multiplied by `liquidPace(liquid)`, with the gain multiplied by `liquidHeight(liquid)`.

## Quality

| Option                      | Default | What it does                                                                    |
| --------------------------- | ------- | ------------------------------------------------------------------------------- |
| `water`                     | `true`  | Whether water is drawn at all. Off, every water and caustics call does nothing. |
| `waterResolution`           | 128     | Cells per side of the wave-bearing sheet.                                       |
| `waterReflections`          | `true`  | The planar reflection target, for water.                                        |
| `planarReflections`         | `false` | The same target in a scene without water.                                       |
| `waterReflectionScale`      | 1       | The reflection target's size against the frame.                                 |
| `waterReflectionFilterTaps` | 9       | Blur taps on the reflection: 1, 5 or 9.                                         |
| `waterEdges`                | `full`  | The edge of water that has one: `off`, `cheap` or `full`.                       |
| `underwaterAtmosphere`      | `true`  | The water column's own fog under the surface.                                   |
