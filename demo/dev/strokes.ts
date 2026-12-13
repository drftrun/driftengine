/**
 * Polylines as strokes: their corners, their ends, and every pixel covered once.
 *
 *     /strokes.html                    from above: a 1 m route with a 90 and a 150 degree turn in each
 *                                      join, a closed ring of 64 pieces, the three caps, a route out
 *                                      and back along itself, and one that crosses itself, at half
 *                                      opacity
 *     &opacity=1 &softness=0.3 &additive=1 &cap=round &cap=square &flat=0 &tilt=45
 *     &backend=webgl2
 *
 * What is right is what the request for this named: no background inside a route's outline, one colour
 * along the whole of a translucent one with its corners in it, an even ring, and a half disc at a
 * round end. `scripts/stroke-check.mjs` measures each, on both backends, against a mask of the stroke
 * worked out from its points. Nothing under `src/` may import this.
 */
import {
  Camera,
  createEnvironment,
  createLineSegments,
  createRenderer,
  setPolyline,
} from '../../packages/core/src/index';
import type { LineStroke, RendererApi } from '../../packages/core/src/index';
import { DEV_RENDERER, askedQuality } from './askedQuality';

const ASKED = new URLSearchParams(location.search);
const number = (name: string, otherwise: number): number =>
  ASKED.has(name) ? Number(ASKED.get(name)) : otherwise;
const OPACITY = number('opacity', 0.5);
const SOFTNESS = number('softness', 0);
const ADDITIVE = ASKED.get('additive') === '1';
const FLAT = ASKED.get('flat') !== '0';
const CAP = (ASKED.get('cap') ?? 'butt') as NonNullable<LineStroke['cap']>;

/** A stroke to draw: its points in metres on the floor, x then z. */
export interface Case {
  readonly name: string;
  readonly points: readonly (readonly [number, number])[];
  readonly half: number;
  readonly closed?: boolean;
  readonly stroke: LineStroke;
}

const at = (
  x: number,
  z: number,
  points: readonly (readonly [number, number])[],
): (readonly [number, number])[] => points.map(([a, b]) => [a + x, b + z] as const);
/* Forward, a right angle, then back on itself by 150 degrees. */
const turned = 2.6;
const ROUTE = [
  [0, 0],
  [turned, 0],
  [turned, 2.6],
  [turned - 2.9 * Math.sin(Math.PI / 6), 2.6 - 2.9 * Math.cos(Math.PI / 6)],
] as const;
const ring = (count: number, radius: number): [number, number][] =>
  Array.from({ length: count }, (_, i) => [
    Math.cos((i / count) * Math.PI * 2) * radius,
    Math.sin((i / count) * Math.PI * 2) * radius,
  ]);
/** A hairpin in pieces far shorter than the stroke is wide, as a position recorded walking is. */
const dense = Array.from({ length: 48 }, (_, i): [number, number] => {
  const t = i / 47;
  if (t < 0.4) return [(t / 0.4) * 2.4, 0];
  if (t < 0.6) {
    const a = ((t - 0.4) / 0.2) * Math.PI;
    return [2.4 + Math.sin(a) * 0.15, 0.15 - Math.cos(a) * 0.15];
  }
  return [2.4 * (1 - (t - 0.6) / 0.4), 0.3];
});

const CASES: readonly Case[] = [
  { name: 'round', points: at(-8, -4.4, ROUTE), half: 0.5, stroke: { join: 'round', cap: CAP } },
  { name: 'miter', points: at(-3, -4.4, ROUTE), half: 0.5, stroke: { join: 'miter', cap: CAP } },
  { name: 'bevel', points: at(2, -4.4, ROUTE), half: 0.5, stroke: { join: 'bevel', cap: CAP } },
  {
    name: 'ring',
    points: at(-6.6, 2.2, ring(64, 1.6)),
    half: 0.125,
    closed: true,
    stroke: { join: 'round' },
  },
  {
    name: 'butt',
    points: at(-4, 0.9, [
      [0, 0],
      [1.6, 0],
    ]),
    half: 0.3,
    stroke: { cap: 'butt' },
  },
  {
    name: 'cap round',
    points: at(-4, 2.1, [
      [0, 0],
      [1.6, 0],
    ]),
    half: 0.3,
    stroke: { cap: 'round' },
  },
  {
    name: 'square',
    points: at(-4, 3.3, [
      [0, 0],
      [1.6, 0],
    ]),
    half: 0.3,
    stroke: { cap: 'square' },
  },
  {
    name: 'out and back',
    points: at(-0.8, 1, [
      [0, 0],
      [3, 0],
      [3, 0.4],
      [0, 0.4],
    ]),
    half: 0.35,
    stroke: { join: 'round', cap: 'round' },
  },
  {
    name: 'crossing',
    points: at(-0.8, 2.6, [
      [0, 0],
      [3, 1.6],
      [3, 0],
      [0, 1.6],
    ]),
    half: 0.25,
    stroke: { join: 'round', cap: 'round' },
  },
  {
    name: 'dense',
    points: at(4.4, 1.4, dense),
    half: 0.5,
    stroke: { join: 'round', cap: 'round' },
  },
];

async function main(): Promise<void> {
  const canvas = document.getElementById('canvas') as HTMLCanvasElement;
  const stats = document.getElementById('stats') as HTMLElement;
  const created = await createRenderer(
    canvas,
    { sceneSamples: 4, outputTransform: 'none', ...askedQuality() },
    DEV_RENDERER,
  );
  const renderer: RendererApi = created.renderer;
  renderer.resize();
  const env = createEnvironment({ fogDensity: 0 });
  const camera = new Camera();
  camera.fovYDeg = 40;
  const tilt = (number('tilt', 0) * Math.PI) / 180;
  const away = 14.5;
  camera.position[1] = Math.cos(tilt) * away;
  camera.position[2] = Math.sin(tilt) * away;
  /* From straight above there is no up but the one given, so it is a hair off straight. */
  if (tilt === 0) camera.position[2] = 1e-3;
  camera.lookAt(0, 0, 0);
  camera.updateMatrices(canvas.width / Math.max(canvas.height, 1));
  const identity = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);

  const strokes = CASES.map((one) => {
    const capacity = one.points.length;
    const segments = createLineSegments(capacity);
    setPolyline(
      segments,
      new Float32Array(one.points.flatMap(([x, z]) => [x, 0, z])),
      one.points.length,
      { closed: one.closed === true },
    );
    return { ...one, segments, lines: renderer.createLines(capacity, `stroke.${one.name}`) };
  });
  /* Where the check finds each point of the floor, so it can work out the mask for itself. */
  const projected = new Float32Array(2);
  Object.assign(globalThis, {
    __strokes: {
      cases: CASES,
      pixel: (x: number, z: number): [number, number] => {
        camera.project(projected, x, 0, z, canvas.clientWidth, canvas.clientHeight);
        return [projected[0] as number, projected[1] as number];
      },
    },
  });

  let frames = 0;
  const frame = (): void => {
    renderer.beginFrame([0, 0, 0]);
    renderer.bindMeshPass(camera, env);
    for (const one of strokes) {
      renderer.drawLines(
        one.lines,
        one.segments,
        identity,
        camera,
        env,
        [0.8, 0.8, 0.8],
        one.half,
        OPACITY,
        SOFTNESS,
        0,
        ADDITIVE,
        FLAT ? { ...one.stroke, normal: [0, 1, 0] } : one.stroke,
      );
    }
    renderer.endFrame();
    frames += 1;
    stats.textContent = `${created.backend} · frame ${frames}`;
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

main().catch((error: unknown) => {
  (document.getElementById('stats') as HTMLElement).textContent = `failed: ${String(error)}`;
  throw error;
});
