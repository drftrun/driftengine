/**
 * What a real person's face does: ten shapes of their own skin, by the names `AwakeFace` and `Speaking` have for them, and what is behind
 * their lips once those are apart.
 *
 * It is a file of its own (`faceData.ts`), since most people in most games never say a word and it is as large as a tenth of all the rest.
 */
import type { MeshData } from '@driftengine/drft';
import { FACE_SHAPES } from './shapes.ts';
import type { PersonFile } from './file.ts';

import { readPerson } from './file.ts';
import type { Stance } from './shape.ts';
import { mouthOf } from './mouth.ts';

export { FACE_SHAPES };

let unpacked: Promise<PersonFile> | null = null;
/** Unpacked once, for everybody. */
export function faceFile(): Promise<PersonFile> {
  unpacked ??= import('./faceData.ts').then(async ({ FACE_DATA }) => {
    const packed = Uint8Array.from(atob(FACE_DATA.data.replaceAll('_', '/')), (one) =>
      one.charCodeAt(0),
    );
    const stream = new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'));
    return readPerson(new Uint8Array(await new Response(stream).arrayBuffer()));
  });
  return unpacked;
}

/** All of what somebody's face does, for their skin and for what is behind their lips. */
export function doesOf(
  face: PersonFile,
  person: PersonFile,
  stance: Stance,
  points: Float32Array,
  pointOf: readonly number[],
): {
  readonly pointOf: readonly number[];
  readonly first: number;
  readonly moves: Float32Array[];
  readonly points: Float32Array;
  readonly mouth: MeshData;
} {
  const moves = movesOf(face, person, stance);
  return {
    pointOf,
    first: person.head.head,
    moves,
    points,
    mouth: mouthOf(face, person, points, stance, moves),
  };
}

/** How far each point of the head goes for each shape, stood as this person is: three numbers a point, shape after shape. The first point is the head's first. */
export function movesOf(face: PersonFile, person: PersonFile, { takes }: Stance): Float32Array[] {
  const [joints, weights] = [person.whole('joints'), person.whole('weights')];
  const first = person.head.head;
  return FACE_SHAPES.map((name) => {
    const by = face.real(`face.${name}`);
    const out = new Float32Array(by.length);
    for (let i = 0; i < by.length; i += 3) {
      const d = [by[i] as number, by[i + 1] as number, by[i + 2] as number];
      if (d[0] === 0 && d[1] === 0 && d[2] === 0) continue;
      const at = (first + i / 3) * 4;
      for (let q = 0; q < 4; q += 1) {
        const w = (weights[at + q] as number) / 255;
        const m = (joints[at + q] as number) * 12;
        if (w > 0)
          for (let r = 0; r < 3; r += 1)
            for (let c = 0; c < 3; c += 1)
              out[i + r] =
                (out[i + r] as number) + w * (takes[m + r * 4 + c] as number) * (d[c] as number);
      }
    }
    return out;
  });
}

/** A mesh of theirs with those shapes: `pointOf` is which point of the shared body each of its corners is. */
export function withFace(
  mesh: MeshData,
  pointOf: ArrayLike<number>,
  first: number,
  moves: readonly Float32Array[],
): MeshData {
  const count = moves.length;
  const morphTargets = new Float32Array((mesh.positions.length / 3) * count * 3);
  for (let v = 0; v < pointOf.length; v += 1) {
    const i = ((pointOf[v] as number) - first) * 3;
    if (i < 0) continue;
    moves.forEach((by, t) => {
      for (let c = 0; c < 3; c += 1) morphTargets[(v * count + t) * 3 + c] = by[i + c] as number;
    });
  }
  return { ...mesh, morphTargets, morphTargetCount: count, morphNames: FACE_SHAPES };
}

/**
 * Hair that stands in a face goes with it: a lash with its lid, a brow with its brow and a beard with the chin, each corner as the point of the
 * skin that is nearest goes, and what is farther than a hand's breadth from any of it not at all.
 */
export function hairWithFace(
  hair: MeshData,
  points: Float32Array,
  first: number,
  moves: readonly Float32Array[],
): MeshData {
  const CELL = 0.012;
  const key = (x: number, y: number, z: number): number =>
    (Math.floor(x / CELL) + 512) * 1_048_576 +
    (Math.floor(y / CELL) + 512) * 1024 +
    Math.floor(z / CELL) +
    512;
  const cells = new Map<number, number[]>();
  const count = (moves[0] as Float32Array).length / 3;
  for (let i = 0; i < count; i += 1) {
    if (moves.every((by) => by[i * 3] === 0 && by[i * 3 + 1] === 0 && by[i * 3 + 2] === 0))
      continue;
    const v = (first + i) * 3;
    const at = key(points[v] as number, points[v + 1] as number, points[v + 2] as number);
    const own = cells.get(at);
    if (own === undefined) cells.set(at, [i]);
    else own.push(i);
  }
  const corners = hair.positions.length / 3;
  const nearest = new Int32Array(corners).fill(-1);
  const much = new Float32Array(corners);
  for (let v = 0; v < corners; v += 1) {
    const [x, y, z] = [0, 1, 2].map((c) => hair.positions[v * 3 + c] as number) as [
      number,
      number,
      number,
    ];
    let near = Infinity;
    for (let a = -1; a <= 1; a += 1)
      for (let b = -1; b <= 1; b += 1)
        for (let c = -1; c <= 1; c += 1)
          for (const i of cells.get(key(x + a * CELL, y + b * CELL, z + c * CELL)) ?? []) {
            const p = (first + i) * 3;
            const far = Math.hypot(
              (points[p] as number) - x,
              (points[p + 1] as number) - y,
              (points[p + 2] as number) - z,
            );
            if (far < near) {
              near = far;
              nearest[v] = i;
            }
          }
    much[v] = near < CELL ? 1 : Math.max(0, 2 - near / CELL);
  }
  const morphTargets = new Float32Array(corners * moves.length * 3);
  for (let v = 0; v < corners; v += 1) {
    const i = nearest[v] as number;
    if (i < 0) continue;
    moves.forEach((by, t) => {
      for (let c = 0; c < 3; c += 1)
        morphTargets[(v * moves.length + t) * 3 + c] =
          (by[i * 3 + c] as number) * (much[v] as number);
    });
  }
  return { ...hair, morphTargets, morphTargetCount: moves.length, morphNames: FACE_SHAPES };
}
