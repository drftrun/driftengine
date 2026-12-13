---
title: Splines, ribbons and lines
description: Curves sampled by arc length, banked surfaces swept along them with gaps and colliders, the exact ground on a route, and world-space strokes with real width.
packages: ['@driftengine/core']
plain: ['Catmull']
---

# Splines, ribbons and lines

Three tools for anything that follows a path: a `Spline` says where the path goes, `buildRibbon`
sweeps a surface along it, and `RibbonSurface` answers where the ground is on it. Separately, a line
batch draws strokes with a real width in metres, for trajectories, trails and debug rays.

## A spline

```ts sample=snippets/splines.ts#spline
/** Control points carry a bank, in radians, and a width, in metres, as well as a position. */
const points: SplinePoint[] = [
  { x: 0, y: 0, z: 0, bankRad: 0, widthM: 8 },
  { x: 40, y: 4, z: -30, bankRad: 0.35, widthM: 7 },
  { x: 90, y: 2, z: -20, bankRad: -0.2, widthM: 7 },
  { x: 130, y: 10, z: 30, bankRad: 0, widthM: 9 },
];
const route = new Spline(points);
console.info(`${route.lengthM.toFixed(1)} m long`);
```

`Spline` is a Catmull-Rom curve **sampled by arc length**, so samples are evenly spaced in metres
whatever the curve does. Sampling by parameter bunches them in tight corners and stretches them on
straights, which would give a swept surface huge triangles on the fast sections and a width that
pulses through every bend.

Each control point carries a bank, the roll about the direction of travel, and a width. Both follow
the points through a smooth curve, so there is no crease at a control point. `sampleAt(distanceM,
out)` gives the position at a distance along the route with its frame: the tangent, the surface
normal after banking, and the right-hand direction. The frame is carried along from the previous
sample, never rebuilt from world up, so it cannot flip when the route climbs vertically.

## A ribbon

```ts sample=snippets/splines.ts#ribbon
/** A slab swept along the route, with one gap a player has to jump. */
export function buildRoute(renderer: RendererApi) {
  const holes = [{ fromM: 70, toM: 78 }];
  const { mesh, colliders } = buildRibbon(route, {
    color: [0.36, 0.38, 0.44],
    stepM: 1,
    thicknessM: 0.6,
    holes,
  });
  const surface = new RibbonSurface(route, { holes });
  return { mesh: renderer.createMesh(mesh), colliders, surface };
}
```

`buildRibbon` sweeps a closed slab along the spline and returns mesh data and colliders built from
the same corners, so what you see is what you hit. **Holes** are stretches where the surface isn't
there; geometry and colliders both respect them, because a gap that is drawn but still solid looks
like a jump and plays like a floor.

The options build more than a road: `edgeBandM` and `edgeSide` build only a strip along one edge,
`lateralFromM` and `lateralToM` a band between two offsets, `liftM` raises it, so a kerb or a painted
line is another ribbon over the same spline. `shade` varies the colour per cross-section, and
`fromM` and `toM` build one stretch.

## The ground on a route

```ts sample=snippets/splines.ts#surface
const hit = createSurfaceHit();

/** Where the ground is in a column, and where along the route that is. */
export function groundUnder(
  surface: RibbonSurface,
  x: number,
  z: number,
  y: number,
): number | null {
  if (!surface.sample(x, z, hit, y)) return null; // over a gap, or off the route
  // hit.distanceM is how far along, hit.lateralM how far off the centre line, hit.normal* the face.
  return hit.y;
}
```

`RibbonSurface` answers the question a character controller and a vehicle actually ask: in this
column, where is the surface, and which way does it face? It answers with the exact banked surface,
not the colliders' boxes, whose flat tops sit at the height of the highest corner. It also says how
far along the route the point is, how far off the centre line, and how much width is left before
the edge, which is most of what a racing game's rules need.

A query costs a grid lookup and a fixed number of Newton steps. The count is fixed so that it is the
same on every machine, which [determinism](../concepts/determinism.md) needs.

`RibbonSurface` is one kind of `GroundSurface`. `BoxSurface` is another, for flat pads;
`heightSurface` wraps a function of your own, or several stacked, so a road can pass under a road;
`colliderSurface` turns a set of colliders into ground; and `CompositeSurface` asks several and
keeps the best answer. The character controller and the vehicle both take one as their `ground`.

## Lines with real width

<!-- run: lines -->

WebGL2 draws one-pixel lines on almost every driver, and WebGPU draws no wide lines at all, so the
engine expands each segment into a quad that faces the camera.

```ts sample=lines/main.ts#buffer
/** One stroke of 220 segments, allocated once. `capacity` is segments, not points. */
const POINTS = 221;
const segments = createLineSegments(POINTS - 1);
const batch = stage.renderer.createLines(POINTS - 1, 'example-trail');
const path = new Float32Array(POINTS * 3);
```

A segment buffer and a line batch are allocated once, at a fixed capacity. `capacity` counts
segments, one fewer than the points that make them.

```ts sample=lines/main.ts#draw
segments.count = setPolyline(segments, path, POINTS);

stage.renderer.beginFrame(CLEAR);
stage.renderer.bindMeshPass(stage.camera, DAYLIGHT);
stage.renderer.drawMesh(ground, still.worldMatrix);
stage.renderer.drawLines(
  batch,
  segments,
  still.worldMatrix,
  stage.camera,
  DAYLIGHT,
  STROKE,
  width,
  1,
  softness,
  /* The floor: at least two millimetres of half-width per metre away, about a pixel. */
  0.002,
);
```

`setPolyline` rewrites the buffer in place from a flat list of points and returns how many segments
are live. `drawLines` takes the batch, the segments, a model matrix, the camera, the environment,
then a colour, **half the width in metres**, an opacity, an edge softness, and a minimum half-width
per metre of distance, which stops a far stroke from thinning below a pixel and flickering. An
`additive` argument makes a stroke add light instead of covering what is behind it.

### Corners, ends and one colour

Segments that follow one another, each starting exactly where the last one ended, are drawn as **one
stroke**, which is what `setPolyline` writes. Its corners are filled and round, its ends are square at
the last point, and every pixel is covered once. So a line at half opacity is one colour from end to
end, at its corners and where it runs back over itself.

```ts sample=snippets/splines.ts#stroke
/** A route painted on the floor: mitred corners, round ends, flat rather than facing the camera. */
const PAINTED: LineStroke = { join: 'miter', cap: 'round', normal: [0, 1, 0] };
const CORNERS = new Float32Array([0, 0.02, 0, 4, 0.02, 0, 4, 0.02, 3, 1, 0.02, 3]);

export function paintRoute(renderer: RendererApi) {
  /* Four corners and closed, so four segments: one more than the same points left open. */
  const segments = createLineSegments(4);
  const lines = renderer.createLines(4, 'route');
  return (camera: Camera, env: Environment, floor: SceneNode, closed: boolean): void => {
    setPolyline(segments, CORNERS, 4, { closed });
    /* A quarter of a metre wide, so 0.125 either side, at half opacity: one colour throughout. */
    renderer.drawLines(
      lines,
      segments,
      floor.worldMatrix,
      camera,
      env,
      [0.2, 0.7, 1],
      0.125,
      0.5,
      0,
      0,
      false,
      PAINTED,
    );
  };
}
```

The last argument of `drawLines` says how the stroke is drawn:

| Field        | Values                          | What it does                                                         |
| ------------ | ------------------------------- | -------------------------------------------------------------------- |
| `join`       | `'round'`, `'miter'`, `'bevel'` | The outside of a corner. Round by default.                           |
| `miterLimit` | a number, 4 by default          | How many half-widths a mitre may reach before it is cut to a bevel.  |
| `cap`        | `'butt'`, `'round'`, `'square'` | An end: at the point, a half disc past it, or a half square past it. |
| `normal`     | a unit vector, in world space   | Lays the stroke flat in that plane, instead of facing the camera.    |

`setPolyline` with `{ closed: true }` runs the last point back to the first and joins them, so a ring
has no ends. It takes one segment more than the open line, so give the buffer and the batch room.

Two strokes are still two things: each blends over what is behind it, the other included. One stroke
that crosses itself only as the camera sees it, such as a spiral seen from the side, blends where one
part is behind another. A stroke packed so densely that more than 32 of its segments cover one pixel
can show a darker patch there when it is translucent.

An opaque, hard-edged stroke costs next to nothing on the CPU, however often it changes. One that is
translucent, soft or additive also works out which of its segments overlap, in each frame its points
change: about 0.1 ms for 220 segments and 2 ms for 2,000 on a desktop, and nothing while it stands
still.

Lines are blended and fogged like anything else in the world. For a stroke that is light itself, an arc
or a beam, see [Particles and effects](particles.md), which draws bolts.
