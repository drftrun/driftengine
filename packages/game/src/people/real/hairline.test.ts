/** Hair on whoever has it: where a head of it has none, and what of it is where nobody sees it. */
import { beforeAll, describe, expect, it } from 'vitest';

import { ORDINARY } from '../look.ts';
import { personBytes } from './bytes.ts';
import { cutOf, scalpOf } from './cut.ts';
import { realFigureOf } from './figure.ts';
import { readPerson } from './file.ts';
import type { PersonFile } from './file.ts';
import { HeadSkin, layOn } from './lie.ts';

let file: PersonFile;
beforeAll(async () => {
  file = readPerson(await personBytes());
});

describe('a head of hair', () => {
  it('TAKES ROOT EVERYWHERE A SCALP IS, to the very edge of it', () => {
    const skin = file.real('at');
    const { edge, rest } = scalpOf(file);
    const far = (a: number, b: number): number =>
      Math.hypot(...[0, 1, 2].map((c) => (skin[a * 3 + c] ?? 0) - (skin[b * 3 + c] ?? 0)));
    for (const name of file.head.cuts) {
      const cut = cutOf(file, name);
      if (name === 'beard' || name === 'crest' || cut === null) continue;
      const roots = Array.from(cut.on).filter((_, k) => (cut.cards[k] ?? 0) >= 0.5);
      const bare = [...edge, ...rest].filter((i) => !roots.some((root) => far(root, i) < 0.0085));
      expect([name, bare.length]).toEqual([name, 0]);
    }
  });

  it('AND NOWHERE IT WAS SHAVED: a crest is as wide as it was cut', () => {
    const skin = file.real('at');
    const cut = cutOf(file, 'crest');
    if (cut === null) throw new Error('there is no crest');
    const aside = (from: number, to: number): number =>
      Math.max(
        ...Array.from(cut.on)
          .slice(from, to)
          .map((i) => Math.abs(skin[i * 3] ?? 0)),
      );
    expect(cut.on.length).toBeGreaterThan(cut.own);
    expect(aside(cut.own, cut.on.length)).toBeLessThan(aside(0, cut.own) + 0.007);
  });

  it('LIES ON THE SKIN AND NEVER IN IT, on a head it was not made on', () => {
    /* A ball for a head, and a lock across the top of it that was made for a flatter one. */
    const [points, normals]: [number[], number[]] = [[], []];
    for (let i = 0; i < 4000; i += 1) {
      const y = 1 - ((i + 0.5) / 4000) * 2;
      const [r, a] = [Math.sqrt(1 - y * y), i * 2.399963];
      normals.push(Math.cos(a) * r, y, Math.sin(a) * r);
      points.push(...normals.slice(-3).map((v) => v * 0.1));
    }
    const top = 0;
    const at = new Float32Array(12 * 3);
    for (let s = 0; s < 12; s += 1) at.set([s * 0.005, -s * 0.0023, 0], s * 3);
    const skin = new HeadSkin(new Float32Array(points), new Float32Array(normals), 1, -1);
    const line = layOn({ on: [top], at }, 11, new Float32Array(points), skin);
    const over = Array.from(
      { length: 12 },
      (_, s) => Math.hypot(...line.subarray(s * 3, s * 3 + 3)) - 0.1,
    );
    expect(Math.min(...over)).toBeGreaterThan(-0.0002);
    /* The nearest point of a ball this coarse is up to three millimetres off to one side: that much of the lift is lost to it. */
    for (const one of over.slice(2)) expect(one).toBeGreaterThan(0.0006);
    expect(Math.max(...over)).toBeLessThan(0.0025);
  });

  it('and what hangs well clear of it is left where it was cut', () => {
    const points = new Float32Array([0, 0, 0, 0.01, 0, 0, 0, 0, 0.01]);
    const normals = new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0]);
    const at = new Float32Array([0, 0, 0, 0, 0.004, 0, 0, 0.03, 0]);
    expect([...layOn({ on: [0], at }, 2, points, new HeadSkin(points, normals, 1, -1))]).toEqual([
      ...at,
    ]);
  });

  it('HAS NO HOLE IN IT: over every place of the scalp there is hair before there is skin', () => {
    const scalp = file.real('scalp');
    for (const [hair, fineness] of [
      ['long', 0],
      ['swept', 1],
      ['ponytail', 2],
    ] as const) {
      const { mesh, real } = realFigureOf(
        file,
        { ...ORDINARY, body: 'real', face: 7, figure: 0.8, hair },
        fineness,
      );
      const hairs = real?.hair;
      if (hairs?.indices == null || mesh.indices == null) throw new Error('there is no hair');
      /* The skin's points come first, in the order they are in the file. */
      const corners = file.whole(fineness === 0 ? 'tri' : `tri${fineness}`);
      const used = new Set<number>();
      for (let t = 0; t < corners.length; t += 3)
        if ([0, 1, 2].every((c) => (scalp[corners[t + c] ?? 0] ?? 0) > 0.7)) used.add(t);
      expect(used.size).toBeGreaterThan(100);
      const solid = new Set<string>();
      const at = (from: Float32Array, i: number): string =>
        [0, 1, 2].map((c) => Math.round((from[i * 3 + c] ?? 0) * 400)).join();
      for (const i of hairs.indices)
        if ((hairs.uvs?.[i * 2 + 1] ?? 1) < 0.03 && (hairs.uvs?.[i * 2] ?? 0) === 0.5)
          solid.add(at(hairs.positions, i));
      expect([hair, solid.size > 100]).toEqual([hair, true]);
    }
  });

  it('CASTS ITS SHADOW: a ponytail is in what a shadow map draws, and swings with the hair', () => {
    const shaded = (
      hair: 'none' | 'ponytail' | 'long',
    ): NonNullable<ReturnType<typeof realFigureOf>['real']> => {
      const { real } = realFigureOf(file, { ...ORDINARY, body: 'real', hair }, 0);
      if (real === undefined) throw new Error('not a real person');
      return real;
    };
    const [bald, tail] = [shaded('none'), shaded('ponytail')];
    /* Behind the back of the head there is nothing of a head without hair. */
    const back = ({ shade }: typeof bald): number => {
      let least = Infinity;
      for (let i = 0; i < shade.positions.length; i += 3)
        if ((shade.positions[i + 1] ?? 0) > 1.5)
          least = Math.min(least, shade.positions[i + 2] ?? 0);
      return least;
    };
    expect(back(tail)).toBeLessThan(back(bald) - 0.05);
    const { shade, names } = tail;
    const [joint, end] = [names.indexOf('hair'), names.indexOf('hairEnd')];
    const free = Array.from(shade.joints ?? []).filter(
      (one, i) => (one === joint || one === end) && (shade.weights?.[i] ?? 0) > 0.3,
    );
    expect(free.length).toBeGreaterThan(20);
    /* A few thousand triangles more, and not the forty thousand of its cards. */
    const more = ((shade.indices?.length ?? 0) - (bald.shade.indices?.length ?? 0)) / 3;
    expect(more).toBeGreaterThan(500);
    expect(more).toBeLessThan(6000);
  });

  it('is on every face, whatever it is cut like', () => {
    for (const face of [1, 9])
      for (const hair of ['long', 'ponytail', 'short'] as const)
        expect(
          realFigureOf(file, { ...ORDINARY, body: 'real', face, hair }, 0).real?.hair,
        ).not.toBeNull();
  });
});
