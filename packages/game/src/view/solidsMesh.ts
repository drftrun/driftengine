/**
 * The geometry of every simple shape, at its own size and with texture coordinates in metres.
 *
 * **Made at size and not stretched from one unit mesh**, so that a picture on a wall repeats by the metre and a long
 * capsule has round ends. What that costs is a mesh for each size, shared by everything of that shape and size.
 */
import { MeshBuilder, hashToUnit } from '@driftengine/core';
import type { MeshData, Vec3 } from '@driftengine/core';
import { stairMesh, stepsFor } from '../runtime/outline.ts';

const WHITE: Vec3 = [1, 1, 1];

/** Three corners as the builder's four, the last twice: it takes its normal from the first, the second and the fourth. */
const triangle = (builder: MeshBuilder, a: Vec3, b: Vec3, c: Vec3, color: Vec3): MeshBuilder =>
  builder.addQuad(a, b, c, c, color);

/** Scale a mesh along each axis, with its normals turned as a stretched surface's turn. */
function stretched(mesh: MeshData, sx: number, sy: number, sz: number): MeshData {
  const { positions, normals } = mesh;
  for (let i = 0; i < positions.length; i += 3) {
    positions[i] = (positions[i] as number) * sx;
    positions[i + 1] = (positions[i + 1] as number) * sy;
    positions[i + 2] = (positions[i + 2] as number) * sz;
    const nx = (normals[i] as number) / sx;
    const ny = (normals[i + 1] as number) / sy;
    const nz = (normals[i + 2] as number) / sz;
    const length = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
    normals[i] = nx / length;
    normals[i + 1] = ny / length;
    normals[i + 2] = nz / length;
  }
  return mesh;
}

/**
 * A round shape's side turned about its upright axis, `bottom` and `top` its radii as parts of `radius`, with flat ends
 * where it has them. **Lit round:** every point of the side faces out from the axis as the side does there, so a tower is
 * shaded as a curve and not in strips of flat sides; only its outline is the 48 sides it is built of.
 */
function lathe(radius: number, hy: number, bottom: number, top: number): MeshData {
  const sides = 48;
  const rim = sides + 1;
  const ends = [bottom > 0.01 ? -1 : 0, top > 0.01 ? 1 : 0].filter((end) => end !== 0);
  const count = rim * 2 + ends.length * (rim + 1);
  const positions = new Float32Array(count * 3);
  const normals = new Float32Array(count * 3);
  const uvs = new Float32Array(count * 2);
  const indices: number[] = [];
  /* Out from the axis, and up by how much the side narrows as it rises. */
  const lean = ((bottom - top) * radius) / (2 * hy);
  const length = Math.hypot(1, lean);
  for (let i = 0; i <= sides; i += 1) {
    const a = (i / sides) * Math.PI * 2;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    for (let row = 0; row < 2; row += 1) {
      const [r, y] = row === 0 ? [bottom, -hy] : [top, hy];
      const n = i * 2 + row;
      positions.set([c * r * radius, y, s * r * radius], n * 3);
      normals.set([c / length, lean / length, s / length], n * 3);
      uvs.set([a * radius, y + hy], n * 2);
    }
    if (i < sides) indices.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
  }
  let at = rim * 2;
  for (const end of ends) {
    const r = (end < 0 ? bottom : top) * radius;
    const middle = at;
    positions.set([0, end * hy, 0], middle * 3);
    normals.set([0, end, 0], middle * 3);
    uvs.set([0, 0], middle * 2);
    for (let i = 0; i <= sides; i += 1) {
      const a = (i / sides) * Math.PI * 2;
      const n = middle + 1 + i;
      positions.set([Math.cos(a) * r, end * hy, Math.sin(a) * r], n * 3);
      normals.set([0, end, 0], n * 3);
      uvs.set([Math.cos(a) * r, Math.sin(a) * r], n * 2);
      if (i < sides) indices.push(...(end > 0 ? [middle, n + 1, n] : [middle, n, n + 1]));
    }
    at += rim + 1;
  }
  return {
    positions,
    normals,
    uvs,
    colors: new Float32Array(count * 3).fill(1),
    emissive: new Float32Array(count),
    indices: new Uint32Array(indices),
  };
}

function ramp(builder: MeshBuilder, hx: number, hy: number, hz: number): void {
  builder.addQuad([-hx, -hy, -hz], [-hx, hy, hz], [hx, hy, hz], [hx, -hy, -hz], WHITE);
  builder.addQuad([-hx, -hy, hz], [hx, -hy, hz], [hx, hy, hz], [-hx, hy, hz], WHITE);
  builder.addQuad([-hx, -hy, -hz], [hx, -hy, -hz], [hx, -hy, hz], [-hx, -hy, hz], WHITE);
  triangle(builder, [-hx, -hy, -hz], [-hx, -hy, hz], [-hx, hy, hz], WHITE);
  triangle(builder, [hx, -hy, -hz], [hx, hy, hz], [hx, -hy, hz], WHITE);
}

/** A ring lying flat, round in its section, as wide and as deep as its box and no thicker than leaves a hole. */
function ring(hx: number, hy: number, hz: number): MeshData {
  const thick = Math.max(0.0005, Math.min(hy, Math.min(hx, hz) * 0.45));
  const [around, about] = [48, 16];
  const count = (around + 1) * (about + 1);
  const positions = new Float32Array(count * 3);
  const normals = new Float32Array(count * 3);
  const uvs = new Float32Array(count * 2);
  for (let i = 0, n = 0; i <= around; i += 1) {
    const a = (i / around) * Math.PI * 2;
    for (let k = 0; k <= about; k += 1, n += 1) {
      const b = (k / about) * Math.PI * 2;
      const normal = [Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)] as const;
      normals.set(normal, n * 3);
      positions.set(
        [
          Math.cos(a) * (hx - thick) + normal[0] * thick,
          normal[1] * thick,
          Math.sin(a) * (hz - thick) + normal[2] * thick,
        ],
        n * 3,
      );
      uvs.set([(i / around) * Math.PI * (hx + hz), (k / about) * Math.PI * 2 * thick], n * 2);
    }
  }
  const indices = new Uint32Array(around * about * 6);
  for (let i = 0, n = 0; i < around; i += 1) {
    for (let k = 0; k < about; k += 1, n += 6) {
      const a = i * (about + 1) + k;
      const b = a + about + 1;
      indices.set([a, a + 1, b, b, a + 1, b + 1], n);
    }
  }
  return {
    positions,
    normals,
    uvs,
    colors: new Float32Array(count * 3).fill(1),
    emissive: new Float32Array(count),
    indices,
  };
}

/**
 * A shape that can give off light: a mesh built with none stays dark whatever its material asks for. How much is then the
 * material's, so one that is not to glow must be the other mesh.
 */
export function shiningMesh(kind: string, size: readonly [number, number, number]): MeshData {
  const mesh = shapeMesh(kind, size);
  return { ...mesh, emissive: new Float32Array(mesh.positions.length / 3).fill(1) };
}

/** A shape's mesh in white, for a tint to colour. `size` is its whole width, height and depth. */
export function shapeMesh(kind: string, size: readonly [number, number, number]): MeshData {
  const [hx, hy, hz] = size.map((one) => Math.max(0.0005, Math.abs(one) / 2)) as [
    number,
    number,
    number,
  ];
  const builder = new MeshBuilder();
  const round = Math.max(hx, hz);
  switch (kind) {
    case 'sphere':
      builder.addSphere([0, 0, 0], 1, WHITE, 0, 36, 18);
      return stretched(builder.build({ planarUvs: true }), hx, hy, hz);
    case 'cylinder':
      return stretched(lathe(round, hy, 1, 1), hx / round, 1, hz / round);
    case 'capsule': {
      /* Shorter than it is wide, it is a ball pressed flat: a capsule has no smaller. */
      const straight = Math.max(0.0005, hy - round);
      builder.addCapsule([0, 0, 0], round, straight, WHITE, 0, 28, 10);
      return stretched(
        builder.build({ planarUvs: true }),
        hx / round,
        hy / (straight + round),
        hz / round,
      );
    }
    case 'cone':
      return stretched(lathe(round, hy, 1, 0.001), hx / round, 1, hz / round);
    case 'ramp':
      ramp(builder, hx, hy, hz);
      break;
    case 'stairs': {
      const { positions, indices } = stairMesh(hx, hy, hz, stepsFor(2 * hy));
      const corner = (i: number): Vec3 => [
        positions[i * 3] as number,
        positions[i * 3 + 1] as number,
        positions[i * 3 + 2] as number,
      ];
      for (let i = 0; i < indices.length; i += 6)
        builder.addQuad(
          corner(indices[i] as number),
          corner(indices[i + 1] as number),
          corner(indices[i + 2] as number),
          corner(indices[i + 5] as number),
          WHITE,
        );
      break;
    }
    case 'ring':
      return ring(hx, hy, hz);
    case 'plane':
      builder.addGroundQuad([-hx, 0, -hz], [-hx, 0, hz], [hx, 0, hz], [hx, 0, -hz], WHITE);
      break;
    default:
      builder.addBox([0, 0, 0], [hx, hy, hz], WHITE);
  }
  return builder.build({ planarUvs: true });
}

/** A tree, a pine, a stone: what is strewn, made from a few simple parts and small enough to repeat by the thousand. */
export function growthMesh(kind: string): MeshData {
  const builder = new MeshBuilder();
  const bark: Vec3 = [0.16, 0.1, 0.06];
  const lump =
    (n: number) =>
    (u: number, v: number): number =>
      1 + (hashToUnit(Math.round(u * 7) * 31 + Math.round(v * 5) * 17 + n) - 0.5) * 0.34;
  if (kind === 'trees') {
    builder.addTube([0, -0.2, 0, 0.04, 1.1, 0.02, -0.03, 2.1, 0], [0.2, 0.14, 0.08], bark, 0, 7);
    for (const [i, [x, y, z, r]] of (
      [
        [0, 2.9, 0, 1.15],
        [0.75, 2.45, 0.25, 0.75],
        [-0.6, 2.5, -0.45, 0.8],
        [0.05, 2.35, 0.75, 0.65],
      ] as const
    ).entries()) {
      const shade = 0.85 + i * 0.07;
      builder.addBlob(
        [x, y, z],
        (u, v) => r * lump(i * 7)(u, v),
        [0.1 * shade, 0.21 * shade, 0.055 * shade],
        0,
        10,
        7,
      );
    }
  } else if (kind === 'pines') {
    builder.addTube([0, -0.2, 0, 0, 1, 0], [0.16, 0.12], bark, 0, 6);
    for (let i = 0; i < 4; i += 1) {
      const y = 0.75 + i * 0.85;
      const r = 1.15 - i * 0.26;
      const sides = 9;
      const at = (k: number, up: number, far: number): Vec3 => [
        Math.cos(((k + i * 0.4) / sides) * Math.PI * 2) * far,
        up,
        Math.sin(((k + i * 0.4) / sides) * Math.PI * 2) * far,
      ];
      const green: Vec3 = [0.05 + i * 0.008, 0.13 + i * 0.018, 0.06 + i * 0.006];
      for (let k = 0; k < sides; k += 1) {
        builder.addQuad(
          at(k, y, r),
          at(k, y + 1.25, 0.01),
          at(k + 1, y + 1.25, 0.01),
          at(k + 1, y, r),
          green,
        );
        triangle(builder, [0, y + 0.12, 0], at(k, y, r), at(k + 1, y, r), [0.03, 0.08, 0.04]);
      }
    }
  } else if (kind === 'stones') {
    /*
     * Rock is dark: a fifth or less of the light on it comes back, a little warm, and wet it is darker still. At three tenths a
     * stone was the brightest thing on a beach at night, pale against the ground it lay on.
     */
    builder.addBlob(
      [0, 0.12, 0],
      (u, v) => 0.5 * lump(3)(u, v) * (1 - 0.25 * Math.abs(v - 0.5)),
      [0.14, 0.13, 0.12],
      0,
      9,
      6,
    );
  }
  return builder.build();
}

/** A tuft of grass or a flower, as crossed blades that bend in the wind from their feet. */
export function bladeMesh(flower: boolean): MeshData {
  const builder = new MeshBuilder();
  const blades = flower ? 2 : 5;
  for (let i = 0; i < blades; i += 1) {
    const a = (i / blades) * Math.PI + hashToUnit(i + 3) * 0.5;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const tall = flower ? 0.34 : 0.3 + hashToUnit(i + 11) * 0.22;
    const lean = (hashToUnit(i + 5) - 0.5) * 0.22;
    const [ox, oz] = [(hashToUnit(i + 21) - 0.5) * 0.22, (hashToUnit(i + 31) - 0.5) * 0.22];
    const w = 0.022;
    const foot: Vec3 = [0.07, 0.12, 0.03];
    const tip: Vec3 = [0.2, 0.33, 0.09];
    const point = (side: number, up: number): Vec3 => [
      ox + c * w * side * (1 - up * 0.8) + lean * up * up * c,
      tall * up,
      oz + s * w * side * (1 - up * 0.8) + lean * up * up * s,
    ];
    builder.addQuad(point(-1, 0), point(1, 0), point(1, 0.55), point(-1, 0.55), foot);
    builder.addQuad(point(-1, 0.55), point(1, 0.55), point(1, 1), point(-1, 1), tip);
    if (flower && i === 0) builder.addBlob([ox + lean, tall, oz], () => 0.045, [1, 1, 1], 0, 6, 4);
  }
  return builder.build();
}
