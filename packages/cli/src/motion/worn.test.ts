import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { bindPose } from '@driftengine/animation';
import { writeDrft } from '@driftengine/drft';
import type { AnimationClip, DrftMaterial, DrftSkin, MeshData } from '@driftengine/drft';
import { personModel } from '@driftengine/game';
import { afterAll, expect, test } from 'vitest';
import { runTask } from '../run.ts';
import { worn } from '../tasks/worn.ts';
import { wornThrough } from './worn.ts';

/* An arm of two bones that hangs down, and a sleeve half a centimetre outside of it. */
const skin: DrftSkin = {
  joints: [
    { name: 'upper', parent: -1 },
    { name: 'fore', parent: 0 },
  ],
  inverseBind: new Float32Array([
    1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, -1, 0, 1, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, -0.7, 0,
    1,
  ]),
};
const rest = bindPose(skin.joints, skin.inverseBind);
/** A tube from a metre down to 0.4, `wide` across half of it, and how much of each ring the forearm has. */
function tube(wide: number, share: (y: number) => number): MeshData {
  const [rings, sides] = [25, 16];
  const [positions, normals, joints, weights, indices] = [[], [], [], [], []] as number[][];
  for (let r = 0; r < rings; r += 1)
    for (let s = 0; s < sides; s += 1) {
      const y = 1 - (0.6 * r) / (rings - 1);
      const a = (s / sides) * Math.PI * 2;
      positions!.push(Math.cos(a) * wide, y, Math.sin(a) * wide);
      normals!.push(Math.cos(a), 0, Math.sin(a));
      joints!.push(0, 1, 0, 0);
      weights!.push(1 - share(y), share(y), 0, 0);
      if (r === 0) continue;
      const [a0, b0, a1, b1] = [
        (r - 1) * sides + s,
        (r - 1) * sides + ((s + 1) % sides),
        r * sides + s,
        r * sides + ((s + 1) % sides),
      ];
      indices!.push(a0, b0, a1, b0, b1, a1);
    }
  const n = positions!.length / 3;
  return {
    positions: new Float32Array(positions!),
    normals: new Float32Array(normals!),
    colors: new Float32Array(n * 3).fill(1),
    emissive: new Float32Array(n),
    joints: new Float32Array(joints!),
    weights: new Float32Array(weights!),
    indices: new Uint32Array(indices!),
  };
}
const eased = (y: number): number => Math.max(0, Math.min(1, (0.74 - y) / 0.08));
const bends: AnimationClip = {
  name: 'bends',
  durationSec: 1,
  tracks: [
    {
      joint: 1,
      path: 'rotation',
      times: new Float32Array([0, 1]),
      values: new Float32Array([0, 0, 0, 1, -Math.sin(0.6), 0, 0, Math.cos(0.6)]),
    },
  ],
};
const over = (sleeve: MeshData, clips = [bends]) =>
  wornThrough(
    skin,
    rest,
    [{ name: 'skin', mesh: tube(0.04, eased) }],
    [{ name: 'sleeve', mesh: sleeve }],
    clips,
  );

test('A SLEEVE THAT FOLLOWS ITS ARM IS WELL, and one that does not has the arm through it, at the moment it is worst', () => {
  expect(over(tube(0.045, eased)).filter(({ kind }) => kind !== 'stretched')).toEqual([]);
  /* Held by the forearm a hand's breadth too late. */
  const found = over(tube(0.045, (y) => eased(y + 0.1)));
  const through = found.find(({ kind }) => kind === 'skin through cloth')!;
  expect(through.part).toBe('sleeve');
  expect(through.seconds).toBeGreaterThan(0.3);
  expect(through.much).toBeGreaterThan(10);
  expect(through.says).toMatch(
    /^bends at \d\.\d\d s: skin is \d+\.\d mm through sleeve, at the (upper|fore)$/,
  );
});

test('cloth that is held at one end by nobody is stretched, and says how far', () => {
  const caught = tube(0.045, (y) => (y < 0.5 ? 0 : eased(y)));
  const [worst] = over(caught).filter(({ kind }) => kind === 'stretched');
  expect(worst?.much).toBeGreaterThan(3);
  expect(over(tube(0.045, eased), [{ ...bends, tracks: [] }])).toEqual([]);
});

test('TWO THAT ARE WORN OVER EACH OTHER GO THROUGH EACH OTHER, and it says which through which', () => {
  const [shirt, coat] = [tube(0.045, eased), tube(0.05, eased)];
  /* Under a coat whose elbow bends a hand's breadth too late. */
  const late = tube(0.05, (y) => eased(y + 0.1));
  const both = (outer: MeshData) =>
    wornThrough(
      skin,
      rest,
      [{ name: 'skin', mesh: tube(0.04, eased) }],
      [
        { name: 'shirt', mesh: shirt },
        { name: 'coat', mesh: outer },
      ],
      [bends],
    ).filter(({ kind }) => kind === 'cloth through cloth');
  expect(both(coat)).toEqual([]);
  const [worst] = both(late);
  expect(worst?.part).toBe('coat');
  expect(worst?.says).toMatch(/: shirt is \d+\.\d mm through coat, at the (upper|fore)$/);
});

test('A THREAD THAT WAS NEXT TO NOTHING AND IS DRAWN OUT IS TOLD: gathered cloth tears where nobody looked', () => {
  /* Two corners half a millimetre from each other, of which one goes with the forearm and one does not. */
  const torn = tube(0.045, eased);
  const own = 12 * 16;
  torn.positions.set(
    [torn.positions[own * 3]!, torn.positions[own * 3 + 1]! + 0.0245, torn.positions[own * 3 + 2]!],
    own * 3,
  );
  torn.weights!.set([1, 0], own * 4);
  torn.weights!.set([0, 1], (own - 16) * 4);
  const found = over(torn).filter(({ kind }) => kind === 'stretched');
  expect(found[0]?.much).toBeGreaterThan(2);
});

const home = mkdtempSync(path.join(tmpdir(), 'worn-'));
afterAll(() => rmSync(home, { recursive: true, force: true }));
/**
 * Somebody of whom there is an arm, whose elbow bends, and what is round it: a sleeve half a centimetre off that is held by the hips and stays where it was,
 * or something loose a foot before it, that hangs on the arm and on the hips by turns.
 */
async function dressed(file: string, how: 'stays' | 'loose'): Promise<void> {
  const { notes: _, ...made } = await personModel(
    { body: 'simple' },
    { solid: false, png: () => new Uint8Array() },
  );
  const at = (made.materials ?? []).findIndex(({ name }) => name === 'skin');
  const all = made.meshes[at] as MeshData;
  const surface = made.materials?.[at] as DrftMaterial;
  const named = (name: string): number =>
    made.skins![0]!.joints.findIndex((joint) => joint.name === name);
  const [upper, elbow] = [named('leftUpperArm'), named('leftLowerArm')];
  const isArm = (corner: number): boolean =>
    [0, 1, 2, 3].some(
      (q) =>
        all.weights![corner * 4 + q]! > 0.4 &&
        [upper, elbow].includes(all.joints![corner * 4 + q]!),
    );
  const indices = all.indices.filter((_, i) => {
    const first = i - (i % 3);
    return [0, 1, 2].every((k) => isArm(all.indices[first + k]!));
  });
  const own: MeshData = { ...all, indices };
  const isHeld = (corner: number): boolean => how === 'stays' || corner % 2 === 0;
  const round: MeshData = {
    ...own,
    positions: own.positions.map((x, i) =>
      how === 'stays' ? x + own.normals[i]! * 0.005 : i % 3 === 2 ? x + 0.3 : x,
    ),
    joints: own.joints!.map((joint, i) => (isHeld(Math.floor(i / 4)) ? 0 : joint)),
    weights: own.weights!.map((w, i) => (isHeld(Math.floor(i / 4)) ? (i % 4 === 0 ? 1 : 0) : w)),
  };
  const values = new Float32Array([0, 0, 0, 1, -Math.sin(0.8), 0, 0, Math.cos(0.8)]);
  const bend: AnimationClip = {
    ...bends,
    tracks: [{ ...bends.tracks[0]!, joint: elbow, values }],
  };
  writeFileSync(
    path.join(home, file),
    new Uint8Array(
      writeDrft({
        ...made,
        meshes: [own, round],
        materials: [surface, { ...surface, name: 'sleeve' }],
        clips: [bend],
      }),
    ),
  );
}

test('SKIN THROUGH CLOTH ENDS WITH 1, so that a build stops there, and with 0 for whoever only wants it said', async () => {
  await dressed('bad.drft', 'stays');
  const ran = async (file: string, options = {}) =>
    await runTask(worn, { given: [file], options, root: home });
  const bad = await ran('bad.drft');
  expect(bad.error).toBeUndefined();
  expect(bad.warnings.join('\n')).toMatch(/skin is \d+\.\d mm through sleeve/);
  expect(bad.answer['wrong']).toBeGreaterThan(0);
  expect([bad.ok, bad.code]).toEqual([false, 1]);
  /* The same is said, and the same is answered. */
  const said = await ran('bad.drft', { report: true });
  expect([said.ok, said.code]).toEqual([true, 0]);
  expect([said.warnings, said.answer]).toEqual([bad.warnings, bad.answer]);
}, 60_000);

test('cloth that only stretches is said and is not wrong: all that is skinned does where a limb bends', async () => {
  await dressed('good.drft', 'loose');
  const good = await runTask(worn, { given: ['good.drft'], options: {}, root: home });
  expect(good.error).toBeUndefined();
  expect((good.answer['found'] as { kind: string }[]).map(({ kind }) => kind)).toContain(
    'stretched',
  );
  expect(good.answer['wrong']).toBe(0);
  expect([good.ok, good.warnings]).toEqual([true, []]);
  expect(good.said.join('\n')).toMatch(/stretched/);
}, 60_000);
