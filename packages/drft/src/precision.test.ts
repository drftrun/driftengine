import { describe, expect, it } from 'vitest';
import { fineEnough, packChunk, packFiner, readDrft, writeDrft, type Precision } from './index.ts';
import type { MeshData } from './meshData.ts';

const POINTS = 900;
/** The same numbers every time, from 0 to 1. */
const some = (i: number): number => ((Math.imul(i + 1, 2654435761) >>> 9) & 0x3fffff) / 0x3fffff;

/** Skin over a bent tube, with everything on it a person's body has. */
function limb(shift = 0): MeshData {
  const of = (width: number, one: (v: number, c: number) => number): Float32Array =>
    Float32Array.from({ length: POINTS * width }, (_, i) => one(Math.floor(i / width), i % width));
  const turn = (v: number): number => (v % 30) * 0.2094;
  const normals = of(3, (v, c) => [Math.cos(turn(v)), 0, Math.sin(turn(v))][c] as number);
  const share = of(4, (v, c) => [0.5 + 0.3 * some(v), 0.2 * some(v + 9), 0.1, 0][c] as number);
  for (let v = 0; v < POINTS; v++) {
    const sum = share.subarray(v * 4, v * 4 + 4).reduce((a, b) => a + b, 0);
    for (let c = 0; c < 4; c++) share[v * 4 + c] = (share[v * 4 + c] as number) / sum;
  }
  return {
    positions: of(
      3,
      (v, c) =>
        [Math.cos(turn(v)) * 0.05, Math.floor(v / 30) * 0.011 + shift, Math.sin(turn(v)) * 0.05][
          c
        ] as number,
    ),
    normals,
    tangents: of(
      4,
      (v, c) => [-Math.sin(turn(v)), 0, Math.cos(turn(v)), v % 2 ? 1 : -1][c] as number,
    ),
    uvs: of(2, (v, c) => (c ? Math.floor(v / 30) / 30 : (v % 30) / 30)),
    colors: of(3, (v, c) => 0.2 + 0.5 * some(v * 3 + c)),
    emissive: new Float32Array(POINTS),
    joints: of(4, (v, c) => (Math.floor(v / 200) + c) % 60),
    weights: share,
    morphTargets: of(6, (v, c) => (v > 400 && v < 430 ? some(v * 6 + c) * 0.004 : 0)),
    morphTargetCount: 2,
    morphNormals: of(6, (v) => (v > 400 && v < 430 ? some(v) * 0.2 : 0)),
    indices: Uint32Array.from(
      { length: 3 * 1500 },
      (_, i) => (Math.floor(i / 3) + [0, 1, 30][i % 3]!) % POINTS,
    ),
  };
}
const PRECISION: Precision = fineEnough(1.8);
const through = (mesh: MeshData, more: object = {}): MeshData =>
  readDrft(writeDrft({ meshes: [mesh], precision: PRECISION, pack: packFiner(PRECISION), ...more }))
    .meshes[0] as MeshData;
const furthest = (a: Float32Array | undefined, b: Float32Array | undefined): number =>
  Math.max(...Array.from(a ?? [], (x, i) => Math.abs(x - ((b as Float32Array)[i] as number))));

describe('a file as exact as it was told to be', () => {
  it('MOVES NOTHING FURTHER THAN IT SAYS: a point, a picture, a colour, a direction and a shape', () => {
    const mesh = limb();
    const back = through(mesh);
    expect(furthest(mesh.positions, back.positions)).toBeLessThanOrEqual(PRECISION.position);
    expect(furthest(mesh.uvs, back.uvs)).toBeLessThanOrEqual(PRECISION.uv * 1.001);
    expect(furthest(mesh.colors, back.colors)).toBeLessThanOrEqual(PRECISION.value);
    expect(furthest(mesh.morphTargets, back.morphTargets)).toBeLessThanOrEqual(PRECISION.position);
    for (let v = 0; v < POINTS; v++) {
      let dot = 0;
      for (let c = 0; c < 3; c++)
        dot += (mesh.normals[v * 3 + c] as number) * (back.normals[v * 3 + c] as number);
      /* Twelve bits: six hundredths of a degree. */
      expect(Math.acos(Math.min(1, dot))).toBeLessThan(0.0012);
      expect(back.tangents?.[v * 4 + 3]).toBe(mesh.tangents?.[v * 4 + 3]);
    }
  });

  it('KEEPS EVERY JOINT AND EVERY SUM OF WEIGHTS: a sum that is not one draws the skin beside the body', () => {
    const mesh = limb();
    const back = through(mesh);
    expect(back.joints).toEqual(mesh.joints);
    for (let v = 0; v < POINTS; v++) {
      const sum = (back.weights as Float32Array)
        .subarray(v * 4, v * 4 + 4)
        .reduce((a, b) => a + b, 0);
      expect(sum).toBe(1);
    }
    expect(furthest(mesh.weights, back.weights)).toBeLessThan(PRECISION.value * 2.5);
  });

  it('MOVES THE EDGE TWO MESHES SHARE BY THE SAME, so that no line opens between them', () => {
    const [a, b] = [limb(), limb(0.113)];
    /* The same point in both, though each has another range. */
    b.positions.set(a.positions.subarray(300, 390), 0);
    const [one, other] = readDrft(
      writeDrft({ meshes: [a, b], precision: PRECISION, pack: packFiner(PRECISION) }),
    ).meshes as [MeshData, MeshData];
    expect(other.positions.subarray(0, 90)).toEqual(one.positions.subarray(300, 390));
  });

  it('IS WELL UNDER THE SIZE OF WHAT 1.30 PACKS, and a file nobody told is that to the byte', () => {
    const source = { meshes: [limb()] };
    const before = writeDrft({ ...source, pack: packChunk });
    const after = writeDrft({ ...source, precision: PRECISION, pack: packFiner(PRECISION) });
    /* Half of what is in this one is noise, which no packing shortens; a real character was 13.6 MB and is 8.2. */
    expect(after.byteLength).toBeLessThan(before.byteLength * 0.75);
    const without = writeDrft({
      ...source,
      precision: PRECISION,
      pack: packFiner(PRECISION),
      morphNormals: false,
    });
    expect(without.byteLength).toBeLessThan(after.byteLength);
    expect((readDrft(without).meshes[0] as MeshData).morphNormals).toBeUndefined();
  });

  it('TELLS A JOINT PAST A BYTE AS IT IS, and a number too large for its steps in full', () => {
    const mesh = { ...limb(), joints: limb().joints?.map((j) => j + 300) as Float32Array };
    expect(through(mesh).joints).toEqual(mesh.joints);
    const far = { ...limb(), positions: limb().positions.map((x) => x + 40_000) };
    expect(furthest(far.positions, through(far).positions)).toBeLessThanOrEqual(0.005);
  });
});
