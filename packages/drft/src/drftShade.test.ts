import { MeshBuilder } from '@driftengine/core';
import { expect, test } from 'vitest';
import { DrftStream, readDrft, writeDrft } from './index.ts';
import type { DrftMaterial } from './index.ts';

const builder = new MeshBuilder();
builder.addBox([0, 0, 0], [1, 1, 1], [1, 1, 1]);
const mesh = builder.build();
const [plain] = readDrft(writeDrft({ meshes: [mesh], materials: undefined })).materials;
const of = (over: Partial<DrftMaterial>): DrftMaterial => ({
  ...({
    name: '',
    color: [1, 1, 1],
    specular: 0.5,
    roughness: 0.5,
    emissive: 0,
    emissiveColor: [0, 0, 0],
    opacity: 1,
    albedo: -1,
    normalMap: -1,
    ormMap: -1,
    emissiveMap: -1,
    roughnessScale: 1,
    metallicScale: 1,
    occlusionStrength: 0,
    reflectivity: 0,
    cutout: 0,
  } as DrftMaterial),
  ...plain,
  ...over,
});
const materials = [
  of({ name: 'coat' }),
  of({
    name: 'skin',
    shade: { kind: 'skin', scatterColor: [0.75, 0.5, 0.25], radius: 0.0078125, transmission: 0.25 },
  }),
  of({
    name: 'hair',
    shade: { kind: 'hair', shift: 0.0625, scatter: 0.5, backlit: 0.375, map: 0 },
  }),
];
const textures = [
  { name: 'way', codec: 0, width: 1, height: 1, bytes: new Uint8Array([1, 2, 3, 255]) },
];
const file = writeDrft({ meshes: [mesh, mesh, mesh], materials, textures });

test('SKIN AND HAIR ARE SAID IN THE FILE, each with its own material, read whole or as it comes', () => {
  const shades = (all: readonly DrftMaterial[]) => all.map(({ shade }) => shade ?? null);
  const wanted = [null, materials[1]?.shade, materials[2]?.shade];
  expect(shades(readDrft(file).materials)).toEqual(wanted);
  const seen: DrftMaterial[] = [];
  const stream = new DrftStream({ onMaterials: (all) => void seen.push(...all) });
  const bytes = new Uint8Array(file);
  for (let at = 0; at < bytes.length; at += 1000) stream.push(bytes.slice(at, at + 1000));
  expect(shades(seen)).toEqual(wanted);
});

test('a file with neither costs nothing for it, and hair whose picture is not there is refused', () => {
  const none = writeDrft({ meshes: [mesh], materials: [of({})] });
  expect(readDrft(none).materials[0]).not.toHaveProperty('shade');
  expect(() => readDrft(writeDrft({ meshes: [mesh, mesh, mesh], materials }))).toThrow(
    /strands texture 0 and the file carries 0/,
  );
});

test('A SKELETON WITH ITS MOVEMENTS AND NOBODY ON IT IS A FILE', () => {
  const skin = {
    joints: [{ name: 'hips', parent: -1 }],
    inverseBind: new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, -1, 0, 1]),
  };
  const read = readDrft(
    writeDrft({
      meshes: [],
      skins: [skin],
      clips: [{ name: 'still', durationSec: 1, tracks: [] }],
    }),
  );
  expect(read.skins[0]?.joints[0]?.name).toBe('hips');
  expect(read.clips[0]?.name).toBe('still');
});
