import { expect, test } from 'vitest';
import type { MeshData } from '../../render/mesh.ts';
import { solidVolume } from '../solid.ts';
import { buildLevel } from './buildLevel.ts';
import type { LevelStyle } from './buildLevel.ts';
import type { LevelVolume } from './levelCells.ts';

/** Two rooms and a door between them, a window, a pillar that stands free and a step in a corner. */
const PLACE: readonly LevelVolume[] = [
  { as: 'room', min: [0, 0, 0], max: [4, 2.6, 3] },
  { as: 'room', min: [4.3, 0, 0], max: [7, 2.6, 3], style: 'cellar' },
  { as: 'opening', min: [3.9, 0, 1], max: [4.4, 2, 2] },
  { as: 'block', min: [1.5, 0, 1.2], max: [1.9, 2.6, 1.6] },
  { as: 'block', min: [0, 0, 2.2], max: [1.1, 0.35, 3] },
];
const BRICK: LevelStyle = {
  walls: { laid: 'blocks', size: [0.5, 0.25], uneven: 0.012, worn: 0.7 },
  floors: { laid: 'tiles', size: [0.45, 0.45], uneven: 0.004, worn: 0.4 },
  ceilings: { laid: 'boards', size: [1.4, 0.2], isTurned: true },
};
const STYLES = {
  cellar: { walls: { laid: 'blocks', size: [0.33, 0.21], worn: 1, edge: 0.03 } },
} as const;

/** Each triangle as a corner and two sides, in one row of numbers: nine to one. */
function sides(meshes: readonly MeshData[]): Float64Array {
  const out: number[] = [];
  for (const { positions: p, indices } of meshes)
    for (let t = 0; t < indices.length; t += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => (indices[t + k] as number) * 3) as [
        number,
        number,
        number,
      ];
      for (let i = 0; i < 3; i += 1) out.push(p[a + i] as number);
      for (const end of [b, c])
        for (let i = 0; i < 3; i += 1) out.push((p[end + i] as number) - (p[a + i] as number));
    }
  return Float64Array.from(out);
}
/** Whether a line of sight meets the front of something before it meets the back of anything, and does meet something. */
function endsOnFront(
  m: Float64Array,
  ox: number,
  oy: number,
  oz: number,
  x: number,
  y: number,
  z: number,
): boolean {
  let far = Infinity;
  let isFront = false;
  for (let t = 0; t < m.length; t += 9) {
    const [e0, e1, e2] = [m[t + 3] as number, m[t + 4] as number, m[t + 5] as number];
    const [f0, f1, f2] = [m[t + 6] as number, m[t + 7] as number, m[t + 8] as number];
    const h0 = y * f2 - z * f1;
    const h1 = z * f0 - x * f2;
    const h2 = x * f1 - y * f0;
    const det = e0 * h0 + e1 * h1 + e2 * h2;
    if (det < 1e-12 && det > -1e-12) continue;
    const s0 = ox - (m[t] as number);
    const s1 = oy - (m[t + 1] as number);
    const s2 = oz - (m[t + 2] as number);
    const u = (s0 * h0 + s1 * h1 + s2 * h2) / det;
    if (u < -1e-6 || u > 1.000001) continue;
    const q0 = s1 * e2 - s2 * e1;
    const q1 = s2 * e0 - s0 * e2;
    const q2 = s0 * e1 - s1 * e0;
    const v = (x * q0 + y * q1 + z * q2) / det;
    if (v < -1e-6 || u + v > 1.000001) continue;
    const at = (f0 * q0 + f1 * q1 + f2 * q2) / det;
    /* Two that meet along a line are met at once, and one of the two that shows its front is enough. */
    if (at < 1e-6 || at > far + 1e-7) continue;
    isFront = det > 0 || (at > far - 1e-7 && isFront);
    far = Math.min(far, at);
  }
  return isFront;
}
/** How many lines of sight from a place, even over the sphere, end on no front. */
function leaks(
  drawn: Float64Array,
  [x, y, z]: readonly [number, number, number],
  lines: number,
): number {
  let wrong = 0;
  for (let i = 0; i < lines; i += 1) {
    const up = 1 - (2 * (i + 0.5)) / lines;
    const r = Math.sqrt(1 - up * up);
    if (!endsOnFront(drawn, x, y, z, Math.cos(i * 2.399963) * r, up, Math.sin(i * 2.399963) * r))
      wrong += 1;
  }
  return wrong;
}

test('FROM ANYWHERE INSIDE, EVERY LINE OF SIGHT ENDS ON THE FRONT OF SOMETHING: no joint, no corner and no door lets the outside through', () => {
  const { meshes } = buildLevel(PLACE, BRICK, { styles: STYLES, outside: 'none' });
  const drawn = sides(meshes.map(({ mesh }) => mesh));
  const places = [
    [0.7, 1.5, 0.6],
    [3.7, 0.1, 1.5],
    [4.15, 1.9, 1.5],
    [5.6, 1.2, 2.8],
    [1.7, 0.6, 1.1],
    [0.05, 0.4, 2.95],
  ] as const;
  expect(places.map((from) => leaks(drawn, from, 700))).toEqual([0, 0, 0, 0, 0, 0]);
});

test('IT IS BUMPED INTO WHERE IT IS SEEN, and the boxes for it are few', () => {
  const { meshes, boxes, solid } = buildLevel(PLACE, BRICK, { styles: STYLES });
  const inBoxes = boxes.reduce(
    (sum, [x0, y0, z0, x1, y1, z1]) => sum + (x1 - x0) * (y1 - y0) * (z1 - z0),
    0,
  );
  /* Two shells of 0.3 round the rooms, 4.6 × 3.2 × 3.6 and 3.3 × 3.2 × 3.6, that share 0.3 of a wall; less the rooms and the door; and the pillar and the step. */
  const shells = 4.6 * 3.2 * 3.6 + 3.3 * 3.2 * 3.6 - 0.3 * 3.2 * 3.6;
  const wanted =
    shells - 4 * 2.6 * 3 - 2.7 * 2.6 * 3 - 0.3 * 2 * 1 + 0.4 * 0.4 * 2.6 + 1.1 * 0.8 * 0.35;
  expect(inBoxes).toBeCloseTo(wanted, 5);
  expect(solidVolume(solid)).toBeCloseTo(wanted, 4);
  expect(boxes.length).toBeLessThan(30);
  /* No stone stands further out of its wall than it was told to. */
  const walls = meshes.find(({ part, style }) => part === 'walls' && style === '')
    ?.mesh as MeshData;
  let least = Infinity;
  for (let i = 0; i < walls.positions.length; i += 3) {
    const [x, y, z] = [walls.positions[i], walls.positions[i + 1], walls.positions[i + 2]] as [
      number,
      number,
      number,
    ];
    const inBox = boxes.map(([x0, y0, z0, x1, y1, z1]) =>
      Math.max(x0 - x, x - x1, y0 - y, y - y1, z0 - z, z - z1),
    );
    least = Math.min(least, -Math.min(...inBox));
  }
  expect(least).toBeGreaterThan(-0.0121);
});

test('courses go on round a corner: every joint of one wall is at the height of one of the other', () => {
  const { meshes } = buildLevel(
    [
      { as: 'room', min: [0, 0, 0], max: [3, 2.5, 2] },
      { as: 'block', min: [1, 0, 0.8], max: [1.6, 2.5, 1.3] },
    ],
    { walls: { laid: 'blocks', size: [0.4, 0.25] } },
  );
  const walls = meshes.find(({ part }) => part === 'walls');
  if (walls === undefined) throw new Error('no walls were made');
  const { positions, normals } = walls.mesh;
  const heights = (axis: 0 | 2): string => {
    const out = new Set<string>();
    for (let i = 0; i < positions.length; i += 3)
      if (Math.abs(normals[i + axis] as number) === 1)
        out.add((positions[i + 1] as number).toFixed(4));
    return [...out].sort().join();
  };
  expect(heights(0)).toBe(heights(2));
});

test('a room with no ceiling is open above, what is outside is plain or not there, and an unknown style is refused by name', () => {
  const yard: LevelVolume = { as: 'room', min: [0, 0, 0], max: [3, 2, 3], isOpen: true };
  const parts = (outside: 'plain' | 'none'): string[] =>
    buildLevel([yard], BRICK, { outside }).meshes.map(({ part, style }) =>
      `${part} ${style}`.trim(),
    );
  expect(parts('none')).toEqual(['walls', 'floors']);
  expect(parts('plain')).toEqual([
    'walls',
    'floors',
    'walls outside',
    'floors outside',
    'ceilings outside',
  ]);
  expect(() => buildLevel([{ ...yard, style: 'marble' }], BRICK, { styles: STYLES })).toThrow(
    '"marble", and there are cellar',
  );
});

test('THE SAME BOXES ARE THE SAME LEVEL, and another seed is another one', () => {
  const at = (seed: number): number[] => [
    ...(buildLevel(PLACE, BRICK, { styles: STYLES, seed }).meshes[0]?.mesh.positions ?? []),
  ];
  expect(at(1)).toEqual(at(1));
  expect(at(2)).not.toEqual(at(1));
});
