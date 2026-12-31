---
title: Clouds
description: Clouds with a body to stand under, fly through and look down on, by height and cover or put by hand, lit by the sky and shading the ground.
packages: ['@driftengine/core']
---

# Clouds

The sky draws a thin layer of cloud of its own, which is all that many games need. `Clouds` is for a sky
somebody looks at for long, or flies through: every cloud has an inside, stands at a height in metres,
is lit by the sun from whichever side it is on, and throws a shadow on the others and on the ground.

The example has four skies, three hours and three places to see them from; switch them in the strip.

<!-- run: clouds -->

## Making them

```ts sample=clouds/main.ts#make
/* Both are a few hundred milliseconds of arithmetic, so both are worked out while the page draws. */
const start = matchMedia('(pointer: coarse)').matches ? 1 : CLOUD_LEVELS.length - 1;
const clouds = new Clouds(renderer, { noise: cloudNoiseInWorker(), ...CLOUD_LEVELS[start] });
/* They cost more than all else in a sky, so they are what is given up where a machine does not hold them. */
const levels = new LevelGovernor({
  levels: CLOUD_LEVELS.length,
  start,
  apply: (level) => clouds.tune(CLOUD_LEVELS[level] ?? {}),
});
const air: SkyAir = {
  table: await airTableInWorker({ altitude: 400 }),
  sunlight: [4, 4, 4],
  starlight: [0.006, 0.008, 0.014],
};
```

They are carved from noise, which is a third of a second of arithmetic on a desktop and several times
that on a phone, the same every time. `cloudNoiseInWorker` works it out away from the frame, and the
clouds appear when it is there. Without a worker, `buildCloudNoise()` answers on the spot. The light
comes from [a sky of real air](sky-and-atmosphere.md#a-sky-of-real-air), whose table the same module
builds in a worker too.

`new Clouds(renderer, options)` takes:

- `noise`, what either of those gives.
- `resolution`, how large their own picture is beside the frame, each way. 0.5 unless stated. A cloud
  has little in it finer than that; 0.25 suits a phone.
- `fineness`, how closely each line of sight is followed. 1 unless stated; 0.5 is about twice as fast.
- `shadows`, whether they shade the world. They always shade each other.
- `shadowReach`, how far about the camera that shadow goes, in metres. 20,000 unless stated.

They cost more than anything else in a sky, so they are the first thing to give up on a machine that does not keep up.
`clouds.tune({ resolution, fineness })` changes both while the game runs, and `CLOUD_LEVELS` has four pairs of them, the
lightest first. The sample above begins at the second on a phone, which holds sixty pictures a second there where the last
of them held twenty, and lets a `LevelGovernor` go down from where it began when frames run long.

## What the sky holds

```ts sample=clouds/main.ts#skies
/** What each sky holds: layers by their heights in metres and how much they cover, and one storm. */
const SKIES: Record<string, CloudCover> = {
  fair: { layers: [{ base: 1100, top: 2500, cover: 0.3 }] },
  broken: {
    layers: [
      { base: 900, top: 2000, cover: 0.35, size: 0.75 },
      { base: 3200, top: 3800, cover: 0.55, kind: 'sheet' },
    ],
  },
  closed: { layers: [{ base: 700, top: 1900, cover: 1, kind: 'sheet' }], visibility: 25_000 },
  storm: {
    layers: [{ base: 1000, top: 2400, cover: 0.25 }],
    masses: [{ x: 6000, z: -24_000, radius: 5000, base: 1000, top: 11_000, spread: 11_000 }],
    lean: [0.9, 0.4],
  },
};
```

`clouds.set(cover)` says what there is, and is for when the weather changes rather than for each frame.
A sky has up to two `layers`:

- `base` and `top`, in metres: the flat foot of a layer, and the highest any of it grows.
- `cover`, how much of the sky it hides seen from straight above, 0 to 1. What you ask is what is drawn,
  to within a few hundredths.
- `kind`: `'heaps'`, each on its own and domed, or a `'sheet'` parted into cells.
- `density` and `size`, 1 unless stated: how much light it lets through, and how large its billows are.

`masses` are clouds you put where you want them, a storm over a ridge or a landmark to fly toward: a
place, a `radius`, a `base` and a `top`, and a `spread` for the head of ice a thunderhead has, which
goes the way `lean` points. `visibility` is how far one sees before the air hides two thirds of a cloud.
Further ones fade into whatever the sky is behind them.

## Each frame

```ts sample=clouds/main.ts#frame
clouds.update(camera, weather);
renderer.beginFrame(sky.horizon);
renderer.bindMeshPass(camera, env);
renderer.drawMesh(hills, still.worldMatrix);
renderer.drawSky(camera, sky, env);
/* After the sky, and before particles, water and glass. */
clouds.draw();
renderer.endFrame();
```

`update(camera, frame)` comes before `beginFrame`, with the camera where this frame has it, because that
is when their picture is made. `draw()` comes after `drawSky` and before particles, water and glass. The
`frame` it takes is an object you keep and rewrite:

- `sunDir` and `sun`: where their light comes from and what it is up there. `Skylight.cloudSun`, since
  the sun reaches a cloud after it has set below. At night, the moon's.
- `sky` and `ground`: what lights them from above and below, `ambient` and `ambientGround`.
- `driftX` and `driftZ`: how far the wind has carried them, in metres. Accumulate the wind everything
  else answers to. A world that [moves its origin](../worlds/large-worlds.md) takes the same distance
  off these.
- `time`: seconds, by which they billow. Hold it and they hold still, so a replay shows the same sky.

Set `SkyColors.clouds` to 0, or the sky's own thin layer is drawn as well.

## What they cost, and what they leave out

On a desktop GPU of 2025, a fair sky at 1920 by 1080 is about a millisecond, and one with a storm in it
two. It depends on how much sky there is and hardly at all on how much cloud. Half of it is the frame's
depth being copied, which lets a tower stand half in a cloud.

Their shadow darkens the finished picture by how much of the light there was the sun's, so a lamp under
a cloud dims a little with the ground it stands on. It needs the frame's depth, which a renderer made
with `screenEffects: false` does not keep; there they draw without it. The sun a degree or two over the
horizon throws no shadow of theirs on the ground at all. They are not in a mirror or a reflection probe:
for those, the sky's thin layer is the one to leave on.
