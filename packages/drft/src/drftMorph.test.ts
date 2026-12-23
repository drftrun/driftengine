/** How far a target turns the skin and which way it goes round are kept in a file, and one who does not know of either reads the rest. */
import { expect, it } from 'vitest';
import { readDrft } from './drftRead.ts';
import { DrftStream } from './drftStream.ts';
import { withMorphParts } from './drftMorph.ts';
import type { DrftMorphArcs, DrftMorphTurns } from './drftMorph.ts';
import { writeDrft } from './drftWrite.ts';
import { validateMeshData } from './meshData.ts';
import type { MeshData } from './meshData.ts';

/** Three corners, a target each of two numbers of its own, and a way round the second. */
const face = (more: Partial<MeshData> = {}): MeshData => ({
  positions: new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]),
  normals: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]),
  colors: new Float32Array(9).fill(1),
  emissive: new Float32Array(3),
  indices: new Uint32Array([0, 1, 2]),
  morphTargetCount: 3,
  morphTargets: Float32Array.from({ length: 27 }, (_, i) => i),
  morphNames: ['smile', 'blink'],
  morphArcs: [1],
  ...more,
});
const turns = Float32Array.from({ length: 27 }, (_, i) => (i - 13) / 26);

it('A FILE KEEPS THEM: the ways round as they were, and the turns to a thousandth of the widest', () => {
  const [mesh] = readDrft(writeDrft({ meshes: [face({ morphNormals: turns })] })).meshes;
  expect(mesh?.morphTargetCount).toBe(3);
  expect(mesh?.morphArcs).toEqual([1]);
  expect(mesh?.morphNames).toEqual(['smile', 'blink']);
  expect(Array.from(mesh?.morphTargets ?? [])).toEqual(Array.from(face().morphTargets ?? []));
  turns.forEach((each, i) => {
    const got = mesh?.morphNormals?.[i] as number;
    expect(Math.abs(got - each)).toBeLessThan(0.5 / 511 + 1e-6);
  });
  /* The widest and none at all come back to the bit, so that a device counts the same steps again. */
  expect(mesh?.morphNormals?.[0]).toBe(-0.5);
  expect(mesh?.morphNormals?.[13]).toBe(0);
});

it('has nothing to say of a mesh that says nothing, and says it of one whose targets turn none', () => {
  const [quiet, none] = readDrft(
    writeDrft({ meshes: [face(), face({ morphNormals: null })] }),
  ).meshes;
  expect(quiet && 'morphNormals' in quiet).toBe(false);
  expect(none?.morphNormals).toBeNull();
});

it('LEAVES THE TARGETS WITH A WEIGHT WHERE A READER BEFORE IT LOOKS FOR THEM, and no more of them', () => {
  const bytes = new Uint8Array(writeDrft({ meshes: [face({ morphNormals: turns })] }));
  /* What such a reader does: both chunks are codes it has never heard of. */
  const text = new TextDecoder('latin1').decode(bytes);
  for (const code of ['MNRM', 'MARC']) {
    let at = text.indexOf(code);
    expect(at).toBeGreaterThan(0);
    for (; at >= 0; at = text.indexOf(code, at + 1)) bytes.set([0x7a, 0x7a, 0x7a, 0x7a], at);
  }
  const [old] = readDrft(bytes.buffer).meshes;
  expect(old?.morphTargetCount).toBe(2);
  /* The first two of each vertex' three. */
  expect(Array.from(old?.morphTargets?.subarray(0, 12) ?? [])).toEqual([
    0, 1, 2, 3, 4, 5, 9, 10, 11, 12, 13, 14,
  ]);
  expect(old?.morphArcs).toBeUndefined();
});

it('streams them as they come, to be put to the mesh they name', () => {
  const heard: { arcs: DrftMorphArcs[]; turns: DrftMorphTurns[] } = { arcs: [], turns: [] };
  const { morphTargets: _, morphTargetCount: __, morphArcs: ___, ...plain } = face();
  const stream = new DrftStream({
    onMorphArcs: (one) => heard.arcs.push(one),
    onMorphTurns: (one) => heard.turns.push(one),
  });
  stream.push(new Uint8Array(writeDrft({ meshes: [plain, face({ morphNormals: turns })] })));
  stream.end();
  expect(heard.arcs.map(({ mesh, of }) => [mesh, of])).toEqual([[1, [1]]]);
  expect(heard.turns.map(({ mesh }) => mesh)).toEqual([1]);
});

it('is nobody’s where it is for other targets than the mesh has, and refused where it ends early', () => {
  const mesh = face({ morphArcs: undefined });
  expect(withMorphParts(mesh, undefined, { mesh: 0, turns: new Float32Array(9) })).toBe(mesh);
  expect(() =>
    withMorphParts(mesh, { mesh: 0, of: [0], deltas: new Float32Array(3) }, undefined),
  ).toThrow(/MARC of mesh 0/);
});

it('refuses a mesh whose turns are not laid out as its targets are, or whose way round is of none', () => {
  expect(() => validateMeshData(face({ morphNormals: new Float32Array(9) }))).toThrow(
    /morphNormals has 9/,
  );
  expect(() => validateMeshData(face({ morphArcs: [2] }))).toThrow(/names target 2/);
});
