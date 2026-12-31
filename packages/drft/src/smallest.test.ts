import { expect, test } from 'vitest';
import { LIGHT_FINE, buildLightPage, readLightPage } from './drftLightPage.ts';
import type { DrftLightPage } from './drftLightPage.ts';
import { packFiner, packSmallest } from './drftPacked.ts';
import { fineEnough } from './drftQuantised.ts';
import { readDrft } from './drftRead.ts';
import { writeDrft } from './drftWrite.ts';
import type { DrftSource } from './drftWrite.ts';
import type { MeshData } from './meshData.ts';

/** A cloth of squares with a face's worth of shapes, each of which moves one corner of it and nothing else. */
function cloth(side: number, shapes: number): MeshData {
  const n = (side + 1) ** 2;
  const positions = new Float32Array(n * 3);
  const morphTargets = new Float32Array(n * shapes * 3);
  const morphNormals = new Float32Array(n * shapes * 3);
  for (let v = 0; v < n; v++) {
    const [x, z] = [v % (side + 1), Math.floor(v / (side + 1))];
    positions.set([x / side, Math.sin(x * 0.7) * Math.cos(z * 0.4) * 0.05, z / side], v * 3);
    for (let s = 0; s < shapes; s++)
      if (Math.hypot(x - (s % side), z - ((s * 5) % side)) < side / 6) {
        morphTargets.set([0, 0.01 * (s + 1), 0], (v * shapes + s) * 3);
        morphNormals.set([0.1, 0.02 * s, -0.1], (v * shapes + s) * 3);
      }
  }
  const indices: number[] = [];
  for (let z = 0; z < side; z++)
    for (let x = 0; x < side; x++) {
      const at = z * (side + 1) + x;
      indices.push(at, at + side + 1, at + 1, at + 1, at + side + 1, at + side + 2);
    }
  return {
    positions,
    normals: Float32Array.from({ length: n * 3 }, (_, i) => (i % 3 === 1 ? 1 : 0)),
    colors: new Float32Array(n * 3).fill(0.5),
    emissive: new Float32Array(n),
    morphTargets,
    morphNormals,
    morphTargetCount: shapes,
    indices: Uint32Array.from(indices),
  };
}

test('THE SMALLEST IS THE SAME MODEL, number for number, and a good deal less of a file', () => {
  const source: DrftSource = { meshes: [cloth(40, 20)], quantise: true, precision: fineEnough(1) };
  const finer = writeDrft({ ...source, pack: packFiner(fineEnough(1)) });
  const smallest = writeDrft({ ...source, pack: packSmallest(fineEnough(1)) });
  expect(smallest.byteLength).toBeLessThan(finer.byteLength * 0.5);
  expect(readDrft(smallest).meshes).toEqual(readDrft(finer).meshes);
});

/** A picture a row and three hundred numbers in it, each going its own slow way. */
const takes = (rows: number, width: number): Int16Array =>
  Int16Array.from({ length: rows * width }, (_, i) =>
    Math.round(9000 * Math.sin((i % width) + Math.floor(i / width) / (20 + ((i % width) % 7)))),
  );

test('A TABLE WITH LONG ROWS IS TOLD COLUMN BY COLUMN, to the bit', () => {
  const size = (rows: number, pack: DrftSource['pack']): number => {
    const block = { name: 'takes', values: takes(rows, 299), width: 299 };
    const packed = writeDrft({ meshes: [], data: [block], pack: pack! });
    expect(readDrft(packed).data[0]).toEqual(block);
    return packed.byteLength / block.values.byteLength;
  };
  /* With many rows for any reader that knows lanes; with few of them each column's own codes cost more than they save, and all of them have one. By pieces of four bytes both were 0.94. */
  expect(size(3000, packFiner(fineEnough(1)))).toBeLessThan(0.65);
  expect(size(200, packSmallest(fineEnough(1)))).toBeLessThan(0.65);
});

test('WORDS ARE PACKED BY WHAT COMES AGAIN IN THEM', () => {
  const values = JSON.stringify(
    Array.from({ length: 900 }, (_, i) => ({
      name: `take ${i}`,
      from: i / 60,
      loops: i % 3 === 0,
    })),
  );
  const packed = writeDrft({
    meshes: [],
    data: [{ name: 'told', values }],
    pack: packSmallest(fineEnough(1)),
  });
  expect(readDrft(packed).data[0]!.values).toBe(values);
  expect(packed.byteLength).toBeLessThan(values.length * 0.25);
});

/** A page of slowly changing light with a grain in it, one part of it in the dark. */
function page(width: number, height: number): DrftLightPage {
  let state = 5;
  const grain = (): number => {
    state = (state * 16807) % 2147483647;
    return (state / 2147483647 - 0.5) * 12;
  };
  const irradiance = new Uint32Array(width * height);
  const direction = new Uint8Array(width * height * 4);
  for (let t = 0; t < irradiance.length; t++) {
    const [x, y] = [t % width, Math.floor(t / width)];
    direction.set([128 + x / 3 + grain() / 4, 200 - y / 4, 120 + grain() / 4, 220], t * 4);
    if (x < 9) continue;
    const at = (by: number): number =>
      Math.max(0, Math.min(511, Math.round(256 + (x + y * by) / 2 + grain())));
    irradiance[t] = (at(1) | (at(0.5) << 9) | (at(0.2) << 18) | ((14 + (y >> 5)) << 27)) >>> 0;
  }
  return { width, height, irradiance, direction, holds: ['sky'] };
}

test('A LIGHT PAGE MAY BE A LITTLE OFF, never by more than it is told, and nothing of it adds up along the way', () => {
  const was = page(256, 128);
  const whole = buildLightPage(was);
  const read = (bytes: Uint8Array): DrftLightPage =>
    readLightPage(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  expect(read(whole)).toEqual(was);
  const fine = buildLightPage(was, LIGHT_FINE);
  expect(fine.length).toBeLessThan(whole.length * 0.75);
  const is = read(fine);
  let [light, side] = [0, 0];
  for (let t = 0; t < was.irradiance.length; t++) {
    const [a, b] = [was.irradiance[t]!, is.irradiance[t]!];
    expect(b >>> 27).toBe(a >>> 27);
    for (const shift of [0, 9, 18])
      light = Math.max(light, Math.abs(((a >>> shift) & 511) - ((b >>> shift) & 511)));
    if (a === 0) expect(b).toBe(0);
  }
  was.direction!.forEach((x, i) => (side = Math.max(side, Math.abs(x - is.direction![i]!))));
  expect([light, side]).toEqual([2, 2]);
  /* What is a little off already is left as it is by whoever writes it again. */
  expect(read(buildLightPage(is))).toEqual(is);
  const smallest = buildLightPage(was, { ...LIGHT_FINE, isSmallest: true });
  expect(read(smallest)).toEqual(is);
  expect(smallest.length).toBeLessThanOrEqual(fine.length);
});
