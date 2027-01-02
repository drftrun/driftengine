---
title: Sky and atmosphere
description: A sky of real air that lights the world under it, or one you paint; a sun, moon and stars placed by a celestial clock for a real latitude and date.
packages: ['@driftengine/core']
areas: ['environment']
---

# Sky and atmosphere

The sky is drawn, not loaded: its colours, a sun, a moon with its phase, stars at night and clouds
carried by the wind. Where the sun and moon stand comes from a celestial clock. What the hours look
like comes from one of two places: the air, worked out as the Earth's is, or a palette you write. The
example runs a midsummer day at forty degrees north in ninety seconds from the air; `?look=palette`
runs the same day from a palette, and `?hour=19` starts either at dusk.

<!-- run: sky -->

## Drawing the sky

```ts sample=sky/main.ts#draw
renderer.beginFrame(sky.horizon);
renderer.bindMeshPass(camera, env);
renderer.drawMesh(setMesh, still.worldMatrix);
/* Last, so it fills only what the world left empty. */
renderer.drawSky(camera, sky, env);
renderer.endFrame();
```

`drawSky(camera, sky, env)` is the frame's last opaque draw and fills only the pixels the world left
empty. Its `SkyColors` say:

- `top`, `horizon` and `deep`: the zenith, the horizon, and the colour below the horizon.
- `sunDir` and `sunColor`: where the sun is and how bright its disc is. `sunAngularRadius`, in
  radians, is how large the disc looks, independent of how much light it gives.
- `moonDir`, `moonColor`, `moonAngularRadius` and `moonPhase`, 0 to 1 across the cycle: the moon is a
  shaded sphere lit from the side its phase says.
- `nightFactor`: how much of the night sky shows, which is the moon and the stars. `stars` says [how the
  stars are](#the-stars).
- `cloudOffsetX` and `cloudOffsetZ`: how far the cloud layer has drifted, in metres. Accumulate the
  same wind the smoke and the grass answer to, so the biggest moving thing in the frame agrees with
  the smallest. `clouds`, 0 to 1, is how much of that layer is drawn; 0 is a clear sky, or one with
  [clouds that have a body](clouds.md).
- `air`: draw the sky from [real air](#a-sky-of-real-air) instead of from `top`, `horizon`, `deep` and
  `sunColor`.

Without `air`, the sunset band is driven by the sun's elevation alone. It is strongest as the sun touches the
horizon and gone once the sun is well up or well down, so a sun pointing straight down, which is how
a world says it has no sun, gives no sunset. The sun and moon fade out below the horizon. The sky is
fogged by the same atmosphere as the world, so a distant hill and the horizon behind it agree.

## The stars

```ts sample=sky/main.ts#stars
/** A night far from any town. The sky's pole is forty degrees up in the north, which is -z here. */
const stars: SkyStars = {
  amount: flagNumber('stars', 1.5),
  twinkle: flagNumber('twinkle', 0.6),
  milkyWay: flagNumber('milkyway', 0.6),
  pole: [
    0,
    Math.sin((SITE.latitudeDeg * Math.PI) / 180),
    -Math.cos((SITE.latitudeDeg * Math.PI) / 180),
  ],
};

/** They twinkle by the seconds that pass and go round with the hour, the way the sun does. */
function turnStars(seconds: number, hour: number): void {
  stars.clock = seconds;
  stars.turn = (-hour * Math.PI) / 12;
}
```

Left alone, a night has the stars an eye sees on a clear one: some six thousand over the whole sky, a few
of them bright and most of them faint, each a point one or two pixels wide at any resolution. `stars` of
`SkyColors` changes them, from one frame to the next if you like:

- `amount` and `brightness`: 1 each where left out. 0 of either is a sky without stars, and a city has a
  quarter of them. `brightness` is theirs alone, where `nightFactor` takes the moon with it.
- `size`: 1 is a point. Above 2 they are drawn, which suits a painted sky.
- `twinkle`, 0 to 1, and `clock`, in seconds: each star fades and comes back in its own time, more so low
  over the horizon. At 1 it all but goes out. Without a `clock` they stand still, as they do above the
  air of a world that has none.
- `turn` and `pole`: how far the sky has gone round, and about what. A whole turn a day, given by the same
  hour as the sun, keeps the two together.
- `milkyWay`: how much of its band is seen. None where left out; 1 is a night in a desert.

They are strewn and not charted: no constellation is among them. A game made of files has the same in its
world's settings, as `stars`, `starLight`, `starTwinkle` and `milkyWay`, and its sky turns by its hour.

A sky does not know the weather. Where you draw clouds or rain of your own over the night, set `amount` to 0 for as
long as they hide it.

## A sky of real air

```ts sample=sky/main.ts#air
/** What the Earth's air does to light, for every height of the sun: a tenth of a second, once. */
const MOON: Vec3 = [0.3, 0.32, 0.36];
const moonlight: Vec3 = [0, 0, 0];
const air: SkyAir = {
  table: buildAirTable({ altitude: 120 }),
  sunlight: [4, 4, 4],
  moonlight,
  starlight: [0.007, 0.009, 0.016],
};
const skylight = createSkylight();
```

A clear sky is blue, and a setting sun is not, for one reason: air scatters blue light far more than
red. `buildAirTable` works that out once, for every height of the sun, from what the Earth's air is
made of: molecules, haze and ozone, with light scattered any number of times and the ground's share of
it. Nothing is worked out again as the sun moves. It costs about a tenth of a second on a desktop and
several times that on a phone, so do it while the game loads, or in a worker with `airTableInWorker`
from `@driftengine/core/skyWorkers`.

The sunset, the pink band opposite it, the shadow of the Earth climbing after it and the blue of a
moonlit night are not effects to switch on. They are what the arithmetic gives.

```ts sample=sky/main.ts#real
const full = moonIllumination(celestial.moonPhase);
for (let c = 0; c < 3; c += 1) moonlight[c] = (MOON[c] as number) * full;
resolveSkylight(air, celestial.sunDir, celestial.moonDir, skylight);

/* Whichever body gives more light casts the shadows: the moon takes over once the sun has set. */
const bySun = skylight.sunColor[1] >= skylight.moonColor[1];
env.directionalDir = bySun ? celestial.sunDir : celestial.moonDir;
env.directionalColor = bySun ? skylight.sunColor : skylight.moonColor;
env.ambient = skylight.ambient;
env.ambientGround = skylight.ambientGround;
env.fogColor = skylight.fogColor;
env.fogDensity = 0.0012;
/* The haze glows toward the sun, at dusk as well, when it is no longer what lights the ground. */
env.fogSunGlow = { color: skylight.fogGlow, exponent: 8, direction: celestial.sunDir };
env.shadowStrength = 1;

sky.air = air;
sky.top = skylight.skyTop;
sky.horizon = skylight.skyHorizon;
sky.deep = skylight.skyDeep;

/* An eye opens as the light goes, and not all the way: a night stays darker than a day. */
const settled = Math.min(0.45 / Math.max(skylight.level, 1e-4) ** 0.75, 5);
exposure = easeExposure(exposure, settled, time - shownAt, 1.5);
/* Stars and the moon are as bright as the exposure makes them, which here is many times over. */
sky.nightFactor = celestial.nightFactor / Math.max(exposure, 1);
```

`resolveSkylight(air, sunDir, moonDir, out)` is the light of the moment, and allocates nothing:

- `sunColor` and `moonColor`, what is left of each when it reaches the ground. Black once it has set.
- `ambient` and `ambientGround`, what the sky lays on a surface facing up, and the ground on one facing
  down.
- `skyTop`, `skyHorizon` and `skyDeep`, for `SkyColors`, which other things in a scene read too.
- `fogColor` and `fogGlow`, what far things fade to, and how much brighter that is toward the sun.
- `cloudSun` and `cloudMoon`, what reaches a cloud three kilometres up, where the sun sets later than it
  does below.
- `level`, how much light there is on level ground. Daylight is ten thousand times dusk, so let the
  exposure follow it, as the example does.

Give `sunlight`, `moonlight` and `starlight` in the units of `directionalColor` and `ambient`. Stars and
the moon's disc are drawn by `nightFactor` and not by the air, so divide it by an exposure that rises
at night or they burn out.

`buildAirTable` takes what the air is like:

| Option        | What it is                                                                   | Unless stated |
| ------------- | ---------------------------------------------------------------------------- | ------------- |
| `altitude`    | How far above the sea the sky is seen from, in metres                        | 200           |
| `haze`        | Dust and moisture: 0 none, 1 a clear day, 4 a hazy one                       | 1             |
| `hazeForward` | How much of what haze scatters goes on the way it was going: the sun's glare | 0.8           |
| `ozone`       | 1 for the Earth's. Without it, dusk turns yellow overhead                    | 1             |
| `scatter`     | How strongly clean air scatters red, green and blue, per kilometre           | the Earth's   |
| `ground`      | What the ground gives back of the light on it, which lights the sky below    | 0.3 of each   |
| `radius`      | The planet's, in kilometres                                                  | 6360          |

A table is for one height above the sea: it is a sky from the ground or from a low flight, and not a
planet seen from space. `skyRadiance(air, direction, sunDir, moonDir, out)` is the sky's colour in any
one direction, for anything of yours that reflects it.

## The celestial clock

```ts sample=sky/main.ts#clock
/** A site names where the sky is: forty degrees north, on the meridian, keeping UTC. */
const SITE = { latitudeDeg: 40, longitudeDeg: 0, utcOffsetHours: 0 };
/** Midsummer, and a day that lasts ninety seconds, starting before sunrise or at `?hour=`. */
const MIDSUMMER = Date.UTC(2026, 5, 21);
const DAY_SECONDS = 90;
const START_HOUR = flagNumber('hour', 3.5);
/** Where the world's north points, as an angle in the xz plane from +x toward +z: here, -z. */
const NORTH = -Math.PI / 2;

const celestial = createCelestialState();

function hourAt(seconds: number): number {
  return (START_HOUR + (seconds / DAY_SECONDS) * 24) % 24;
}
```

`celestialStateAt(whenMs, north, out, site)` writes the sun's and the moon's directions, the
`dayFactor` and `nightFactor`, each 0 to 1 and smooth across twilight, and the `moonPhase`. `north`
is where the world's north points, as an angle in the xz plane from +x toward +z.

With a `CelestialSite`, the sun is placed by the standard solar-position arithmetic: a declination
from the day of the year, an hour angle from the clock, and an altitude and azimuth from those and
`latitudeDeg`. Naming `longitudeDeg` or `utcOffsetHours` makes `whenMs` a UTC instant and derives
the site's own hour from it, so every machine draws the same sky for the same arguments.
`dayOfYear` overrides the date for a world on a calendar of its own, and `obliquityDeg` changes the
planet's tilt.

Without a site, the sun swings through a fixed arc that peaks at 66 degrees every day, and the hour
is read through the host machine's time zone. Worlds tuned against that arc keep it.

The clock is presentation. Derive `whenMs` from your game's own time, as the example does, and keep
it out of anything the simulation decides; see [Determinism](../concepts/determinism.md).
`moonIllumination(phase)` is the lit fraction of the moon, for scaling moonlight.

## A daylight palette

For a day that should look as you want it and not as it would:

```ts sample=sky/main.ts#palette
/** The day's light, keyed by how much day there is: night, the warm edge of dusk, and noon. */
const palette = createDaylightPalette([
  {
    at: 0,
    sunColor: [0, 0, 0],
    moonColor: [0.16, 0.2, 0.3],
    skyTop: srgbColor(0.004, 0.006, 0.016),
    skyHorizon: srgbColor(0.02, 0.03, 0.06),
    skyDeep: srgbColor(0.01, 0.012, 0.02),
    ambient: [0.02, 0.025, 0.04],
    ambientGround: [0.01, 0.01, 0.014],
    fogColor: [0.02, 0.025, 0.04],
    fogDensity: 0.01,
    shadowStrength: 0.5,
    emissiveGain: 2,
    exposure: 2.4,
  },
  {
    at: 0.35,
    sunColor: [1.6, 0.8, 0.4],
    moonColor: [0, 0, 0],
    skyTop: srgbColor(0.12, 0.16, 0.32),
    skyHorizon: srgbColor(0.9, 0.5, 0.3),
    skyDeep: srgbColor(0.2, 0.15, 0.15),
    ambient: [0.18, 0.16, 0.2],
    ambientGround: [0.08, 0.06, 0.05],
    fogColor: [0.5, 0.36, 0.3],
    fogDensity: 0.008,
    shadowStrength: 0.7,
    emissiveGain: 1,
    exposure: 1.4,
  },
  {
    at: 1,
    sunColor: [2, 1.9, 1.7],
    moonColor: [0, 0, 0],
    skyTop: srgbColor(0.18, 0.36, 0.78),
    skyHorizon: srgbColor(0.62, 0.74, 0.9),
    skyDeep: srgbColor(0.3, 0.34, 0.4),
    ambient: [0.3, 0.36, 0.48],
    ambientGround: [0.14, 0.12, 0.1],
    fogColor: [0.6, 0.7, 0.85],
    fogDensity: 0.005,
    shadowStrength: 0.9,
    emissiveGain: 0,
    exposure: 1,
  },
]);
const light = createDaylightState();
```

A day's lighting is data: sun and moon colours, the three sky colours, the hemispheric ambient, fog
colour and density, shadow strength, emissive gain and exposure, at points along any number you
choose. The example keys it by `dayFactor`; a courtyard might key it by the sun's elevation in
degrees, or a game by the hour. `resolveDaylight(at, palette, out)` blends the two nearest keys,
linearly for colours and in stops for exposure, and allocates nothing.

```ts sample=sky/main.ts#written
resolveDaylight(celestial.dayFactor, palette, light);

/* Whichever body is up lights the world; the sky draws both and hides what has set. */
env.directionalDir = celestial.dayFactor > 0.5 ? celestial.sunDir : celestial.moonDir;
const moonlight = moonIllumination(celestial.moonPhase);
for (let c = 0; c < 3; c += 1)
  env.directionalColor[c] = light.sunColor[c] + light.moonColor[c] * moonlight;
env.ambient = light.ambient;
env.ambientGround = light.ambientGround;
env.fogColor = light.fogColor;
env.fogDensity = light.fogDensity;
env.shadowStrength = light.shadowStrength;
env.emissiveGain = light.emissiveGain;

sky.top = light.skyTop;
sky.horizon = light.skyHorizon;
sky.deep = light.skyDeep;
sky.nightFactor = celestial.nightFactor;
exposure = easeExposure(exposure, light.exposure, time - shownAt, 1.5);
```

Every frame the example asks the clock, resolves the palette, and copies the answer into the
environment and the sky. Whichever body is up is the directional light, and its shadow follows it.
Its parts have the names `resolveSkylight` gives its own, so a scene can change from one to the other.
Lamps come on with `nightFactor`, on a steeper curve so they are off all afternoon.

## Exposure through the day

Noon and midnight differ by more than a screen can show, so the exposure moves with the light.
`easeExposure(current, target, dt, halfLife)` moves toward the palette's exposure in stops, with the
half-life you choose, and `renderer.setOutputExposure` applies it. Easing it, instead of setting it,
is what reads as an eye adapting. Exposure needs `outputTransform: 'aces'`; see
[Colour and motion](colour-and-motion.md).

## Lighting from the sky

The sky colours the picture, and the hemispheric ambient lights the world. For reflections of the
sky, and for lighting from a photographed sky loaded from an HDR image, see
[Reflections](reflections.md).
