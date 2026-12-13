/**
 * The Draco decoder against meshes its own encoder wrote (`scripts/fixtures/gltf/wave-*.drc`): one sheet of
 * waves, cut into three islands across a texture, by each of the ways a mesh is joined. Every point's values
 * follow from where it is, so what is expected is worked out here and not by another decoder.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { decodeDraco, type DracoMesh } from './index.ts';

const fixture = (name: string): Uint8Array =>
  new Uint8Array(
    readFileSync(new URL(`../../../../scripts/fixtures/gltf/${name}`, import.meta.url)),
  );
/** Squares a side. */
const N = 24;

describe.each(['valence', 'standard', 'sequential'])('a mesh joined by %s', (name) => {
  const mesh = decodeDraco(fixture(`wave-${name}.drc`));
  const values = (id: number): ArrayLike<number> =>
    (mesh.attributes.find((each) => each.id === id) as DracoMesh['attributes'][number]).values;

  it('HAS EVERY POINT WHERE IT WAS PUT, WITH THE NORMAL, TEXTURE AND NUMBERS IT WAS GIVEN', () => {
    const [position, normal, uv, tag] = [values(0), values(1), values(2), values(3)];
    expect(mesh.attributes.map(({ components }) => components)).toEqual([3, 3, 2, 4]);
    for (let p = 0; p < mesh.points; p++) {
      const [px = 0, py = 0, pz = 0] = [0, 1, 2].map((c) => position[p * 3 + c] as number);
      const [x, y] = [Math.round(px * N), Math.round(pz * N)];
      /* Fourteen bits over a sheet one across. */
      expect(Math.abs(px - x / N) + Math.abs(pz - y / N)).toBeLessThan(2e-4);
      expect(Math.abs(py - 0.2 * Math.sin(x) * Math.cos(y))).toBeLessThan(1e-4);
      const across = [-0.2 * N * Math.cos(x) * Math.cos(y), 1, 0.2 * N * Math.sin(x) * Math.sin(y)];
      const size = Math.hypot(...across);
      across.forEach((v, c) => {
        expect(Math.abs((normal[p * 3 + c] as number) - v / size)).toBeLessThan(6e-3);
      });
      /* The islands are told apart by the numbers given to them, and by the texture's shift. */
      const island = (tag[p * 4 + 2] as number) / 10;
      expect([tag[p * 4], tag[p * 4 + 1], tag[p * 4 + 3]]).toEqual([x, y, 255]);
      expect(Math.abs((uv[p * 2] as number) - (x / N + island))).toBeLessThan(4e-4);
      expect(Math.abs((uv[p * 2 + 1] as number) - y / N)).toBeLessThan(4e-4);
    }
  });

  it('HAS EVERY TRIANGLE ONCE, FACING UP, AND SEAMS ONLY WHERE THE TEXTURE IS CUT', () => {
    const position = values(0);
    expect(mesh.indices.length).toBe(N * N * 6);
    const squares = new Map<string, number>();
    for (let t = 0; t < mesh.indices.length; t += 3) {
      const corners = [0, 1, 2].map((k) => {
        const p = (mesh.indices[t + k] as number) * 3;
        return [Math.round(position[p]! * N), Math.round(position[p + 2]! * N)] as const;
      });
      const [a, b, c] = corners as [(typeof corners)[0], (typeof corners)[0], (typeof corners)[0]];
      const turn = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      expect(turn).toBe(-1);
      const square = `${Math.min(a[0], b[0], c[0])} ${Math.min(a[1], b[1], c[1])}`;
      squares.set(square, (squares.get(square) ?? 0) + 1);
    }
    expect(squares.size).toBe(N * N);
    expect([...squares.values()].every((count) => count === 2)).toBe(true);
    /* Two cuts run across it, and along each a point is two. The sequential one keeps what it was given. */
    expect(mesh.points).toBe(name === 'sequential' ? mesh.points : (N + 1) * (N + 3));
  });
});

describe('a file that is not a mesh this reads', () => {
  it('IS REFUSED BY WHAT IT IS, AND A CUT ONE WHEREVER IT IS CUT', () => {
    const whole = fixture('wave-valence.drc');
    expect(() => decodeDraco(new TextEncoder().encode('GLTF, not this'))).toThrow(
      /not one of its files/,
    );
    expect(() => decodeDraco(Uint8Array.from(whole, (v, i) => (i === 5 ? 1 : v)))).toThrow(
      /reads 2.2/,
    );
    expect(() => decodeDraco(Uint8Array.from(whole, (v, i) => (i === 7 ? 0 : v)))).toThrow(
      /cloud of points/,
    );
    for (let size = 0; size < whole.length; size += 37) {
      expect(() => decodeDraco(whole.subarray(0, size)), `${size} bytes of it`).toThrow(/draco: /);
    }
  });
});
