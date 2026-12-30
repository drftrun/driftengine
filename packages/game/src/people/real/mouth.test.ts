import { expect, it } from 'vitest';
import { ORDINARY } from '../look.ts';
import { personBytes } from './bytes.ts';
import { faceFile } from './does.ts';
import { realFigureOf } from './figure.ts';
import { readPerson } from './file.ts';
import { rimsOf } from './lining.ts';
import { FACE_SHAPES } from './shapes.ts';

it('NOTHING PARTS THE LIPS FROM WHAT IS BEHIND THEM: for every shape of a face the lining begins where the lips end', async () => {
  const file = readPerson(await personBytes());
  const { real } = realFigureOf(
    file,
    { ...ORDINARY, body: 'real', features: { jawWide: 1 } } as never,
    2,
    false,
    await faceFile(),
  );
  const does = real?.does;
  if (does === undefined) throw new Error('no face');
  const { mouth, moves, points, first } = does;
  const count = FACE_SHAPES.length;
  /* Its rim with the most corners is the one on the lips. */
  const [rim] = rimsOf(mouth.indices).sort((a, b) => b.length - a.length);
  expect(rim?.length).toBeGreaterThan(60);
  const [lips] = [new Map<string, number>()];
  const said = (list: ArrayLike<number>, at: number): string =>
    [0, 1, 2].map((c) => (list[at + c] as number).toFixed(6)).join();
  for (let i = first; i < points.length / 3; i += 1) lips.set(said(points, i * 3), i);
  for (const v of rim ?? []) {
    const own = lips.get(said(mouth.positions, v * 3));
    expect(own, `corner ${v} lies on the skin`).toBeDefined();
    moves.forEach((by, t) =>
      expect(said(mouth.morphTargets as Float32Array, (v * count + t) * 3), FACE_SHAPES[t]).toBe(
        said(by, ((own as number) - first) * 3),
      ),
    );
  }
  /* And the opening of the lining is no rim any more: what is at one place and goes the same way is one corner. */
  const jaw = FACE_SHAPES.indexOf('jaw');
  const ids = new Map<string, number>();
  const welded = Array.from(mouth.indices, (v) => {
    const key = `${said(mouth.positions, v * 3)} ${said(mouth.morphTargets as Float32Array, (v * count + jaw) * 3)}`;
    if (!ids.has(key)) ids.set(key, ids.size);
    return ids.get(key) as number;
  });
  expect(rimsOf(welded).map(({ length }) => length)).not.toContain(17);
  expect(rimsOf(mouth.indices).map(({ length }) => length)).toContain(17);
});
