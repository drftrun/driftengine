import { expect, test } from 'vitest';
import { writeGlb } from './glbWrite.ts';
import { readModel } from './readModel.ts';
import { I, L, S, connect, doubles, ints, node, writeFbx } from './fbxHarness.ts';

/** Two triangles of a square, with a set of coordinates for its picture and another for its light. */
const PICTURE = [0, 0, 1, 0, 1, 1, 0, 1];
const LIGHT = [0.1, 0.1, 0.4, 0.1, 0.4, 0.4, 0.1, 0.4];

function gltf(material: object = {}): Uint8Array {
  const lists = [
    [0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0],
    [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1],
    PICTURE,
    LIGHT,
  ];
  const floats = Float32Array.from(lists.flat());
  const bytes = new Uint8Array(floats.byteLength + 12);
  bytes.set(new Uint8Array(floats.buffer));
  bytes.set(new Uint8Array(Uint16Array.of(0, 1, 2, 0, 2, 3).buffer), floats.byteLength);
  let at = 0;
  const views = lists.map((list) => {
    const view = { buffer: 0, byteOffset: at, byteLength: list.length * 4 };
    at += list.length * 4;
    return view;
  });
  const json = {
    asset: { version: '2.0' },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ mesh: 0 }],
    materials: [material],
    meshes: [
      {
        primitives: [
          {
            material: 0,
            indices: 4,
            attributes: { POSITION: 0, NORMAL: 1, TEXCOORD_0: 2, TEXCOORD_1: 3 },
          },
        ],
      },
    ],
    accessors: [
      ...views.map((_, i) => ({
        bufferView: i,
        componentType: 5126,
        count: 4,
        type: i < 2 ? 'VEC3' : 'VEC2',
      })),
      { bufferView: 4, componentType: 5123, count: 6, type: 'SCALAR' },
    ],
    bufferViews: [...views, { buffer: 0, byteOffset: floats.byteLength, byteLength: 12 }],
    buffers: [{ byteLength: bytes.length }],
  };
  return writeGlb(json, [bytes]);
}
const near = (values: ArrayLike<number> | undefined): number[] =>
  Array.from(values ?? [], (x) => Math.round(x * 1000) / 1000);

test('A SECOND SET IS TAKEN FOR LIGHT WHEN SOMEBODY SAYS SO, by its number, its name or the material, and never by itself', async () => {
  const plain = await readModel({ name: 'a.glb', bytes: gltf() });
  expect(plain.meshes[0]?.lightmapUvs).toBeUndefined();
  expect(plain.warnings.join()).toMatch(/TEXCOORD_1 is not carried.*lightmapUv: 1/);
  for (const lightmapUv of [1, 'TEXCOORD_1']) {
    const read = await readModel({ name: 'a.glb', bytes: gltf(), lightmapUv });
    expect(near(read.meshes[0]?.lightmapUvs)).toEqual(LIGHT);
    expect(near(read.meshes[0]?.uvs)).toEqual(PICTURE);
    expect(read.warnings.join()).not.toMatch(/TEXCOORD/);
  }
  const said = await readModel({
    name: 'a.glb',
    bytes: gltf({ extensions: { MOZ_lightmap: { index: 0, texCoord: 1 } } }),
  });
  expect(near(said.meshes[0]?.lightmapUvs)).toEqual(LIGHT);
});

test('USD GIVES ITS PRIMVAR BY NAME, the right way up', async () => {
  const pairs = (list: number[]): string =>
    Array.from(
      { length: list.length / 2 },
      (_, i) => `(${list[i * 2]}, ${1 - (list[i * 2 + 1] as number)})`,
    ).join(', ');
  const text = `#usda 1.0
(
    upAxis = "Y"
)
def Mesh "wall"
{
    int[] faceVertexCounts = [4]
    int[] faceVertexIndices = [0, 1, 2, 3]
    point3f[] points = [(0, 0, 0), (1, 0, 0), (1, 1, 0), (0, 1, 0)]
    texCoord2f[] primvars:st = [${pairs(PICTURE)}]
    texCoord2f[] primvars:lightmap = [${pairs(LIGHT)}]
}
`;
  const read = await readModel({
    name: 'a.usda',
    bytes: new TextEncoder().encode(text),
    lightmapUv: 'lightmap',
  });
  expect(near(read.meshes[0]?.lightmapUvs)).toEqual(LIGHT);
  expect(near(read.meshes[0]?.uvs)).toEqual(PICTURE);
});

test('FBX GIVES ITS SET BY NUMBER OR BY NAME, and a corner that differs only there is a vertex of its own', async () => {
  const set = (at: number, name: string, list: number[]) =>
    node(
      'LayerElementUV',
      [I(at)],
      [
        node('Name', [S(name)]),
        node('MappingInformationType', [S('ByPolygonVertex')]),
        node('ReferenceInformationType', [S('Direct')]),
        node('UV', [doubles(list.map((x, i) => (i % 2 ? 1 - x : x)))]),
      ],
    );
  const normals = node(
    'LayerElementNormal',
    [I(0)],
    [
      node('MappingInformationType', [S('ByPolygonVertex')]),
      node('ReferenceInformationType', [S('Direct')]),
      node('Normals', [doubles(Array.from({ length: 6 }, () => [0, 0, 1]).flat())]),
    ],
  );
  /* Two triangles that share an edge, whose light lies in two places. */
  const file = writeFbx([
    node('FBXHeaderExtension', [], [node('FBXVersion', [I(7400)])]),
    node(
      'Objects',
      [],
      [
        node(
          'Geometry',
          [L(1), S('Geometry::wall'), S('Mesh')],
          [
            node('Vertices', [doubles([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0])]),
            node('PolygonVertexIndex', [ints([0, 1, -3, 0, 2, -4])]),
            normals,
            set(0, 'map1', [0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1]),
            set(1, 'Light', [0, 0, 0.4, 0, 0.4, 0.4, 0.5, 0.5, 0.9, 0.9, 0.5, 0.9]),
          ],
        ),
        node('Model', [L(2), S('Model::wall'), S('Mesh')], [node('Properties70', [], [])]),
      ],
    ),
    node('Connections', [], [connect(1, 2)]),
  ]);
  const read = (lightmapUv?: number | string) =>
    readModel({
      name: 'a.fbx',
      bytes: new Uint8Array(file),
      inflate: () => new Uint8Array(0),
      ...(lightmapUv === undefined ? {} : { lightmapUv }),
    });
  const plain = await read();
  expect(plain.meshes[0]?.positions.length).toBe(12);
  expect(plain.warnings.join()).toMatch(/"Light" are not carried.*lightmapUv: 1/);
  for (const by of [1, 'Light']) {
    const { meshes } = await read(by);
    expect(meshes[0]?.positions.length).toBe(18);
    expect(near(meshes[0]?.lightmapUvs)).toEqual([
      0, 0, 0.4, 0, 0.4, 0.4, 0.5, 0.5, 0.9, 0.9, 0.5, 0.9,
    ]);
  }
});
