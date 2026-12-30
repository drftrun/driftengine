import { expect, test } from 'vitest';
import { MARK_KINDS, markPictures } from './marks.ts';

test('EVERY MARK IS IN ITS OWN SQUARE, comes to nothing before the edge of it, and has a shape', () => {
  const { size, color, normal, cells } = markPictures({ cell: 64 });
  expect(size).toBe(192);
  for (const kind of MARK_KINDS) {
    const [w, h, u, v] = cells[kind];
    const [x0, y0, side] = [Math.round(u * size), Math.round(v * size), Math.round(w * size)];
    expect(Math.round(h * size)).toBe(64);
    let [there, faint, rim, leans] = [0, 0, 0, 0];
    for (let y = 0; y < side; y += 1)
      for (let x = 0; x < side; x += 1) {
        const at = ((y0 + y) * size + x0 + x) * 4;
        const alpha = color[at + 3] as number;
        if (alpha > 128) there += 1;
        if (alpha > 0) faint += 1;
        if (x === 0 || y === 0 || x === side - 1 || y === side - 1) rim = Math.max(rim, alpha);
        if (Math.abs((normal[at] as number) - 128) > 20) leans += 1;
      }
    expect(rim, kind).toBe(0);
    expect(there / side ** 2, kind).toBeGreaterThan(0.015);
    expect(there / side ** 2, kind).toBeLessThan(0.6);
    /* And no veil over the whole of its square. */
    expect(faint / side ** 2, kind).toBeLessThan(0.8);
    if (kind !== 'scorch') expect(leans, kind).toBeGreaterThan(20);
  }
});

test('a splash and a footprint take the colour they are given: they are white', () => {
  const { size, color, cells } = markPictures({ cell: 64 });
  for (const kind of ['splash', 'footprint'] as const) {
    const [, , u, v] = cells[kind];
    for (let y = 0; y < 64; y += 1)
      for (let x = 0; x < 64; x += 1) {
        const at = ((Math.round(v * size) + y) * size + Math.round(u * size) + x) * 4;
        if ((color[at + 3] as number) > 0) expect(color[at]).toBe(255);
      }
  }
});
