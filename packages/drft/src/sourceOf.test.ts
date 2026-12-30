import { expect, test } from 'vitest';
import { readDrft, sourceOf, writeDrft } from './index.ts';
import type { DrftMaterial, DrftSource, MeshData } from './index.ts';

const mesh: MeshData = {
  positions: new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]),
  normals: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]),
  colors: new Float32Array(9).fill(0.5),
  emissive: new Float32Array(3),
  indices: new Uint32Array([0, 1, 2]),
  lightmapUvs: new Float32Array([0, 0, 1, 0, 0, 1]),
};
const plain = {
  ...readDrft(writeDrft({ meshes: [mesh] })).materials[0],
  name: 'plain',
  color: [1, 1, 1],
  specular: 0.5,
  roughness: 0.5,
  emissive: 0,
  emissiveColor: [0, 0, 0],
  opacity: 1,
  albedo: 0,
  normalMap: -1,
  ormMap: -1,
  emissiveMap: -1,
  roughnessScale: 1,
  metallicScale: 0,
  occlusionStrength: 1,
  reflectivity: 0.5,
} as unknown as DrftMaterial;
const still = { position: [0, 0, 0], direction: [0, -1, 0], color: [1, 0.5, 0.2] } as const;
const lamp = {
  ...still,
  kind: 'point',
  name: 'lamp',
  intensity: 9,
  range: 4,
  innerConeRad: 0,
  outerConeRad: 0,
} as const;

const LEVEL: DrftSource = {
  head: { name: 'level', generator: 'test' },
  meshes: [mesh, mesh],
  materials: [plain, plain],
  textures: [{ name: 'stone', codec: 1, width: 4, height: 4, bytes: new Uint8Array(20).fill(7) }],
  nodes: [
    {
      name: 'root',
      parent: -1,
      translation: [0, 1, 0],
      rotation: [0, 0, 0, 1],
      scale: [1, 1, 1],
      mesh: 0,
      props: { kind: 'wall' },
    },
  ],
  instances: [
    { mesh: 1, transforms: new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 4, 0, 0, 1]) },
  ],
  substances: [{ material: 1, substance: 'granite' }],
  lights: [lamp],
  colliders: [new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1])],
  lods: [mesh],
  levels: [new Uint8Array(writeDrft({ meshes: [mesh] }))],
  data: [{ name: 'spawns', values: new Float32Array([1, 2, 3]), width: 3 }],
  lightPages: [
    {
      width: 4,
      height: 4,
      irradiance: new Uint32Array(16).fill(0x80402010),
      direction: new Uint8Array(64).fill(90),
      holds: ['sky', 'lamps'],
    },
  ],
  lightBinds: [{ mesh: 0, page: 0, region: [1, 1, 0, 0], places: new Float32Array(0) }],
  lightSamples: {
    positions: new Float32Array([1, 1, 1]),
    light: new Float32Array(27).fill(0.25),
    holds: ['sky'],
  },
  shadows: [{ mesh, thin: true }],
};

test('A FILE THAT IS READ AND WRITTEN AGAIN IS THE SAME FILE, byte for byte', () => {
  const first = writeDrft(LEVEL);
  expect(new Uint8Array(writeDrft(sourceOf(readDrft(first))))).toEqual(new Uint8Array(first));
});

test('ONE THING IS CHANGED AND THE REST KEPT', () => {
  const read = readDrft(writeDrft(LEVEL));
  const lit = readDrft(writeDrft(sourceOf(read, { lights: [{ ...lamp, name: 'new' }] })));
  expect(lit.lights.map(({ name }) => name)).toEqual(['new']);
  for (const kind of [
    'nodes',
    'instances',
    'substances',
    'colliders',
    'lods',
    'data',
    'lightPages',
    'lightBinds',
    'shadows',
  ] as const)
    expect(lit[kind], kind).toEqual(read[kind]);
});
