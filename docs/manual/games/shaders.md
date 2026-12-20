---
title: Shaders in a game of files
description: A few lines of GLSL decide what a surface is made of, what lies over the screen or what the sky is, with settings the editor shows, on WebGPU and WebGL2.
packages: ['@driftengine/game']
areas: ['game']
---

# Shaders in a game of files

A shader is a small program the graphics card runs for every point it draws. In a game made of files it is
one file in `shaders/`, and it can be one of three things: what something is **made of**, a **picture** laid
over the whole screen, or the **sky**.

You write it once, in GLSL. It is made ready for WebGPU and WebGL2 both, and the engine lights what comes
out of it.

## What something is made of

```text
// Force field
// Energy that gathers at the edges.

uniform vec3 tint;   // #35e0b0: its colour
uniform float speed; // 1.5, 0 to 8: how fast it moves

void surface(inout Surface s) {
  float rim = pow(1.0 - max(dot(s.normal, s.eye), 0.0), 2.5);
  float stir = noise(s.position * 5.0 + time * speed);
  s.color = vec3(0.0);
  s.glow = tint * (rim * 2.0 + stir * 0.1);
  s.alpha = clamp(rim + 0.06, 0.0, 1.0);
}
```

Saved as `shaders/force-field.glsl`, it is a component called `forceField`, and whatever has it wears it: a
shape, a model or a person.

```json
"components": { "shape": { "kind": "sphere" }, "forceField": { "speed": 3 } }
```

`s` arrives filled with what the thing was made of already, so what you leave alone stays as it was. A
shader that puts snow on whatever faces up is three lines, and the wall under the snow is still the wall.

| To change          | What it is                                                                       |
| ------------------ | -------------------------------------------------------------------------------- |
| `color`            | Its colour, as light rather than as the numbers of a picture                     |
| `roughness`        | 0 is a mirror, 1 is chalk                                                        |
| `metalness`        | 1 is bare metal                                                                  |
| `normal`           | Which way it faces, in the world                                                 |
| `glow`             | Light of its own, over what falls on it                                          |
| `alpha`            | How much it hides. Write it at all, and it is drawn as something you see through |
| `position` (read)  | Where the point is in the world, in metres                                       |
| `uv`, `eye` (read) | Where it is on the surface, and the way to whoever looks                         |

**Write what the surface is, and never how light falls on it.** The sun and its shadows, every lamp, the
reflections and the fog fall on it as on anything else. `discard` leaves a hole; the shadow of the thing
stays whole, and its shape does not change.

## Over the whole screen

```text
// Old film
uniform float fade; // 0.8, 0 to 1: how much of the colour is gone

vec3 picture(vec2 uv) {
  vec3 seen = scene(uv);
  float corner = 1.0 - 0.6 * pow(length(uv - 0.5) * 1.3, 3.0);
  return mix(seen, vec3(luma(seen)) * vec3(1.1, 1.0, 0.82), fade) * corner;
}
```

`uv` goes from 0 to 1 from the bottom left, `scene(uv)` is what was drawn there and `depth(uv)` how many
metres away it is. It lies over the world and under the words and buttons of the game, for as long as the
thing that has it is shown. Every one of these has an `amount` as well, from 0 to 1, so a timeline can
bring it in: a hit that drains the colour for half a second is a rule and no code.

## The sky

`vec3 sky(vec3 direction)` takes the place of the sky and its clouds. `direction` is where somebody looks,
with `y` up, and `sun` is the way to the sun. The light in the scene still comes from the world's own hour
and sun, so set those to go with the sky you drew.

## Settings

Each `uniform` is a field in the editor, and the comment beside it says the rest:

```text
uniform float speed; // 1.5, 0 to 8: how fast it moves
uniform int rings;   // 3, 1 to 9: how many there are
uniform bool pulses; // yes: whether it comes and goes
uniform vec3 tint;   // #35e0b0: its colour
uniform sampler2D map; // : a picture that lies over it
```

First what it starts as, then the least and the most it can be, then what it is for. Rules, timelines,
scripts and code change them while the game is played, as `forceField.speed`. The first `//` lines of the
file are its name and what it does, as the editor's **Add** list shows them.

A surface has room for six numbers, where a colour or a switch counts as one and a direction as three, and
for four pictures. A second picture takes the place of the bumps of what wears it. A picture over the
screen and a sky have room for thirty-two numbers and four pictures.

## What is there without being written

`time` in seconds, `PI`, `random`, `noise` and `clouds` by place, `turned(at, angle)`, `luma(color)`,
`toSrgb` and `fromSrgb`, and everything GLSL ES 3.00 has. Functions, constants and structs of your own go
beside the one that is called.

## In the studio

**Add, Shader** offers eight that work, and each is short enough to read in one go. The editor has the words on one side
and what they look like on the other, on a ball, a box, somebody or the ground, with the settings to try.
Both compilers read it as you type, whichever of the two your browser draws with, and a mistake is marked on its line.
While a word is half written, the last version that was right goes on being drawn.

## What it costs

A surface costs about what the same thing costs without it, plus what you wrote, for every point of it
that is seen. A picture runs for every point of the screen, so a loop of sixteen steps in one is sixteen
times the price on every pixel. Keep loops short, and look at the game on a phone.

## From code

In a program of your own the same door is `customModel` of `@driftengine/core`: a surface in GLSL
that the lit shader calls, on both backends. See [Materials](../rendering/materials.md), and
[Custom passes](../rendering/custom-passes.md) for the rest of the screen.
