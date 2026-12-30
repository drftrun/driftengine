import type { MeshData } from '@driftengine/drft';

/** Coordinates for a picture, a metre to its side, from whichever way each face looks. */
export function wrapped(mesh: MeshData, size = 1): MeshData {
  const count = mesh.positions.length / 3;
  const uvs = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) {
    const [x, y, z] = [
      mesh.positions[i * 3]!,
      mesh.positions[i * 3 + 1]!,
      mesh.positions[i * 3 + 2]!,
    ];
    const [nx, ny, nz] = [mesh.normals[i * 3]!, mesh.normals[i * 3 + 1]!, mesh.normals[i * 3 + 2]!];
    const [ax, ay, az] = [Math.abs(nx), Math.abs(ny), Math.abs(nz)];
    const [u, v] =
      ay > ax && ay >= az
        ? [x, z * Math.sign(ny)]
        : ax >= az
          ? [-z * Math.sign(nx), -y]
          : [x * Math.sign(nz), -y];
    uvs[i * 2] = u / size;
    uvs[i * 2 + 1] = v / size;
  }
  const { tangents: _, ...rest } = mesh;
  return { ...rest, uvs };
}
