import { describe, expect, it } from 'vitest';

import { AwakeFace, FACE } from './awakeFace.ts';
import type { FaceShape, Mood } from './awakeFace.ts';

const FRAME = 1 / 60;
const at = (name: FaceShape): number => FACE.indexOf(name);
/** The weights of a face through so many seconds. */
function shown(
  seconds: number,
  mood: (t: number) => Mood = () => ({}),
  happens: (face: AwakeFace, k: number) => void = () => undefined,
  seed = 3,
): number[][] {
  const face = new AwakeFace(seed);
  return Array.from({ length: Math.round(seconds * 60) }, (_, k) => {
    happens(face, k);
    return [...face.step(FRAME, mood(k * FRAME))];
  });
}
const most = (rows: readonly number[][], name: FaceShape): number =>
  Math.max(...rows.map((row) => row[at(name)]!));

describe('a face', () => {
  it('IS NEVER QUITE STILL AND NEVER MUCH where nothing is the matter, and does the same again', () => {
    const calm = shown(20);
    for (const row of calm) for (const x of row) expect(x).toBeGreaterThanOrEqual(0);
    for (const name of FACE.filter((one) => one !== 'blink' && one !== 'jaw'))
      expect(most(calm, name), name).toBeLessThan(0.08);
    expect(calm.filter((row) => row[at('blink')]! > 0.9).length).toBeGreaterThan(3);
    expect(new Set(calm.map((row) => row[at('brows')]!.toFixed(4))).size).toBeGreaterThan(50);
    expect(shown(20)).toEqual(calm);
    expect(shown(20, undefined, undefined, 4)).not.toEqual(calm);
  });

  it('SHOWS A BLOW AT ONCE AND IS OVER IT SOON', () => {
    const hurt = shown(3, undefined, (face, k) => k === 60 && face.hurts(1));
    expect(hurt[61]![at('bare')]!).toBeGreaterThan(0.7);
    expect(hurt[61]![at('glare')]!).toBeGreaterThan(0.7);
    expect(hurt[60 + 75]![at('bare')]!).toBeLessThan(0.08);
  });

  it('SHUTS ITS EYES FOR A BANG, and opens them', () => {
    const bang = shown(
      2,
      () => ({ keen: 1 }),
      (face, k) => k === 60 && face.starts(),
    );
    expect(Math.max(...bang.slice(60, 66).map((row) => row[at('blink')]!))).toBeGreaterThan(0.8);
    expect(bang[60 + 24]![at('blink')]!).toBeLessThan(0.05);
  });

  it('BREATHES THROUGH ITS MOUTH AFTER A RUN, for longer than that lasted, and more often', () => {
    const run = shown(40, (t) => ({ effort: t > 5 && t < 15 ? 1 : 0 }));
    const part = (from: number, to: number): number[] =>
      run.slice(from * 60, to * 60).map((row) => row[at('jaw')]!);
    expect(Math.max(...part(0, 5))).toBeLessThan(0.08);
    expect(Math.max(...part(12, 15))).toBeGreaterThan(0.5);
    expect(Math.max(...part(17, 20))).toBeGreaterThan(0.35);
    expect(Math.max(...part(36, 40))).toBeLessThan(0.2);
    /* In and out again and again, and not held open. */
    const half = (Math.max(...part(12, 18)) + Math.min(...part(12, 18))) / 2;
    const breaths = part(12, 18).filter(
      (x, k, all) => k > 0 && x > half && all[k - 1]! <= half,
    ).length;
    expect(breaths).toBeGreaterThan(3);
    expect(breaths).toBeLessThan(7);
  });

  it('GOES FROM ONE MOOD TO ANOTHER AND NOT TO IT AT ONCE, and is not merry and hurt', () => {
    const moods = shown(
      4,
      (t) => (t < 2 ? { joy: 1 } : { fear: 1 }),
      (face, k) => k === 100 && face.hurts(1),
    );
    moods.slice(1).forEach((row, k) => {
      for (const name of ['smile', 'brows', 'sorrow', 'press'] as const)
        if (k + 1 !== 100)
          expect(Math.abs(row[at(name)]! - moods[k]![at(name)]!), `${name} ${k}`).toBeLessThan(0.2);
    });
    expect(moods[90]![at('smile')]!).toBeGreaterThan(0.9);
    expect(moods[101]![at('smile')]!).toBeLessThan(0.1);
    expect(moods[239]![at('brows')]!).toBeGreaterThan(0.9);
  });

  it('IS WRITTEN IN THE ORDER OF WHATEVER MESH IT IS FOR', () => {
    const face = new AwakeFace(1);
    face.hurts(1);
    face.step(FRAME);
    const out = [9, 9, 9];
    face.into(['jaw', null, 'bare'], out);
    expect(out).toEqual([face.weights[at('jaw')], 9, face.weights[at('bare')]]);
  });
});
