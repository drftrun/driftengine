import { expect, it, vi } from 'vitest';
import { drftToGlb } from '@driftengine/assets';
import { readDrft, writeDrft } from '@driftengine/drft';
import { createProject } from '@driftengine/game';
import { Session } from '../session.ts';
import { asDrft, saysOf } from './asDrft.ts';

/* Reading a model has a page's worker and canvas in it: here it is read where it stands. */
vi.mock('@driftengine/game/player', async () => {
  const { convertModel } = await import('../../../../packages/game/src/view/convert.ts');
  return { convertModel, siblingsOf: () => [] };
});

/** A sheet of so many squares a side. */
function sheet(n: number) {
  const [positions, indices]: [number[], number[]] = [[], []];
  for (let z = 0; z <= n; z += 1)
    for (let x = 0; x <= n; x += 1) positions.push(x / n, Math.sin(x) * 0.01, z / n);
  for (let z = 0; z < n; z += 1)
    for (let x = 0; x < n; x += 1) {
      const i = z * (n + 1) + x;
      indices.push(i, i + n + 1, i + 1, i + 1, i + n + 1, i + n + 2);
    }
  const count = positions.length / 3;
  return {
    positions: Float32Array.from(positions),
    normals: Float32Array.from({ length: count * 3 }, (_, i) => (i % 3 === 1 ? 1 : 0)),
    colors: new Float32Array(count * 3).fill(1),
    emissive: new Float32Array(count),
    indices: Uint32Array.from(indices),
  };
}

it('A MODEL MADE OURS IS SMALLER, stays on whoever wears it, and is what it was one step back', async () => {
  const glb = new Blob([drftToGlb(readDrft(writeDrft({ meshes: [sheet(60)] }))).glb.slice()]);
  const data = createProject('Test');
  data.assets['assets/hut.glb'] = { kind: 'model', size: glb.size };
  const main = data.scenes['main'];
  if (main === undefined) throw new Error('no scene');
  main.entities['hut'] = { name: 'Hut', components: { model: { file: 'assets/hut.glb' } } };
  const kept = { putAsset: async () => {}, put: async () => {}, save: async () => {} };
  const session = new Session(
    kept as never,
    { id: 'x', name: 'Test', updated: 0, cover: null, data },
    new Map([['assets/hut.glb', glb]]),
  );
  const made = await asDrft(session, 'assets/hut.glb');
  expect(made?.path).toBe('assets/hut.drft');
  expect(made?.after).toBeLessThan((made?.before ?? 0) * 0.6);
  expect(session.project.scenes['main']?.entities['hut']?.components?.['model']?.['file']).toBe(
    'assets/hut.drft',
  );
  expect(session.project.assets['assets/hut.glb']).toBeUndefined();
  const file = session.assets.get('assets/hut.drft');
  expect(file?.size).toBe(session.project.assets['assets/hut.drft']?.size);
  expect(readDrft(await (file as Blob).arrayBuffer()).meshes[0]?.indices.length).toBe(60 * 60 * 6);
  expect(saysOf(made as never)).toMatch(/^It is hut\.drft now, and \d+(\.\d)? .B where it was/);
});
