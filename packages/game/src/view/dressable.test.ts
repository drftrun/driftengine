import type { MeshData } from '@driftengine/drft';
import { expect, it } from 'vitest';
import { createProject } from '../project/create.ts';
import { mapReferences, referencesIn } from '../project/references.ts';
import { materialOf, partsOf, sayParts, surfaceOf } from '../project/surfaceTable.ts';
import { validate } from '../project/validate.ts';
import { fromFiles, toFiles } from '../project/files.ts';
import { bare, boxUvs, namesOf } from './dressable.ts';
import { Dressed } from './dressed.ts';
import type { Images } from './images.ts';

const mesh = (colors: readonly number[], more: Partial<MeshData> = {}): MeshData => ({
  positions: new Float32Array([0, 0, 0, 2, 0, 0, 0, 0, 3]),
  normals: new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0]),
  colors: new Float32Array(colors),
  emissive: new Float32Array(3),
  indices: new Uint32Array([0, 1, 2]),
  ...more,
});
const images = {
  white: 'white',
  pattern: () => null,
  get: () => ({ texture: null }),
} as unknown as Images;

it('A PART THAT WEARS SOMETHING HAS NOTHING OF ITS OWN UNDER IT: no colour, no shine, and its shape and its bones as they were', () => {
  const made = mesh([0.2, 0.4, 0.6, 0.2, 0.4, 0.6, 0.2, 0.4, 0.6], {
    specular: new Float32Array(3).fill(0.9),
    joints: new Float32Array(12),
    weights: new Float32Array(12),
  } as Partial<MeshData>);
  const stripped = bare(made);
  expect([...stripped.colors]).toEqual(Array(9).fill(1));
  expect(Object.keys(stripped)).not.toContain('specular');
  expect(stripped.positions).toBe(made.positions);
  expect(stripped.joints).toBe(made.joints);
  expect([...made.colors].every((one) => one !== 1)).toBe(true);
});

it('A MESH THAT SAYS NOTHING OF PICTURES HAS ROOM FOR ONE, a metre of it to a metre', () => {
  const { positions, normals } = mesh(Array(9).fill(1));
  expect([...boxUvs(positions, normals)]).toEqual([0, -0, 2, -0, 0, -3]);
  /* Where its file has a place for one, that is where it lies, and a picture's top is the top of it. */
  const uvs = new Float32Array([0, 0.25, 1, 0.5, 0.5, 1]);
  expect([...(bare(mesh(Array(9).fill(1), { uvs })).uvs ?? [])]).toEqual([0, 0.75, 1, 0.5, 0.5, 0]);
});

it('WHAT CAN GLOW AND DOES NOT IS TOLD SO: a bare mesh gives no light until its material does', () => {
  const project = createProject('x');
  project.materials = {
    dull: { name: 'Dull', surface: {} },
    hot: { name: 'Hot', surface: { glow: 2 } },
    flat: { name: 'Flat', surface: { pattern: 'windows' } },
  };
  const scale = (id: string, night: number): unknown => {
    const surface = materialOf(project, id);
    if (surface === null) throw new Error('not there');
    return [...(new Dressed(images, surface, { litMesh: true }).now(night).emissiveScale ?? [])];
  };
  expect(scale('dull', 1)).toEqual([0, 0, 0]);
  expect(scale('hot', 0)).toEqual([2, 2, 2]);
  expect([scale('flat', 0), scale('flat', 1)]).toEqual([
    [0, 0, 0],
    [1, 1, 1],
  ]);
});

it('no two parts are called the same, whatever their file calls them', () => {
  expect(namesOf([{ name: 'a' }, { name: '' }, { name: 'a' }, { name: ' ' }])).toEqual([
    'a',
    'Part',
    'a 2',
    'Part 2',
  ]);
});

it('WHAT EACH PART WEARS IS ONE LINE OF TEXT, and comes back as it went whatever a part is called', () => {
  const worn = new Map([
    ['Body', 'red'],
    ['50% = a;b', 'gold'],
  ]);
  expect(partsOf(sayParts(worn))).toEqual(worn);
  expect(sayParts(new Map([['Body', '']]))).toBeNull();
  expect(partsOf('Body=red; Glass = clear ;;nonsense')).toEqual(
    new Map([
      ['Body', 'red'],
      ['Glass', 'clear'],
    ]),
  );
});

it('A PROJECT KEEPS ITS MATERIALS AS FILES, says when one that is worn is not there, and knows who wears it', () => {
  const project = createProject('x');
  project.materials = {
    red: { name: 'Red paint', surface: { color: '#c01818', texture: 'assets/gone.png' } },
  };
  const scene = project.scenes['main'];
  if (scene === undefined) throw new Error('no scene');
  scene.entities['box'] = {
    name: 'Box',
    position: [0, 3, 0],
    components: { shape: { material: 'red', color: '#ffffff' } },
  };
  scene.entities['car'] = {
    name: 'Car',
    position: [5, 3, 0],
    components: { model: { wears: 'Body=red;Glass=blue' } },
  };
  const files = toFiles(project);
  expect(files.get('materials/red.json')).toContain('Red paint');
  expect(
    fromFiles(
      files.keys(),
      (path) => files.get(path),
      () => 0,
    ).project.materials,
  ).toEqual(project.materials);
  expect(surfaceOf(project, scene.entities['box'].components?.['shape'] ?? {})).toMatchObject({
    color: '#c01818',
    roughness: 0.8,
  });
  const said = validate(project, new Set()).map((one) => one.message);
  expect(said.some((one) => one.includes('the material “blue”'))).toBe(true);
  expect(said.some((one) => one.includes('assets/gone.png'))).toBe(true);
  expect(
    referencesIn(project)
      .filter((one) => one.kind === 'material')
      .map((one) => one.value),
  ).toEqual(['red', 'red', 'blue']);
  mapReferences(scene.entities['car'], (value, kind) =>
    kind === 'material' && value === 'red' ? '' : value,
  );
  expect(scene.entities['car'].components?.['model']?.['wears']).toBe('Glass=blue');
});
