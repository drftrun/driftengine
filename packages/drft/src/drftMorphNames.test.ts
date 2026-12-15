import { expect, it } from 'vitest';

import { readDrft } from './drftRead.ts';
import { DrftStream } from './drftStream.ts';
import type { DrftMorphNames } from './drftSkin.ts';
import { writeDrft } from './drftWrite.ts';
import type { MeshData } from './meshData.ts';

const plain = (named: boolean): MeshData => ({
  positions: new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]),
  normals: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]),
  colors: new Float32Array(9).fill(1),
  emissive: new Float32Array(3),
  indices: new Uint32Array([0, 1, 2]),
  morphTargetCount: 2,
  morphTargets: new Float32Array(18).fill(0.1),
  ...(named ? { morphNames: ['smile', 'blinkÉ'] } : {}),
});

it('A MESH’S MORPH TARGETS KEEP THEIR NAMES, read whole and as they stream, and paired with their own mesh', () => {
  /* The second mesh has the names: a reader pairing by the chunk's own place would give them to the first. */
  const bytes = writeDrft({ meshes: [plain(false), plain(true)] });
  const asset = readDrft(bytes);
  expect(asset.meshes[0]?.morphNames).toBeUndefined();
  expect(asset.meshes[1]?.morphNames).toEqual(['smile', 'blinkÉ']);
  const heard: DrftMorphNames[] = [];
  const stream = new DrftStream({ onMorphNames: (one) => heard.push(one) });
  stream.push(new Uint8Array(bytes));
  stream.end();
  expect(heard).toEqual([{ mesh: 1, names: ['smile', 'blinkÉ'] }]);
});

it('writes nothing for targets nobody named, byte for byte as before', () => {
  const unnamed = writeDrft({ meshes: [plain(false)] });
  expect(new TextDecoder('latin1').decode(new Uint8Array(unnamed))).not.toContain('MNAM');
});
