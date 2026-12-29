---
title: Render quality
description: The quality profile a renderer is built with and changes while it runs, what each option costs, the defaults that surprise people, and the dials per frame.
packages: ['@driftengine/core']
---

# Render quality

Everything that decides how good a frame looks, and how much it costs, is in the quality profile
passed to `createRenderer`, and `setQuality` changes any of it while the game runs: see
[Changing it while the game runs](#changing-it-while-the-game-runs).

```ts sample=snippets/quality.ts#profiles
/** A desktop profile: a filmic tone curve, real brightness through the composite, and post effects. */
export const DESKTOP: RenderQualityOptions = {
  maxDevicePixelRatio: 2,
  outputTransform: 'aces',
  outputExposure: 1.4,
  screenEffects: true,
  hdrScene: true,
  sceneSamples: 4,
  bloom: 0.5,
  bloomThreshold: 1,
  ambientOcclusion: 0.6,
  directionalShadows: true,
  directionalShadowMapSize: 2048,
  pointShadows: true,
};

/** A phone profile: fewer pixels, a smaller shadow map, and no full-frame post pass. */
export const PHONE: RenderQualityOptions = {
  maxDevicePixelRatio: 1.25,
  maxDrawingBufferPixels: 1280 * 720,
  outputTransform: 'aces',
  outputExposure: 1.4,
  screenEffects: false,
  directionalShadows: true,
  directionalShadowMapSize: 1024,
  pointShadows: false,
};

export async function build(canvas: HTMLCanvasElement, phone: boolean) {
  return createRenderer(canvas, phone ? PHONE : DESKTOP);
}
```

Every option has a default that means "off" or "the smallest correct thing", so a profile only names
what it changes. The full list, with what each option costs, is in the reference under
`RenderQuality`. This page groups them.

## The tone curve, first

The default output transform is `'srgb'`: the renderer lights in linear values and encodes them for
the screen at the end, as the display expects, so a model reads as it does in any other engine. It
has no tone curve, so a channel above 1 clips on its own and a bright coloured light goes to white.
**`'aces'` with an `outputExposure` rolls those highlights off**, and is what the examples use.
`'none'` writes values as they are computed, which reads as dark and muddy unless every colour in
the world was chosen under it; it was the default until 4.13.0, and a game made then says it.

Every pass applies the transform where nothing after it will, and the clear colour with them, so
every colour the renderer draws means the same thing. A colour picked by eye is a display value, so
it goes through `srgbColor(r, g, b)`, and a mesh whose colours were picked by eye is built with
`build({ colorSpace: 'srgb' })`; either gives back exactly the colour picked where a surface is lit
at 1. Text, panels and the 2D layer take the screen encode and not the tone curve, so their colours
come out exactly as picked under any transform, and `@driftengine/ui2d` decodes a theme's hex tokens
for you. A light's intensity is an amount rather than a look, and stays as it is.

## Resolution

- `maxDevicePixelRatio` caps how many pixels the drawing buffer gets per CSS pixel. On a phone it
  is the single largest cost in most frames.
- `maxDrawingBufferPixels` caps the area, so a large window doesn't multiply the cost of every
  frame. The renderer is mostly fragment-bound, and on a display with vsync a frame that misses by a
  little runs at half the rate.
- `ResolutionGovernor` adjusts the drawing-buffer scale from measured frame times while the game
  runs; `setMaxDrawingBufferPixels` is the dial it turns. Give it the card's own time too, where
  `gpuTimer.poll()` answers, and it draws fewer pixels only when the card is what's late.

## Post-processing

- `screenEffects` resolves the scene through an off-screen target, which every screen-space effect
  needs. Off, there is no post stage at all, and that is the honest low-end setting.
- `sceneSamples: 4` multisamples that target. With `screenEffects` on and this at 1, there is no
  antialiasing at all.
- `hdrScene` keeps brightness above 1 through to the end of the frame, in half floats, and grades
  once there. Bloom needs it, or something brighter than its threshold to find.
- `bloom` and `bloomThreshold`: the threshold is in scene units, and 1 means "brighter than white".
  **The two only work as a pair**: without `hdrScene`, nothing is above 1, so lower the threshold.
- `ambientOcclusion`, `ambientOcclusionRadius` and `ambientOcclusionHalfResolution`: contact shading where surfaces meet. Needs
  `screenEffects`.
- `cameraMotionBlur`, `depthOfField`, `temporalAa` and `orderIndependent`, each off by default.

[Post-processing](../rendering/post-processing.md) covers them in depth.

## Shadows and lights

- `directionalShadows` with `directionalShadowMapSize`, and the reach and slope limits beside them.
- `pointShadows` with `pointShadowFaceSize` and the per-frame bake budgets.
- `shadowFilterTaps`, the softening budget shared by both kinds: 4, 8, 12 or 16.
- `FULL_SHADOWS`, all of those at their finest, to hand to `setQuality` whenever a player asks for it. See
  [Shadows](../rendering/shadows.md#shadows-at-full-resolution).
- `maxLights` and `maxAreaLights` size the lit shader. They are ceilings, and the renderer lowers
  them on its own when a device cannot link a shader that large.
- `clusteredLights` lights each part of the view from the lights near it, instead of one set for the
  whole frame. Off by default.
- `pointLightFalloff`: `'smooth'` ends exactly at a light's radius; `'inverseSquare'` is the physical
  law, windowed by the radius.

## Relief, water, reflections and air

`reliefSteps` is how finely a surface with [relief](../rendering/materials.md#depth-you-look-into) is
looked into, 24 by default and 0 for flat. On a phone 8 to 12 is plenty.

`water`, `waterResolution` and `waterReflections` for the wave-simulated water, and `waterEdges` for
where it meets things: `'off'`, `'cheap'` or `'full'`, nothing unless a body has an edge; `planarReflections`
and `reflectionProbeSize` for mirrors and baked reflections; `globalMediumSteps` and
`lightVolumeSamples` for light in fog and dust. Each has a chapter in the Rendering section.

## What only WebGPU does

`reconstruction` (DriftTR) and `indirectLight` (DriftRay) are quality options too, and the GPU-driven
pipeline is a renderer option. All three are off by default and explained in
[WebGPU and WebGL2](backends.md).

## Culling and the frame's work

- `cullDraws` skips a draw whose bounds are out of view. Off by default, because a mesh whose vertex
  shader displaces it, such as foliage in wind, is bigger than its bounds say, and culling it would
  remove something visible.
- `occlusionCulling` sizes the occlusion buffer; see [The scene graph](scene-graph.md).
- `capabilityClamp` lets the renderer clamp a known-weak GPU; pass `false` when a player chose their
  settings.

## Shaders first needed mid-game

A draw can need a shader the renderer has not compiled yet: a material that is two-sided, cut out or
shades by a surface model asks for a variant that creating the mesh did not prepare. With
`pipelineCompile: 'wait'`, the default, it is compiled where the draw asks, and the frame waits for
it, from a few hundred milliseconds to several seconds on a phone. With `'skip'` the compile starts
off the frame and the draw is left out until it lands, a few frames later, so nothing waits.

Either way, a loading screen can prepare a scene: draw what the scene will use once, then
`await renderer.ready()`, which waits for every compile started. Or prepare it without drawing:
`prepareMesh(mesh, material)` and `prepareInstanced(batch, material)` compile every shader a draw of
that mesh in that material will ask for, its surface model, its two-sided and cut-out variants and
its lit switches. Each answers with a promise of its own, which is when a new look can be swapped in, and `ready()` waits for
all of them. Under `'skip'` that is what keeps a figure
brought on screen from missing its skin and hair for the frames they take. A mesh that was there for a
second and more and is then missing when it is first drawn, teeth behind lips that were shut, is named in the
console with how long it was missing: give meshes a `label`, and prepare whatever it names. `{ translucent: true }`
prepares the blended draws as well. Call them between frames. On WebGL2 only a surface model's
program compiles at a draw, and `'skip'` helps there only where the browser offers parallel shader
compiling, which ANGLE on OpenGL does and ANGLE on Vulkan does not.

By itself a mesh is prepared when it is made, every way it can be drawn: opaque and blended, with its rig and without.
Most of those are never drawn, and a phone compiles them one after another with nothing on the screen. A game that
draws its scene once under a loading screen does better with `prepareMeshes: false`, which compiles what is drawn
and nothing else: one such game went from 26 lit shaders to 7, and from seven seconds of compiling to under five on
a 2023 phone. Say `movingSun: true` beside it where the moving shadows are drawn through a matrix of their own, or
every lit shader is compiled again at the first frame that does.

Then lift the loading screen when the picture moves and not when the files are there. `whenSettled(renderer)`
resolves once the device has finished the first frame and the ones after it come quickly, or after eight seconds
whatever happened. Go on drawing while you wait for it.

Once a game is under way, each surface gets a lit shader cut down to what it uses: a leaf has its cutout and
no glass, a pane its glass and no relief, and a frame without a lamp nothing that lamps need. It draws the same
picture for less of the GPU. Each is compiled a little after something new is first drawn, and a slow device can
miss frames while it is. Behind a loading screen, have one made for each surface that has been drawn so far: draw
each place the player will come to once, from where they come in, and then wait.

```ts sample=snippets/quality.ts#shaders
/** Every place once, and then the shaders all of it needs, on the bar the files were on. */
export async function drawThenWait(
  renderer: RendererApi,
  places: readonly (() => void)[],
  bar: SplashProgress<'files' | 'shaders'>,
) {
  for (const draw of places) {
    await new Promise((next) => requestAnimationFrame(next));
    draw();
  }
  await renderer.ready({
    leanShaders: true,
    onProgress: (made, of) =>
      bar.set('shaders', made / of, `Preparing the picture, ${made} of ${of}`),
  });
}
```

Those are the shaders the engine makes by itself, a little after a thing is first drawn, and each of them may hold a
picture for a moment. Waited for here, none is left to be made in the middle of the game. Every plain surface gets one
cut to what it needs. Where a frame has no lamps, or bare ones only, so does everything else.

What is not plain, a leaf with holes, a wall with a second map or fine detail, is otherwise drawn by the whole shader.
It is the same picture and takes the card longer. Their own are made where you ask for all of them, and a menu is the
place to: it takes seconds, and pictures are held while it lasts.

```ts sample=snippets/quality.ts#menu
/** While a menu is up, the shaders that are never made in the middle of a game. Closing it stops that, and what is made is kept. */
export function whileInMenu(renderer: RendererApi): () => void {
  const menu = new AbortController();
  void renderer.ready({ leanShaders: 'all', signal: menu.signal });
  return () => menu.abort();
}
```

Lines, bolts, particles, smoke, text, water and the like have their shaders made as you make them, and `prepareMesh`
makes what a mesh casts its shadow with beside what draws it. So make the things of a scene behind its loading
screen, and `ready()` waits for all of it. To see what was still left for the middle of the game, play a minute and
ask:

```ts sample=snippets/quality.ts#late
/** What a minute of play still compiled after the loading screen went, a line each. None is what a game wants to read here. */
export async function compiledInPlay(renderer: RendererApi, playAMinute: () => Promise<void>) {
  await renderer.ready({ leanShaders: true });
  await playAMinute();
  return renderer
    .compiledSinceReady()
    .map(({ shader, mesh, frame, isWaitedFor }) =>
      [`frame ${frame}`, shader, mesh ?? '', isWaitedFor ? 'the picture waited' : ''].join('  '),
    );
}
```

Each line is something to draw once, to prepare or to make before the loading screen goes. An effect that is made and
drawn in the same moment is compiled there all the same.

What is first seen later is drawn by the whole one until you ask again. On an Intel card under WebGPU every surface
gets one by itself, since the whole one is slow there.

If a kind of lamp is still to come that no picture has had yet, name it: `lamps: ['none', 'all']`, where `'none'`
is a frame with no lamp, `'bare'` one whose lamps are plain points, and `'all'` one with a lamp that casts a shadow,
has a cone, a profile or a cookie, or is a rectangle. A game that cannot wait that long waits for a few seconds and
lets the rest finish behind its title. `leanShaders: false` in the profile does without them, for a view where things are added and
removed all the time, as an editor's is.

## Three defaults that surprise people

- **A lamp that won't glow.** Emissive light is switched by the environment's `nightFactor`; at 0,
  nothing glows whatever its emissive value. It is a switch, despite its name.
- **Bloom that does nothing.** A threshold above anything the scene contains blooms nothing. See the
  pair above.
- **Jagged edges with every effect on.** `screenEffects` takes the canvas's own antialiasing away;
  set `sceneSamples`.

## Changing it while the game runs

`renderer.setQuality(options)` takes the same options as `createRenderer` and changes the profile from
the next frame, rebuilding only what the change touches: a shadow map at another size, the lit shader
with another set of features, the scene target at another range or sample count. Where it needs new
shaders, the old ones go on drawing until the new are compiled, so a settings screen that applies a
profile never shows an empty frame. The promise it returns resolves when the new profile draws, so the
loop that draws may not wait for it. Before the first frame it is applied at once: a game can await its
player's settings while it loads.

```ts sample=snippets/quality.ts#live
/**
 * A whole profile, from the renderer's own values: `setQuality` keeps what a call does not name, so without this,
 * going from the phone's profile back to the desk's would keep the phone's pixel limit, which the desk's never names.
 */
const whole = (profile: RenderQualityOptions): RenderQualityOptions => ({
  ...DEFAULT_RENDER_QUALITY,
  ...profile,
});

/** A settings screen applies a profile while the game runs: the same renderer, from the next frame. */
export async function applySettings(renderer: RendererApi, phone: boolean): Promise<void> {
  await renderer.setQuality(whole(phone ? PHONE : DESKTOP));
}

/** Levels from cheapest to finest, and a governor that moves between them as the frame time says. */
const LEVELS: readonly RenderQualityOptions[] = [PHONE, DESKTOP];

export function governLevels(renderer: RendererApi): (dtSec: number) => void {
  const governor = new LevelGovernor({
    levels: LEVELS.length,
    start: LEVELS.length - 1,
    apply: (level) => void renderer.setQuality(whole(LEVELS[level] ?? PHONE)),
  });
  /* Each frame, with what the GPU spent where the timer answers (`gpuTiming: true`) and null where it does not. */
  return (dtSec) => {
    const sample = renderer.gpuTimer.poll();
    governor.observe(
      dtSec,
      sample === null ? null : sample.shadows + sample.reflection + sample.rest,
    );
  };
}
```

What it changes is kept, so options a call does not name stay as they were. That is why the example
starts each profile from `DEFAULT_RENDER_QUALITY`: a screen moving between whole profiles that do not all
name the same options would otherwise carry one profile's values into the next, as the phone's pixel
limit into the desk's here. Every option changes
this way except `transparentCanvas` on WebGL2, which the browser fixes when the context is made; the
renderer says so once and keeps it. Three things follow what the game drew before, and are the
game's to draw again, each with a count to watch:

- **The sun's still shadow layer**, drawn once by a game that draws it once: `shadowEpoch` moves when
  the map was made again, at another size or with its shadows switched on.
- **Baked reflection probes**: `probeEpoch` moves when what the layers hold had to change, at another
  probe size or prefilter, and a game that baked them bakes again. One environment picture set with
  `setEnvironmentImage` is filtered again by the renderer itself.
- **The number of lights**: `shadedLights` can change with `maxLights` or `clusteredLights`, and a
  game sizes its light buffer from it.

`LevelGovernor` moves between a game's own levels as the frame time says: down when frames run over
its budget, up when there is room for long enough, a step at a time and never back and forth. Give it
the GPU's time where the timer answers, with `gpuTiming: true`, and it judges the device rather than
the page around it. A game made in the Studio offers **Detail** from Low to Extra high, and Auto, this way: see [Light and picture](../studio/light-and-picture.md).

## Dials that move per frame

A few things are cheap enough to set within a frame, and have setters on the renderer:

```ts sample=snippets/quality.ts#dials
/** The dials that may move within a frame, set as often as the frame wants them. */
export function cinematicMoment(renderer: RendererApi, intensity: number): void {
  renderer.setBloom(0.5 + intensity * 0.5);
  renderer.setOutputExposure(1.4 + intensity * 0.6);
  renderer.setCameraMotionBlur(intensity);
  renderer.setVignette(intensity * 0.4);
}
```

`setDepthOfField`, `setColourGrade`, `setAutoExposure`, `setLocalExposure`, `setSpeedRush` and
`setFrameVeil` are the others. Each only does something when the profile built the stage it drives.
