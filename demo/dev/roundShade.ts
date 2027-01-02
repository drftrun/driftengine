/**
 * Round things of few sides and a crumpled sheet in a high sun, with the shadow of a beam across them: what a surface's own shade is followed by.
 *
 *     /roundShade.html?backend=webgl2&sun=68,40&from=0
 *
 * From left to right columns of 6, 8, 12 and 24 sides, a ball of few, a sheet whose triangles stand askew. All have the normals of the round thing. A flat side has to be free of dark ribs and
 * the sheet of bright triangles; the two are wanted of one rule. `sun` is how high it stands and from where, in degrees. Nothing under `src/` may import this.
 */
import {
  Camera,
  computeLightMatrix,
  createEnvironment,
  createRenderer,
} from '../../packages/core/src/index';
import { mat4 } from 'gl-matrix';
import type { MeshData } from '../../packages/core/src/index';
import { DEV_RENDERER, askedQuality } from './askedQuality';

const asked = new URLSearchParams(location.search);
const positions: number[] = [];
const normals: number[] = [];
const indices: number[] = [];

/** A grid of points, each with where it faces, as triangles that face that way. */
function grid(
  rows: number,
  columns: number,
  at: (r: number, c: number) => readonly [readonly number[], readonly number[]],
): void {
  const from = positions.length / 3;
  for (let r = 0; r <= rows; r += 1)
    for (let c = 0; c <= columns; c += 1) {
      const [p, n] = at(r, c);
      positions.push(...p);
      normals.push(...n);
    }
  for (let r = 0; r < rows; r += 1)
    for (let c = 0; c < columns; c += 1) {
      const i = from + r * (columns + 1) + c;
      const j = i + columns + 1;
      indices.push(i, j, i + 1, i + 1, j, j + 1);
    }
}
const column = (x: number, sides: number): void =>
  grid(1, sides, (r, c) => {
    const turn = (c / sides) * Math.PI * 2 + 0.2;
    const n = [Math.sin(turn), 0, Math.cos(turn)];
    return [[x + (n[0] as number) * 0.35, 2.4 - r * 2.4, (n[2] as number) * 0.35], n];
  });
[6, 8, 12, 24].forEach((sides, i) => column(-2.9 + i * 1.05, sides));
/* A ball. */
grid(8, 12, (r, c) => {
  const [up, turn] = [(r / 8) * Math.PI, (c / 12) * Math.PI * 2];
  const n = [Math.sin(up) * Math.sin(turn), Math.cos(up), Math.sin(up) * Math.cos(turn)];
  return [[1.45 + (n[0] as number) * 0.5, 1.2 + (n[1] as number) * 0.5, (n[2] as number) * 0.5], n];
});
/* A belly: half a barrel whose points stand in and out by a few millimetres, with the normals of the barrel. */
let dice = 7;
const roll = (): number => {
  dice = (Math.imul(dice, 1664525) + 1013904223) >>> 0;
  return dice / 4294967296 - 0.5;
};
grid(40, 30, (r, c) => {
  const turn = (c / 30 - 0.5) * 2.6;
  const out = 0.35 + roll() * 0.018;
  const n = [Math.sin(turn), 0, Math.cos(turn)];
  return [[2.75 + (n[0] as number) * out, 1.7 - r * 0.022, (n[2] as number) * out], n];
});
/**
 * With `?rock=1.6` alone in the picture: a rock so many metres across of a few large sides, each point pushed in or out, with the normals of what is round. Its sides lie thirteen to twenty-six degrees off
 * those near their corners and not in their middle, and a read never leaves one: shade has to lie on it evenly, with no edge across a side.
 */
const rock = Number(asked.get('rock') ?? 0);
if (rock > 0) {
  positions.length = 0;
  normals.length = 0;
  indices.length = 0;
  const [rows, columns] = [6, 9];
  const outs = Array.from({ length: (rows + 1) * columns }, () => 1 + roll() * 0.3);
  const spot = (r: number, c: number): number[] => {
    const [up, turn] = [(r / rows) * Math.PI, (c / columns) * Math.PI * 2];
    const out =
      (rock / 2) *
      (outs[r === 0 || r === rows ? r * columns : r * columns + (c % columns)] as number);
    return [
      Math.sin(up) * Math.sin(turn) * out,
      1.2 + Math.cos(up) * out,
      Math.sin(up) * Math.cos(turn) * out,
    ];
  };
  const sides = new Map<string, number[]>();
  const of = (r: number, c: number): string =>
    r === 0 || r === rows ? `${r}` : `${r},${c % columns}`;
  const face = (...corners: readonly (readonly [number, number])[]): void => {
    const [a, b, d] = corners.map(([r, c]) => spot(r, c)) as [number[], number[], number[]];
    const [u, v] = [
      b.map((x, i) => x - (a[i] as number)),
      d.map((x, i) => x - (a[i] as number)),
    ] as [number[], number[]];
    const n = [0, 1, 2].map(
      (i) =>
        (u[(i + 1) % 3] as number) * (v[(i + 2) % 3] as number) -
        (u[(i + 2) % 3] as number) * (v[(i + 1) % 3] as number),
    );
    for (const [r, c] of corners) {
      const sum = sides.get(of(r, c)) ?? [0, 0, 0];
      sides.set(
        of(r, c),
        sum.map((x, i) => x + (n[i] as number)),
      );
    }
  };
  for (let r = 0; r < rows; r += 1)
    for (let c = 0; c < columns; c += 1) {
      face([r, c], [r + 1, c], [r, c + 1]);
      face([r, c + 1], [r + 1, c], [r + 1, c + 1]);
    }
  grid(rows, columns, (r, c) => {
    const n = sides.get(of(r, c)) as number[];
    const long = Math.hypot(...n);
    return [spot(r, c), n.map((x) => x / long)];
  });
}
/** A box of six sides. */
function box([x, y, z]: readonly number[], [w, h, d]: readonly number[]): void {
  for (const axis of [0, 1, 2])
    for (const way of [-1, 1]) {
      const [u, v] = [(axis + 1) % 3, (axis + 2) % 3];
      grid(1, 1, (r, c) => {
        const n = [0, 0, 0];
        n[axis] = way;
        const p = [0, 0, 0];
        p[axis] = way;
        p[u] = (r * 2 - 1) * way;
        p[v] = c * 2 - 1;
        return [
          [
            (x as number) + ((p[0] as number) * (w as number)) / 2,
            (y as number) + ((p[1] as number) * (h as number)) / 2,
            (z as number) + ((p[2] as number) * (d as number)) / 2,
          ],
          n,
        ];
      });
    }
}
box([0, -0.1, 0], [40, 0.2, 40]);
if (rock === 0) {
  box([-0.9, 2.75, 0.75], [5.6, 0.12, 0.3]);
  /* As near before the sheet as a chest is before a belly. */
  box([2.75, 1.73, 0.3], [0.8, 0.04, 0.3]);
}

async function main(): Promise<void> {
  const canvas = document.querySelector('canvas') as HTMLCanvasElement;
  const { renderer, backend } = await createRenderer(
    canvas,
    { directionalShadows: true, ...askedQuality() },
    DEV_RENDERER,
  );
  renderer.resize();
  const count = positions.length / 3;
  const data: MeshData = {
    positions: new Float32Array(positions),
    normals: new Float32Array(normals),
    colors: new Float32Array(count * 3).fill(0.6),
    emissive: new Float32Array(count),
    indices: new Uint32Array(indices),
  };
  const mesh = renderer.createMesh(data);
  const [high = 68, from = 40] = (asked.get('sun') ?? '')
    .split(',')
    .filter(Boolean)
    .map((x) => (Number(x) * Math.PI) / 180);
  const sun: [number, number, number] =
    asked.get('sun') === null
      ? [0.241, 0.927, 0.287]
      : [Math.cos(high) * Math.sin(from), Math.sin(high), Math.cos(high) * Math.cos(from)];
  const env = createEnvironment({ fogDensity: 0 });
  env.directionalDir = sun;
  env.directionalColor = [1.5, 1.45, 1.35];
  env.ambient = [0.22, 0.25, 0.3];
  env.shadowStrength = 1;
  const light = mat4.create();
  const still = mat4.create();
  env.lightViewProj = light;
  const camera = new Camera();
  camera.fovYDeg = 34;
  camera.near = 0.1;
  camera.far = 100;
  camera.position[1] = 1.5;
  camera.position[2] = 7;
  camera.lookAt(0, 1.2, 0);
  let count60 = 0;
  const frame = (): void => {
    requestAnimationFrame(frame);
    camera.updateMatrices(canvas.width / canvas.height);
    env.shadowDepthSpan = computeLightMatrix(
      sun,
      0,
      1,
      0,
      Number(asked.get('across') ?? 10),
      renderer.shadowMapSize,
      light,
    );
    if (renderer.beginShadowPass(light, 'static')) {
      renderer.drawShadowCasters((sink) => sink.mesh(mesh, still));
      renderer.endShadowPass();
    }
    renderer.beginFrame([0.5, 0.6, 0.75]);
    renderer.bindMeshPass(camera, env);
    renderer.drawMesh(mesh, still);
    renderer.endFrame();
    count60 += 1;
    if (count60 === 30) (globalThis as { drawnFor?: string }).drawnFor = backend;
  };
  requestAnimationFrame(frame);
}
void main();
