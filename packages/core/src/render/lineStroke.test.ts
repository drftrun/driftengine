import { describe, expect, test } from 'vitest';
import { createLineSegments, setPolyline } from './linePoints.ts';
import {
  SEGMENT_CONTINUES,
  SEGMENT_EMPTY,
  StrokeTexels,
  createResolvedStroke,
  resolveSight,
  resolveStroke,
} from './lineStroke.ts';
import type { StrokeShape } from './lineStroke.ts';
import { Camera } from './camera.ts';

const FLAT: StrokeShape = { corner: false, limit: 1, ended: false, flat: true };

function strokeOf(points: readonly (readonly number[])[], closed = false): StrokeTexels {
  const texels = new StrokeTexels(points.length + 4);
  const segments = createLineSegments(points.length + 4);
  setPolyline(segments, points.flat(), points.length, { closed });
  texels.update(segments);
  return texels;
}

/** The segment after each, or -1, and what each is, as the shader finds them. */
const nexts = (t: StrokeTexels): number[] =>
  Array.from({ length: t.count }, (_, s) => (t.words[s * 8 + 3] ?? 0) - 1);
const kinds = (t: StrokeTexels): number[] =>
  Array.from({ length: t.count }, (_, s) => (t.words[s * 8 + 7] ?? 0) & 0xff);
/** One segment's candidates, unpacked as the shader unpacks them. */
function candidates(t: StrokeTexels, s: number): number[] {
  const count = (t.words[s * 8 + 7] ?? 0) >>> 8;
  return Array.from({ length: count }, (_, k) => {
    const word = t.words[(t.listsAt + s * 4) * 4 + (k >> 1)] ?? 0;
    return (k & 1) === 0 ? word & 0xffff : word >>> 16;
  }).sort((a, b) => a - b);
}

describe('which segments are one stroke', () => {
  test('SEGMENTS THAT FOLLOW ONE ANOTHER ARE, and its ends are where nothing does', () => {
    const t = strokeOf([
      [0, 0, 0],
      [1, 0, 0],
      [1, 0, 1],
    ]);
    expect(nexts(t)).toEqual([1, -1]);
    expect(kinds(t)).toEqual([0, SEGMENT_CONTINUES]);
  });

  test('a closed one has no ends, given its first point again or told to close', () => {
    const square = [
      [0, 0, 0],
      [1, 0, 0],
      [1, 0, 1],
      [0, 0, 1],
    ];
    for (const t of [strokeOf(square, true), strokeOf([...square, [0, 0, 0]])]) {
      expect(nexts(t)).toEqual([1, 2, 3, 0]);
      expect(kinds(t).every((kind) => kind === SEGMENT_CONTINUES)).toBe(true);
    }
    /* There and back along one line encloses nothing. */
    const line = strokeOf([
      [0, 0, 0],
      [1, 0, 0],
      [0, 0, 0],
    ]);
    expect(nexts(line)).toEqual([1, -1]);
  });

  test('a point given twice is passed over, so the corner is between the pieces either side', () => {
    const t = strokeOf([
      [0, 0, 0],
      [1, 0, 0],
      [1, 0, 0],
      [1, 0, 1],
    ]);
    expect(nexts(t)).toEqual([2, -1, -1]);
    expect(kinds(t)).toEqual([0, SEGMENT_EMPTY, SEGMENT_CONTINUES]);
  });

  test('pieces that do not meet are strokes of their own, and never compared', () => {
    const t = new StrokeTexels(4);
    const rain = createLineSegments(4);
    rain.from.set([0, 0, 0, 0.1, 0, 0]);
    rain.to.set([0, 1, 0, 0.1, 1, 0]);
    rain.count = 2;
    t.update(rain);
    expect(nexts(t)).toEqual([-1, -1]);
    expect(t.list(1, FLAT, 0), 'nothing here can overlap itself').toBe(false);
  });
});

describe('which segments may contest a pixel', () => {
  test('A STRAIGHT LINE IN MANY PIECES CONTESTS NOTHING, however wide it is', () => {
    const t = strokeOf(Array.from({ length: 40 }, (_, i) => [i * 0.1, 0, 0]));
    t.list(1, FLAT, 0);
    for (let s = 0; s < t.count; s++) expect(candidates(t, s), `piece ${s}`).toEqual([]);
  });

  test('a corner is contested by the two that make it, and a way back by what it runs over', () => {
    const t = strokeOf([
      [0, 0, 0],
      [5, 0, 0],
      [5, 0, 0.4],
      [0, 0, 0.4],
    ]);
    t.list(0.35, FLAT, 0);
    expect(candidates(t, 0)).toEqual([1, 2]);
    expect(candidates(t, 2)).toEqual([0, 1]);
  });

  test('far along the line and near in the world is still found, past the first few', () => {
    /* Forty pieces out, four across, forty back beside them. */
    const out = Array.from({ length: 41 }, (_, i) => [i, 0, 0]);
    const back = Array.from({ length: 41 }, (_, i) => [40 - i, 0, 1]);
    const t = strokeOf([...out, ...back]);
    t.list(0.6, FLAT, 0);
    /* The tenth piece out runs from 10 to 11; on the way back that is from 11 to 10, piece 70. */
    expect(candidates(t, 10)).toContain(70);
    expect(candidates(t, 70)).toContain(10);
    expect(candidates(t, 10), 'and not its neighbours along the same straight').not.toContain(11);
  });
});

describe('what is made again, and when', () => {
  const corner = [
    [0, 0, 0],
    [2, 0, 0],
    [2, 0, 2],
  ];

  test('a stroke that stands still is compared and left alone', () => {
    const t = new StrokeTexels(8);
    const segments = createLineSegments(8);
    setPolyline(segments, corner.flat(), 3);
    expect(t.update(segments)).toBe(true);
    const { words } = t;
    expect(t.update(segments)).toBe(false);
    segments.to[0] = 1.5;
    expect(t.update(segments)).toBe(true);
    expect(t.words, 'in the arrays it had').toBe(words);
  });

  test('ONE BATCH AT SEVERAL WIDTHS KEEPS THE WIDEST LISTS, in the frame and the next', () => {
    const t = strokeOf(corner);
    expect(t.list(1, FLAT, 1)).toBe(true);
    expect(t.list(0.01, FLAT, 1), 'narrower, in the same frame').toBe(false);
    expect(t.list(0.01, FLAT, 2), 'narrower first, in the next').toBe(false);
    expect(t.list(1, FLAT, 2)).toBe(false);
    expect(t.list(0.01, FLAT, 3)).toBe(false);
    /* A whole frame has asked for nothing wide now. */
    expect(t.list(0.01, FLAT, 4)).toBe(true);
  });

  test('an opaque, hard-edged stroke is not told apart, and makes no lists', () => {
    const t = strokeOf(corner);
    const eye = [0, 10, 0];
    const model = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
    const out = createResolvedStroke();
    expect(resolveStroke(t, {}, model, eye, 0.5, 0, false, 0, out)).toBe(false);
    expect(out.style[3]).toBe(0);
    expect(resolveStroke(t, {}, model, eye, 0.5, 0, true, 0, out)).toBe(true);
    expect(out.style[3]).toBe(1);
    /* Round corners and butt ends where nothing is named. */
    expect([out.style[0], out.style[2], out.normal[3]]).toEqual([0, 0, 0]);
  });
});

test('THE LINE OF SIGHT IS THE PIXEL’S, whichever way the rows run and wherever the inset is', () => {
  const camera = new Camera();
  camera.fovYDeg = 50;
  camera.position[0] = 3;
  camera.position[1] = 4;
  camera.position[2] = 5;
  camera.lookAt(-1, 0.5, -2);
  camera.updateMatrices(2);
  const out = createResolvedStroke();
  const origin = [0, 0, 0] as unknown as Parameters<Camera['rayThrough']>[0];
  const direction = [0, 0, 0] as unknown as Parameters<Camera['rayThrough']>[1];
  for (const [x, y, down] of [
    [0, 0, false],
    [0, 0, true],
    [30, 12, true],
  ] as const) {
    resolveSight(camera.view, camera.projection, x, y, 200, 100, down, out);
    /* 140 across and 20 down from the top left of the rectangle, as the camera itself reads it. */
    camera.rayThrough(origin, direction, 140, 20, 200, 100);
    const px = x + 140;
    const py = down ? y + 20 : y + 80;
    const ray = [0, 1, 2].map(
      (k) => (out.sight[k] ?? 0) + (out.sightX[k] ?? 0) * px + (out.sightY[k] ?? 0) * py,
    );
    const length = Math.hypot(...ray);
    for (let k = 0; k < 3; k++) {
      expect((ray[k] ?? 0) / length, `axis ${k}`).toBeCloseTo(direction[k] ?? 0, 5);
    }
  }
});
