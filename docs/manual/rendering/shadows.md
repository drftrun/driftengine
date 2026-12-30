---
title: Shadows
description: The sun's shadow map focused around the player, its static, peeled and moving layers, one caster list for every pass, and the quality dials.
packages: ['@driftengine/core']
---

# Shadows

The directional light, the sun or the moon, casts through one shadow map that covers a sphere
around a point you choose, usually the player. Point lights, spots and rectangles cast through their
own maps, described in [Lights](lights.md). Both read the same list of casters.

## A shadow in three calls

```ts sample=first-game/main.ts#casters
/**
 * Everything in the world, said once. The shadow pass and the colour pass both draw from this,
 * so nothing can cast a shadow without being seen, or be seen without casting one.
 */
const casters: ShadowCasters = (sink) => {
  sink.mesh(levelMesh, still.worldMatrix);
  sink.mesh(playerMesh, playerNode.worldMatrix);
  for (let i = 0; i < crateNodes.length; i += 1) sink.mesh(crateMesh, crateNodes[i].worldMatrix);
  for (let i = 0; i < orbs.length; i += 1) {
    if (!orbs[i].taken) sink.mesh(orbMesh, orbNodes[i].worldMatrix);
  }
};

const lightMatrix = new Float32Array(16);
ENV.lightViewProj = lightMatrix;
ENV.shadowStrength = 0.8;
```

A `ShadowCasters` function names everything that casts by calling the sink it is handed. It is
called once per shadow layer and once per cube face, so it allocates nothing: it closes over the
meshes and reads them. The same function draws the colour pass with `drawSceneCasters`, so nothing
can be seen without casting or cast without being seen.

```ts sample=first-game/main.ts#render
function render(alpha: number, frameDt: number): void {
  // Input is sampled here, at the edge of the simulation: a step reads what this left behind.
  touch.tick(performance.now());
  // Read here, not in simulate: while paused, simulate is not called at all.
  if (actions.consumePress('pause')) paused = !paused;
  if (!paused) clock += frameDt;
  placeEverything(alpha);
  const at = playerNode.position;
  follow(at[0], at[1], at[2], frameDt);

  // The shadow map covers 16 metres around the player, which is everything the camera sees.
  ENV.shadowDepthSpan = computeLightMatrix(
    ENV.directionalDir,
    at[0],
    at[1],
    at[2],
    16,
    renderer.shadowMapSize,
    lightMatrix,
  );
  renderer.beginShadowPass(lightMatrix, 'static');
  renderer.drawShadowCasters(casters);
  renderer.endShadowPass();

  renderer.beginFrame(SKY);
  renderer.bindMeshPass(camera, ENV);
  renderer.drawSceneCasters(casters);
  drawHud();
  renderer.endFrame();
}
```

Every frame the first game:

1. Computes the light's matrix with `computeLightMatrix(direction, x, y, z, radius, size, out)`.
   It covers a sphere of `radius` metres around the focus and returns the depth span, which the
   environment needs as `shadowDepthSpan`.
2. Draws the casters into the map between `beginShadowPass` and `endShadowPass`.
3. Binds the mesh pass with an environment whose `lightViewProj` is that matrix and whose
   `shadowStrength` is above zero.

Focusing the map on the player is what buys resolution: fitting the whole world spends most of the
map on geometry nobody is looking at. The matrix is snapped to whole texels, so edges do not swim as
the focus moves. Near the edge of the covered sphere shadows fade out instead of being cut.

Set `shadowStrength` to 0 whenever the map is not drawn, at night for instance: a stale map is
never sampled then.

## Static, peeled and moving layers

The map has three layers, drawn one at a time and read together, and each is cleared only when its
pass begins:

- `'static'`, for the world that does not move.
- `'static-peel'`, the same casters again. A single depth map keeps only the first surface the sun
  meets; the peel keeps the second. Each caster's shadow fades with its own distance from what it
  falls on, so without the peel a tall caster far above would hide the shadow of a nearer one.
- `'dynamic'`, for whatever moves, or `'near'`, for everything round the camera: see below.

```ts sample=snippets/shadows.ts#layers
/**
 * The still world is drawn into its layers only when the light's matrix moves, which it does in
 * whole texels; whatever moves is drawn into the dynamic layer every frame.
 */
export function sunShadows(
  renderer: RendererApi,
  env: Environment,
  still: ShadowCasters,
  moving: ShadowCasters,
): (x: number, y: number, z: number) => void {
  const matrix = new Float32Array(16);
  const drawnWith = new Float32Array(16);
  env.lightViewProj = matrix;
  env.shadowStrength = 0.85;

  return (x, y, z) => {
    env.shadowDepthSpan = computeLightMatrix(
      env.directionalDir,
      x,
      y,
      z,
      40,
      renderer.shadowMapSize,
      matrix,
    );
    if (matrix.some((value, i) => value !== drawnWith[i])) {
      renderer.beginShadowPass(matrix, 'static');
      renderer.drawShadowCasters(still);
      renderer.endShadowPass();
      renderer.beginShadowPass(matrix, 'static-peel');
      renderer.drawShadowCasters(still);
      renderer.endShadowPass();
      drawnWith.set(matrix);
    }
    renderer.beginShadowPass(matrix, 'dynamic');
    renderer.drawShadowCasters(moving);
    renderer.endShadowPass();
  };
}
```

Since the static layers keep what was drawn into them, a scene can redraw them only when the
matrix moves, and draw its movers every frame. The first game draws everything into `'static'`
every frame, which is simpler and right for a small level.

`directionalShadowDepthLayers: 1` drops the peel and its memory; the default is 2.

### The moving layer on a square of its own

The still world wants a wide square, so distant roofs keep their shadows; a character wants a tight
one, so its own shadow is sharp. Each layer can have its own. The moving layer is read through the
matrix its pass was drawn with, so draw it through a small square around what moves, and leave the
environment's `lightViewProj` the static layer's:

```ts sample=snippets/shadows.ts#moving
/**
 * Whatever moves on a square of its own, six metres around the character, so its shadow is as
 * sharp as the map allows while the still world keeps a square wide enough for distant roofs.
 */
export function tightMovers(
  renderer: RendererApi,
  env: Environment,
  moving: ShadowCasters,
  around: readonly [number, number, number],
): void {
  computeLightMatrix(
    env.directionalDir,
    around[0],
    around[1],
    around[2],
    3,
    renderer.shadowMapSize,
    movingMatrix,
  );
  /* A small phone under WebGL2 may have no room for a second matrix: there, the still world's. */
  const through = renderer.movingSunMatrix ? movingMatrix : env.lightViewProj;
  renderer.beginShadowPass(through, 'dynamic');
  renderer.drawShadowCasters(moving);
  renderer.endShadowPass();
}

const movingMatrix = new Float32Array(16);
```

Nothing else changes: a scene that draws both layers with one matrix draws exactly as it did, and the
moving layer's own matrix is compiled into the lit stage only the first time a frame draws that layer
with a different one. The tight square belongs inside the wide one, since a receiver outside the wide
square takes no sun shadow at all. On WebGL2 the moving matrix takes five fragment uniform vectors,
which every phone has unless a scene uses nearly every optional part of the lit stage at once.
`movingSunMatrix` is false there and the layer is read through the environment's matrix, so draw it
with that one, as the example does. It is always true on WebGPU.

`beginShadowPass` returns whether there is a layer to draw into: false for `'static-peel'` with one
depth layer, and for all three with directional shadows off. What is drawn after a false does nothing,
so check it only to save preparing the casters.

### Sharp shadows round the camera

One map over sixty metres has texels of six centimetres, which is a soft edge and no fingers. Draw that
same layer as `'near'` instead of `'dynamic'`, with everything that casts and a small square round what is
looked at, and the ground there is read from it alone:

```ts sample=snippets/shadows.ts#near
/**
 * The ground round the camera from a second map of the same size: nine metres of it, with texels of
 * a centimetre, drawn with everything that casts. Inside its square it is read in place of the wide
 * one, and towards its border the two are mixed.
 */
export function sharpNearby(
  renderer: RendererApi,
  env: Environment,
  everything: ShadowCasters,
  before: readonly [number, number, number],
): void {
  if (!renderer.movingSunMatrix) return;
  /* The depth of the wide map, because what casts here may stand a long way towards the sun. */
  const depth = env.shadowDepthSpan / 2;
  const [x, y, z] = before;
  computeLightMatrix(env.directionalDir, x, y, z, 9, renderer.shadowMapSize, nearMatrix, depth);
  renderer.beginShadowPass(nearMatrix, 'near');
  renderer.drawShadowCasters(everything);
  renderer.endShadowPass();
}

const nearMatrix = new Float32Array(16);
```

A frame has `'dynamic'` or `'near'` and not both, since they are one layer, and the cost is drawing the near
casters a second time. Inside its square the peel is not read, and the colour that glass lends the light
still comes from the static pass. Games made in the studio have it by themselves.

## Every kind of caster

```ts sample=snippets/shadows.ts#sink
/** One list for every kind of caster: a mesh, a cutout, a skinned figure and an instanced batch. */
export function townCasters(
  town: { house: MeshHandle; houseModel: Float32Array },
  hedge: { mesh: MeshHandle; model: Float32Array; leaves: SurfaceTextureHandle },
  hero: { mesh: MeshHandle; model: Float32Array; palette: Float32Array },
  trees: { batch: InstancedHandle; data: MeshInstances },
): ShadowCasters {
  return (sink) => {
    sink.mesh(town.house, town.houseModel);
    /* A cutout casts the leaves, not the card they are painted on. */
    sink.mesh(hedge.mesh, hedge.model, { albedo: hedge.leaves, cutout: 0.5 });
    /* The same palette the visible draw uses, or the shadow is the bind pose. */
    sink.skinnedMesh(hero.mesh, hero.model, hero.palette);
    sink.instanced?.(trees.batch, trees.data);
  };
}
```

The sink takes rigid meshes, skinned meshes with the palette the visible draw used, instanced
batches, and scatter batches with the same wind the visible draw used. A caster drawn one way and
shadowed another throws a shadow that has come loose from it: a skinned figure submitted as a plain
mesh casts its bind pose.

Rigid casters cost what their kinds cost, not what their number does. Eight or more with the same mesh,
the same sidedness and the same cutout are drawn as one, wherever in your list they come, so offer
things in the order that suits your game. What you pass is copied as you pass it: one matrix reused for
every object is fine. A mesh with a [channel](meshes.md) that sways is still drawn on its own.

A material may ride along. A cutout material, one with an albedo map and a `cutout` threshold, casts
the shape its alpha leaves, so a leaf card casts a leaf. A glass material writes no depth; with
`glassShadows` on it casts coloured light instead, as [Translucent and additive
meshes](translucency.md) describes.

## One sun for all of a level

A level is often several files: a square, and the rooms under it, each made and lit for itself. Walked through as one, the
light in a window, the beam behind it and the patch on the floor all say where the sun is, and they have to say the same
place. So a room under an open place takes that place's sun: the direction in `directionalDir`, the one its light is baked
with, the one its beams run along and the one a rule asks for shade.

`driftengine check-level square.drft --also cellar.drft` compares the suns in the files and names each that stands
somewhere else, with how high and from where. `--sun 0.4,0.7,-0.5` holds all of them to the one the game shades by.

## Two lamps for whoever walks

Somebody who walks between two street lamps has a shadow on either side. What moves is shaded by the one lamp that lights it most, and by two
of them with `movingLampShadows: 2` in the quality of the renderer. That draws six more faces of what moves in each picture, 0.4 to 0.7
milliseconds in a game at 2560 by 1440 on a Radeon 9070 XT, and takes no more memory.

A lamp that has no map of its own shines through walls, and into the fold of a coat. Where a material's picture says that a place is closed, in the red of its
`orm`, such a lamp is held back there. What a pose folds, an elbow or a hip, is in no picture, and there a lamp wants a map.

## Quality

| Option                         | Default  | What it does                                                                                                              |
| ------------------------------ | -------- | ------------------------------------------------------------------------------------------------------------------------- |
| `directionalShadows`           | `true`   | Whether the sun casts at all.                                                                                             |
| `directionalShadowMapSize`     | 2048     | The map's side, in texels. `renderer.shadowMapSize` reports it.                                                           |
| `shadowFilterTaps`             | 12       | How much an edge is looked at to soften it: 4, 8, 12 or 16. The sun reads 4, 9, 9 or 16 texels, a lamp 4, 8 or 12 places. |
| `directionalShadowDepthLayers` | 2        | 2 keeps the peel, 1 drops it.                                                                                             |
| `directionalShadowMaxDistance` | 1000     | How far a shadow may reach along the ground from its caster before it dissolves. Not a camera distance.                   |
| `directionalShadowMaxSlope`    | 60       | How low the sun may stand, as horizontal metres per vertical metre, before shadows fade: 60 is 1°.                        |
| `glassShadows`                 | `'full'` | Coloured light through glass: `'full'`, `'half'` or `'off'`.                                                              |

The defaults keep a shadow to the edge of its map, which fades it there, and keep shadows until the
sun is about a degree above the horizon. Until 4.13.0 they were 6 and 3, which dissolved any shadow
longer than six metres, so a building's walls cast nothing on its floor, and dropped every shadow
below about 18° of sun. A scene whose long shadows streak at a low sun lowers
`directionalShadowMaxSlope`, and gives up the evening's last shadows for it.

### Shadows at full resolution

`FULL_SHADOWS` is all there is, as one thing to hand over. It can be switched on and off while the game runs:

```ts sample=snippets/shadows.ts#full
/** Everything the shadows have, or what the game had before: at any time, and from the next frame. */
export function showFullShadows(renderer: RendererApi, isFull: boolean): Promise<void> {
  return renderer.setQuality(
    isFull ? FULL_SHADOWS : { shadowFilterTaps: 8, directionalShadowMapSize: 2048 },
  );
}
```

It asks for a map of the sun of 4096 texels a side with both of its layers, lamps' maps of 1024, all sixteen texels of an edge, and
glass in full colour. The price is memory first, 64 MB for each layer of the sun's map, and then the casters drawn into maps that large. The sixteen
texels alone are cheap: on a desktop card the difference from nine did not show in any of the demo scenes at 2560 by 1440. Any one
of the four can be set by itself.

In a game made of files the same is under **Detail**, as Shadows of the sun, Finest, and Edges, Softest, and a player can be given the choice.

### Edges

Every texel within reach answers by how near it is, so an edge fades evenly however large a texel is on what it lands on. Until 4.27.0
places were picked about the point instead, and near by an edge came out as a pile of small squares.

There is no bias to tune. The filter follows the plane of the surface it lands on, so a grazing
surface does not stripe itself, and a small fixed tolerance keeps contact shadows attached.
