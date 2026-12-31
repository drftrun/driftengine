import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { expect, it } from 'vitest';
import { drftToGlb } from '@driftengine/assets';
import { readDrft, writeDrft } from '@driftengine/drft';
import type { MeshData } from '@driftengine/drft';
import { ball } from '../../test/model.ts';
import { heardBy } from '../voice.ts';
import { bakeFile } from './bake.ts';

/** A ball whose triangles lie in no order a device would like, as a tool may leave them. */
const shuffled = (): MeshData => {
  const mesh = ball();
  const count = mesh.indices.length / 3;
  const indices = new Uint32Array(mesh.indices.length);
  for (let t = 0; t < count; t++)
    indices.set(mesh.indices.subarray(((t * 577) % count) * 3, ((t * 577) % count) * 3 + 3), t * 3);
  return { ...mesh, indices };
};
const root = mkdtempSync(path.join(tmpdir(), 'exact-'));
const at = (name: string): string => path.join(root, name);
const upright = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const joint = (name: string, parent: number) => ({
  name,
  parent,
  translation: [0, 0, 0] as const,
  rotation: [0, 0, 0, 1] as const,
  scale: [1, 1, 1] as const,
});
const skins = [
  {
    joints: [joint('root', -1), joint('head', 0)],
    inverseBind: Float32Array.from([...upright, ...upright]),
  },
];
const { glb } = drftToGlb(readDrft(writeDrft({ meshes: [shuffled()], skins })));
writeFileSync(at('ball.glb'), glb);

const baked = async (more: object) => {
  const lines: string[] = [];
  const put = (line: string): void => void lines.push(line);
  const told = await heardBy({ say: put, warn: put }, () =>
    bakeFile(at('ball.glb'), { out: at('ball.drft'), 'no-lod': true, ...more }),
  );
  const { buffer, byteOffset, length } = readFileSync(at('ball.drft'));
  const mesh = readDrft(buffer.slice(byteOffset, byteOffset + length) as ArrayBuffer).meshes[0]!;
  return { told, mesh, says: lines.join('\n') };
};

it('A BAKE SAYS WHAT COMES BACK TO THE LAST BIT and what was rounded, and by how much', async () => {
  const plain = await baked({ 'no-quantise': true });
  expect(plain.told.rounded).toEqual([]);
  expect(plain.says).toContain('every number of it comes back to the last bit');
  const packed = await baked({ pack: true, exactly: 0.001 });
  const moved = packed.told.rounded!.find(({ name }) => name === 'positions')!;
  expect(moved.by).toBeGreaterThan(0.0001);
  expect(moved.by).toBeLessThanOrEqual(0.001);
  expect(packed.told.exact).toContain('joints');
  expect(packed.says).toMatch(/rounded, by at most: .*positions 0\.001/);
});

it('A BAKE THAT GIVES VERTICES OTHER NUMBERS SAYS SO, and leaves them where it is told to', async () => {
  const source = shuffled();
  const packed = await baked({ pack: true });
  expect(packed.says).toMatch(/other numbers than in the source in 1 of 1 mesh .*--keep-order/);
  expect([...packed.mesh.indices.slice(0, 30)]).not.toEqual([...source.indices.slice(0, 30)]);
  const kept = await baked({ pack: true, 'keep-order': true });
  expect(kept.says).not.toContain('other numbers');
  expect(kept.mesh.positions.length).toBe(source.positions.length);
  /* Triangle for triangle the same three vertices, whichever of them it begins at. */
  const triangle = (indices: ArrayLike<number>, t: number): number[] =>
    [0, 1, 2].map((c) => indices[t * 3 + c]!).sort((a, b) => a - b);
  for (let t = 0; t < source.indices.length / 3; t++)
    expect(triangle(kept.mesh.indices, t)).toEqual(triangle(source.indices, t));
  source.positions.forEach((x, i) =>
    expect(Math.abs(kept.mesh.positions[i]! - x)).toBeLessThan(1e-4),
  );
});
