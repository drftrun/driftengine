---
title: Fog and weather
description: Height fog and linear fog, one wind for the scene, rain, snow and hail that stop under roofs, wet and white ground, lightning, and debris in a storm.
packages: ['@driftengine/core', '@driftengine/script']
plain: ['Weather', 'Sky']
---

# Fog and weather

Weather is several effects that must agree with each other: fog thick enough to hide the far end of
the street, rain leaning the way the smoke leans, clouds drifting the same way, the ground wet where
it rains. The example runs one street through four weathers; switch them in the strip.

<!-- run: weather -->

## The weather, in DriftScript

The example's weather is a DriftScript module, and the page draws what it says. The kinds of sky are
an enum, `Sky`, and a `match` for each quantity names what each kind does to the fog, the gloom, what
falls and the wind, so a fifth sky does not compile until it has its numbers:

```drs sample=weather/weather.drs#kinds
// Each quantity, for each kind of sky. A sky added to `Sky` stops these compiling until it has its
// own numbers.
fn fogFor(kind: Sky) -> f32 {
    return match kind {
        Clear => 0.003
        Rain => 0.012
        Storm => 0.014
        Snow => 0.016
    }
}

fn gloomFor(kind: Sky) -> f32 {
    return match kind {
        Clear => 0
        Rain => 0.3
        Storm => 1
        Snow => 0.2
    }
}

fn fallFor(kind: Sky) -> f32 {
    return match kind {
        Clear => 0
        Rain => 0.6
        Storm => 1
        Snow => 0.8
    }
}

fn windFor(kind: Sky) -> f32 {
    return match kind {
        Clear => 3
        Rain => 3
        Storm => 9
        Snow => 1
    }
}
```

and once a frame `advance` eases every quantity toward what the switch asked for, so a storm rolls
in over a few seconds instead of switching on, and the road takes a minute to dry after the rain. It
also decides when lightning strikes, with a gap drawn from `drift/random` by the number of strikes so
far, so a replay strikes at the same moments.

```drs sample=weather/weather.drs#advance
// One frame of weather. Answers whether lightning strikes on this one.
fn advance(sky: mut Weather, dt: f32) -> bool {
    sky.fog = toward(sky.fog, fogFor(sky.kind), 0.004, dt)
    sky.gloom = toward(sky.gloom, gloomFor(sky.kind), 0.3, dt)
    sky.wind = toward(sky.wind, windFor(sky.kind), 2, dt)
    // Rain ends before snow begins, and the other way round.
    if sky.fall > 0 && sky.snowing != (sky.kind == Sky.Snow) {
        sky.fall = toward(sky.fall, 0, 0.6, dt)
    } else {
        sky.snowing = sky.kind == Sky.Snow
        sky.fall = toward(sky.fall, fallFor(sky.kind), 0.4, dt)
    }
    // Snow covers the road in half a minute, and thaws as slowly.
    if sky.snowing && sky.fall > 0.05 {
        sky.snow = toward(sky.snow, 0.9, 0.04, dt)
    } else {
        sky.snow = toward(sky.snow, 0, 0.03, dt)
    }
    // It gets wet in seconds and dries over a minute.
    if sky.fall > 0.05 && !sky.snowing {
        sky.wetness = toward(sky.wetness, 1, 0.3, dt)
    } else {
        sky.wetness = toward(sky.wetness, 0, 0.02, dt)
    }
    sky.flash = math.max(sky.flash - dt * 4, 0)

    if sky.kind != Sky.Storm {
        return false
    }
    sky.nextStrike = sky.nextStrike - dt
    if sky.nextStrike > 0 {
        return false
    }
    // The gap to the next one comes from how many there have been, so a replay strikes alike.
    sky.strikes = sky.strikes + 1
    sky.nextStrike = random.range(sky.strikes, 2, 7)
    sky.flash = 1
    return true
}
```

The page holds the `Weather` record, writes the switch into `kind`, and turns the record into fog,
wetness, wind, rain and bolts. Under `npm run examples`, an edit to `weather.drs` is patched into
the running page and the sky carries on from where it was; the rest of this chapter is what the page
does with the numbers.

## Fog

```ts sample=weather/main.ts#fog
/** Dense near the ground and thinning with height; or a clear near field and a wall of grey. */
const env = createEnvironment({
  directionalDir: [-0.3, 0.35, -0.6],
  directionalColor: [0.5, 0.48, 0.52],
  ambient: [0.16, 0.18, 0.22],
  ambientGround: [0.06, 0.06, 0.07],
  fogColor: [0.24, 0.26, 0.3],
  fogDensity: 0.003,
  fogHeightFalloff: 0.08,
  fogBaseY: 0,
  fogMode: flag('fog', 'exponential') === 'linear' ? 'linear' : 'exponential',
  fogNear: 12,
  fogFar: 110,
  wetness: 0,
  nightFactor: 1,
  emissiveGain: 1.2,
});
```

Fog is part of the environment, and everything drawn with that environment is fogged by it: meshes,
the sky, lines, plumes, bolts and particles. A translucent draw can opt out with `fog: false`.

- `fogDensity` is extinction per metre where the fog is thickest, at height `fogBaseY`. Small numbers
  go a long way: the example uses 0.003 for a clear evening, 0.012 for rain and 0.014 for a storm.
- `fogHeightFalloff` thins it with height: at `y` the density is `fogDensity` times
  `exp(-(y - fogBaseY) · fogHeightFalloff)`. Zero is a uniform medium, right for a room; a value
  like 0.05 makes a valley hazy and the view from the ridge clear.
- `fogColor` is what distant things fade to. Match it to the sky's horizon, or the horizon line
  shows.
- `fogStart` is how far along the view ray the haze begins, in metres; it is 0, at the camera,
  unless set. Nearer than that the air is perfectly clear, and beyond it the haze is the same
  extinction, integrated from that point on. A faint, bright fog starting ten metres out hazes a
  far crowd and leaves the figures in front of the camera sharp, where the same fog from the eye
  would veil the whole frame. It does nothing in `'linear'` mode, which has `fogNear`.
- `fogLayer2` is a second layer of haze, `{ density, heightFalloff, baseY }`, summed with the first
  along every ray: a ground mist under a high summer haze, each thinning at its own rate.
- `fogMaxOpacity`, 0 to 1, is the most of a surface the haze may hide. Below 1 a skyline keeps that
  much of itself however much air lies in front of it.
- `fogCutoff` is a distance past which the haze hides nothing at all, the sky included: for a sky or
  a backdrop that brings its own haze painted in.
- `fogSunGlow` is the sun's light the haze scatters toward the eye, `{ color, exponent, start }`:
  `color` looking straight at the sun through haze that hides everything, falling off as the
  cosine of the angle from the sun to the power `exponent`, and beginning `start` metres past
  where the haze begins. It follows `directionalDir` unless given a `direction` of its own, and it
  is added on top of the fog rather than mixed in, so a far ridge seen into a low sun burns gold.

The densities and falloffs are in natural units: what survives a stretch of haze is
`exp(-density · metres)`. A haze authored in base two, its surviving light `2^(-∫ρ)` and its
density falling as `2^(-f · Δy)`, is `density: ρ · (ln 2)²` and `heightFalloff: f · ln 2` here.

`fogMode: 'linear'` is a different look: nothing at all nearer than `fogNear`, the fog colour
completely at `fogFar`, and a straight ramp between. It cannot be had from the exponential curve at
any density.

Fog darkens what is behind it, and with `fogSunGlow` it glows toward the sun; it does not know
where the sun's shadows fall. For air that scatters light through those shadows, shafts through a
window and a lamp's glow cut by what stands in front of it, see
[Light in the air](light-in-the-air.md).

## Under water

`env.underwater` gives the water column its own atmosphere: `surfaceY`, the `color` light converges
toward under the surface, a `fogDensity` for the water, and a `transitionDepth` over which the camera
crosses smoothly from one to the other. Below the surface the sky is replaced by the water's colour.
It can say much more than that, and `underLiquid` fills all of it from the water you draw: see
[Under the surface](water.md#under-the-surface).
The `underwaterAtmosphere` quality option, on by default, allows it. [Water](water.md) covers the
surface itself.

## One wind

```ts sample=weather/main.ts#wind
/** One wind for everything. It gusts and wanders, and repeats exactly every forty seconds. */
const profile: WindProfile = {
  directionX: 1,
  directionZ: 0.3,
  baseSpeed: 3,
  gustSpeed: 1.5,
  directionWander: 0.3,
  cycleSeconds: 40,
  phase: 0,
};
const wind = createWindField();
```

A `WindProfile` describes a wind: a prevailing direction, a base speed, gusts on top of it, how far
the direction wanders, and a cycle after which the whole signal repeats exactly. `sampleWind(profile,
time, out)` gives the velocity at a moment. `advanceWindField(field, profile, time, dt, driftScale)`
does the same and also accumulates `driftX` and `driftZ`, the distance the wind has carried
something, which is what clouds and dust need: a wandering direction multiplied by an absolute time
would jump them whenever the direction moved.

Sample it once a frame and pass the same field to everything that moves in it: the rain's
`update`, the plumes' `windX` and `windZ`, the grass in `drawScatter`, the sky's cloud offset, a light
volume's `driftM`, and the debris below. A system that samples its own wind is a second wind.

## Rain, snow and hail

```ts sample=weather/main.ts#rain
/** What falls round the viewer: rain, and snow once the sky says so. The card places every drop. */
const falling = new Precipitation({ kind: 'rain' });
/** What keeps it off: whatever casts a shadow keeps out rain. */
const roofs: ShadowCasters = (sink) => sink.mesh(streetMesh, IDENTITY);
```

`Precipitation` is what falls around the viewer. It has a `kind`, `'rain'`, `'snow'` or `'hail'`, and a
look for each that can be changed while it falls. The card places every drop itself, from its number and how
long it has been falling, so forty thousand flakes cost the processor nothing and need no buffer of
their own.

Once a frame, `update(dt, x, y, z, windX, windZ)` moves it on around the viewer, and
`renderer.drawPrecipitation(falling, camera, env)` draws it after everything solid. Drops are lit by the
scene: the sky and the sun, the lamps they pass, and a lamp behind them most of all, which is why rain
shows best in front of a street light.

`setAmount(0..1)` is how hard it falls. `set({ … })` changes anything else, and what is left out stays:

- `count` and `sizeM` are how many there are and how far across the middle one is. Others are up to half
  as large again, or smaller, and the large ones fall faster.
- `speedMps` is how fast it comes down: 9 for rain, 3 for drizzle, 1 for snow, 14 for hail.
- `shutterSec` is how long a streak is. 0.01 freezes a drop to a dash and 0.06 makes a curtain of it.
- `opacity`, `colour` and `shine` are how solid it is, a tint, and how much of a light behind a drop comes
  through it.
- `swayM` and `swayHz` are how far a flake goes from side to side and how often.
- `radiusM`, `heightM` and `clearM` are how far away it is drawn, how far above and below the eye, and how
  near one has to be to be left out as a blur across the lens.
- `splashes`, `splashSizeM` and `splashRadiusM` are the splashes where it lands.

`PRECIPITATION` holds what each kind is unless told otherwise, to start from. Setting `kind` takes that
kind's own numbers for everything not named beside it. Change it while nothing falls, as the example
does, or the drops in the air turn into flakes on the spot.

The places come from hashes of a drop's number, with no clock and no random number, so the same viewer at
the same moment sees the same rain. `seed` gives another.

### Under a roof

```ts sample=weather/main.ts#shelter
/* With the shadows, before the frame. It draws when it is due, a few times in ten seconds. */
falling.shelter(renderer, roofs);
```

`shelter(renderer, casters)` looks at the scene from where the rain comes, wind and all, and keeps what is
nearest. A drop with something over it is not drawn, splashes land where the rain does, and the ground
under an awning stays dry and bare. It takes the same casters as a [shadow](shadows.md), belongs with the
shadow passes, before `beginFrame`, and draws only when it is due: when the viewer has moved, the wind has
turned, or a moment has passed. Call it every frame.

Without it, `ground` and `groundY` say where things land: a surface that answers a height and a ceiling, or
one level for everything.

### The older field

`RainField` with `drawLines` still works, and draws the same rain. `count`, `radiusM`, `heightM`, `speedMps`,
`streakSec` and `ground` mean what they did, `segments.count` lowered after `update` still thins it, and `kind` is
new. A program that keeps it has the new look without changing a line. What it cannot do is give the
ground its shelter.

## What it leaves on the ground

```ts sample=weather/main.ts#frame
/* The script moves the weather on, and says whether lightning strikes this frame. */
const strikes = exported<Advance>(weather, 'advance')(sky, dt);
env.fogDensity = sky.fog;
env.wetness = sky.wetness;
/* Rings on the wet road, water in its hollows, and snow on whatever faces up. */
env.rain = sky.snowing ? 0 : sky.fall;
env.puddles = 0.35;
env.snow = sky.snow;
env.surfaceTime = time;
env.fogFar = 110 - sky.gloom * 40;
for (let c = 0; c < 3; c += 1) {
  env.fogColor[c] = CLEAR_FOG[c] + (STORM_FOG[c] - CLEAR_FOG[c]) * sky.gloom;
  env.ambient[c] = ambient[c] + sky.flash * 0.9;
}
wet.reflectionStrength = 0.7 * sky.wetness;

profile.baseSpeed = sky.wind;
profile.gustSpeed = sky.wind * 0.45;
advanceWindField(wind, profile, time, dt, 1);
heavens.cloudOffsetX = wind.driftX;
heavens.cloudOffsetZ = wind.driftZ;
if (falling.kind !== (sky.snowing ? 'snow' : 'rain'))
  falling.set({ kind: sky.snowing ? 'snow' : 'rain' });
falling.setAmount(sky.fall);
falling.update(dt, x, y, z, wind.velocityX, wind.velocityZ);

if (strikes) {
  const n = sky.strikes;
  const bx = (hashToUnit(n) - 0.5) * 12;
  const bz = z - 45 - hashToUnit(n + 99) * 20;
  bolts.strike(bx, 70, bz, bx + (hashToUnit(n + 7) - 0.5) * 20, 0, bz, n);
}
bolts.update(dt);
```

The weather on surfaces is part of the environment, so it reaches everything drawn with it:

- `wetness`, 0 to 1, darkens and polishes whatever faces up.
- `rain`, 0 to 1, is rings and ripples on what is wet, and water running down walls.
- `puddles`, 0 to 1, is how much of level ground holds standing water once it is wet: the hollows fill
  first, and mirror the sky.
- `snow`, 0 to 1, is how much lies. It begins in patches, closes, and rounds the ground under it. It
  settles on what faces up, not on a wall, and on grass as well as stone.
- `surfaceTime` moves the rings, in seconds.

They are dials, so a scene decides how fast it gets wet and how slowly it dries. Where
`shelter` has looked, none of it happens under a roof.

A material's `weathered`, 0 to 1, is how much of all this it takes. It is 1 unless said. Give people, cars
and whatever else moves about a small number: snow does not gather on somebody walking, though they do
get wet.

[Wet surfaces](wet-surfaces.md) covers a puddle that mirrors the street exactly, laid where you
want it.

## Lightning

```ts sample=weather/main.ts#lightning
/** Arcs from the clouds to the ground, re-drawn many times a second while they live. */
const bolts = new BoltPool({ capacity: 3, nodes: 33, lifeSec: 0.4, jitter: 0.08, restrikeHz: 16 });
const boltBatch = renderer.createBolts(bolts.segments.capacity, 'lightning');
```

`BoltPool` holds arcs that strike between two points and are re-drawn many times a second while they
live, which is the crackle a smoothly animated line cannot give. `nodes` is the points along each
arc, a power of two plus one; `jitter` how far they wander off the straight line, as a share of the
span; `restrikeHz` how often a live arc takes a new path.

`strike(x0, y0, z0, x1, y1, z1, seed, brightness, lifeScale)` starts an arc, and the path comes from
`seed`, never from `Math.random`, so a replay strikes the same bolts. `update(dt)` advances the pool
and `drawBolts` draws its segments with a core colour, an edge colour and a width. Varying
`lifeScale` per strike makes a volley die like several discharges instead of one switch.

The pool advances; it does not evaluate at a time. Rendering one plan twice at different frame rates,
for a preview and an export, gives two different arcs. For that case, fill `BoltSegments` yourself
from a seed and an absolute time and hand it to `drawBolts`.

A bolt is light the eye sees, not light the world receives: the example brightens the ambient for a
moment after each strike to make the flash.

## Debris in a storm

```ts sample=weather/main.ts#draw
renderer.drawPrecipitation(falling, camera, env);
renderer.drawBolts(
  boltBatch,
  bolts.segments,
  camera,
  env,
  time,
  [1, 1, 1.3],
  [0.45, 0.55, 1],
  0.9,
  3,
);
renderer.drawWindStreaks(debris, camera, wind, time, [0.35, 0.33, 0.3], env);
```

`createWindStreaks` makes a lattice of wind-borne debris in a box that follows the camera, and
`drawWindStreaks(streaks, camera, wind, time, tint, env)` draws it only once the wind is strong
enough to be worth seeing: nothing below `onsetSpeed`, six metres a second by default, full strength
at `fullSpeed`, eleven. Debris in a breeze is noise; debris in a gale tells the player why their
glide is drifting. Under water, the engine leaves it out.
