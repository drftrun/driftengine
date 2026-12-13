/**
 * A mesh compressed by Draco, as `KHR_draco_mesh_compression` carries one in a glTF: its triangles and what
 * their points carry.
 *
 * **Written here rather than taken as WebAssembly**, like `meshopt.ts` and for its reasons: nothing to host,
 * to allow in a page's security policy or to wait for, in a browser, a worker or Node alike. It gives up the
 * compiled decoder's speed. Read: meshes of bitstream 2.2, which is what every encoder since 2018 writes and
 * what the glTF extension requires, by either connectivity and every prediction its encoder still chooses.
 * Not read: point clouds, which no glTF holds.
 */
import { DracoReader, refuse } from './bits.ts';
import { readAttributes, type DracoAttribute } from './attributes.ts';
import { readEdgebreaker, readSequential } from './connectivity.ts';

export type { DracoAttribute } from './attributes.ts';

/** A Draco mesh, opened: triangles over `points`, and the attributes each point has. */
export interface DracoMesh {
  readonly indices: Uint32Array;
  readonly points: number;
  readonly attributes: readonly DracoAttribute[];
}

/** `bytes` as a Draco triangle mesh. Throws, naming the reason, on anything else and on one cut short. */
export function decodeDraco(bytes: Uint8Array): DracoMesh {
  const reader = new DracoReader(bytes);
  if (String.fromCharCode(...reader.run(5)) !== 'DRACO') refuse('this is not one of its files');
  const major = reader.u8();
  const minor = reader.u8();
  if (major !== 2 || minor !== 2) refuse(`bitstream ${major}.${minor}, and this reads 2.2`);
  if (reader.u8() !== 1) refuse('a cloud of points, and this reads meshes');
  const method = reader.u8();
  if ((reader.u16() & 0x8000) !== 0) skipMetadata(reader);

  if (method === 0) {
    const { points, pointCount } = readSequential(reader);
    return {
      indices: points,
      points: pointCount,
      attributes: readAttributes(reader, pointCount, null),
    };
  }
  if (method !== 1) refuse(`a way of joining faces it does not name, ${method}`);
  const connectivity = readEdgebreaker(reader);
  return {
    indices: connectivity.points,
    points: connectivity.pointCount,
    attributes: readAttributes(reader, connectivity.pointCount, connectivity),
  };
}

/** What somebody wrote about the mesh and its attributes, which is not the mesh. */
function skipMetadata(reader: DracoReader): void {
  const element = (): void => {
    for (let entries = reader.varint(); entries > 0; entries--) {
      reader.run(reader.u8());
      reader.run(reader.varint());
    }
    for (let inner = reader.varint(); inner > 0; inner--) {
      reader.run(reader.u8());
      element();
    }
  };
  for (let attributes = reader.varint(); attributes > 0; attributes--) {
    reader.varint();
    element();
  }
  element();
}
