import type { MeshData } from '@driftengine/drft';
import { beforeAll, expect, test } from 'vitest';
import { done } from '../steps.ts';
import type { Model } from '../step.ts';
import { pointsOf } from './points.ts';

const hands = { png: () => new Uint8Array([1]) };
const bare = (look: object): Promise<Model> =>
  done(
    { meshes: [] },
    { do: 'person', look: { body: 'real', top: 'none', bottoms: 'none', hair: 'none', ...look } },
    hands,
  );
const partOf = (model: Model, name: string): MeshData =>
  model.meshes[model.materials!.findIndex((one) => one.name === name)] as MeshData;
/** One and another, and the head of the other as a sculpting tool would hand it over: ten times as large, turned a little and somewhere else. */
let [one, other, sculpt]: Model[] = [];
let theirs: MeshData;
let laid: Model;
let told = '';
beforeAll(async () => {
  [one, other] = await Promise.all([bare({ face: 3 }), bare({ face: 11, figure: 0.9 })]);
  const skin = partOf(other!, 'skin');
  const kept: number[] = [];
  for (let i = 0; i < skin.indices.length; i += 3)
    if ([0, 1, 2].every((k) => skin.positions[skin.indices[i + k]! * 3 + 1]! > 1.42))
      kept.push(...skin.indices.slice(i, i + 3));
  theirs = { ...skin, indices: Uint32Array.from(kept) };
  const [c, s] = [Math.cos(0.06), Math.sin(0.06)];
  const positions = new Float32Array(skin.positions.length);
  for (let v = 0; v < positions.length; v += 3) {
    const [x, y, z] = [skin.positions[v]!, skin.positions[v + 1]!, skin.positions[v + 2]!];
    positions.set([(x * c + z * s) * 10 + 3, y * 10 - 12, (z * c - x * s) * 10 - 1], v);
  }
  const { morphTargets: _, joints: __, weights: ___, ...plain } = theirs;
  sculpt = {
    meshes: [{ ...plain, positions }],
    materials: [{ ...other!.materials![0]!, name: 'clay', normalMap: -1 }],
  };
  const note = (line: string): void => {
    told += line;
  };
  laid = await done(
    { ...one!, levels: [] },
    { do: 'head', from: 'their.glb' },
    { ...hands, note, open: async () => sculpt! },
  );
}, 60_000);

test('THE SHARED HEAD TAKES THE SHAPE OF ANOTHER, WHATEVER THAT WAS MEASURED IN', () => {
  /* As a share of a face's height, each point of ours is now where theirs is, and it was not. */
  const shares = (mesh: MeshData): number[] => {
    const { nose, bridge, underNose, mouth, chin, underChin, leftEye, rightEye } = pointsOf(mesh);
    const tall = bridge[1] - underChin[1];
    return [
      nose[1] - underChin[1],
      underNose[1] - underChin[1],
      mouth[1] - underChin[1],
      nose[2] - bridge[2],
      chin[2] - bridge[2],
      leftEye[0] - rightEye[0],
    ].map((x) => x / tall);
  };
  const off = (model: Model): number =>
    Math.max(...shares(partOf(model, 'skin')).map((x, i) => Math.abs(x - shares(theirs)[i]!)));
  expect(off(one!)).toBeGreaterThan(0.05);
  expect(off(laid)).toBeLessThan(0.03);
  expect(told).toMatch(/half of the head is within 0\.[01]\d mm/);
});

test('a chin is under a mouth, however open that is, and an eye is not on the back of a head', () => {
  const { nose, mouth, underChin, bridge, leftEye } = pointsOf(theirs);
  expect(nose[1] - underChin[1]).toBeGreaterThan(0.05);
  expect(mouth[1]).toBeGreaterThan(underChin[1] + 0.02);
  expect(leftEye[2]).toBeGreaterThan(bridge[2] - 0.03);
});

test('A LID STILL COMES DOWN TO THE OTHER ONE', () => {
  /** The skin with its eyes shut: the first of its shapes. */
  const shut = (
    model: Model,
  ): { readonly at: Float32Array; readonly fell: (v: number) => number } => {
    const { positions, morphTargets } = partOf(model, 'skin');
    const many = morphTargets!.length / positions.length;
    const at = positions.map((x, i) => x + morphTargets![Math.floor(i / 3) * many * 3 + (i % 3)]!);
    return { at, fell: (v) => positions[v * 3 + 1]! - at[v * 3 + 1]! };
  };
  const [was, is] = [shut(one!), shut(laid)];
  const far = ({ at }: { readonly at: Float32Array }, a: number, b: number): number =>
    Math.hypot(...[0, 1, 2].map((c) => at[a * 3 + c]! - at[b * 3 + c]!));
  /* Every corner of the upper lid that lies on the lower one when it is down, and which one that is. */
  const upper: number[] = [];
  const lower: number[] = [];
  for (const v of new Set(partOf(one!, 'skin').indices)) {
    if (was.fell(v) > 0.006) upper.push(v);
    else if (Math.abs(was.fell(v)) < 0.002 && was.at[v * 3 + 1]! > 1.6 && was.at[v * 3 + 2]! > 0.09)
      lower.push(v);
  }
  let pairs = 0;
  let worst = 0;
  for (const v of upper) {
    const on = lower.reduce((best, w) => (far(was, v, w) < far(was, v, best) ? w : best));
    if (far(was, v, on) > 0.0015) continue;
    pairs += 1;
    worst = Math.max(worst, far(is, v, on));
  }
  expect(pairs).toBeGreaterThan(10);
  expect(worst).toBeLessThan(0.0022);
});

test('its eyes stay balls, and turn about their own middle', () => {
  const widths = (model: Model): number[] => {
    const { positions, joints } = partOf(model, 'eyes');
    const own = [...new Set(Array.from(positions, (_, i) => Math.floor(i / 3)))].filter(
      (v) => joints![v * 4] === joints![0],
    );
    return [0, 1, 2].map(
      (c) =>
        Math.max(...own.map((v) => positions[v * 3 + c]!)) -
        Math.min(...own.map((v) => positions[v * 3 + c]!)),
    );
  };
  const [was, is] = [widths(one!), widths(laid)];
  was.forEach((x, c) => expect(is[c]).toBeCloseTo(x, 4));
});
