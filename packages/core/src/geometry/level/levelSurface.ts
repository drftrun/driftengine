/** A surface as it is written, a corner at a time: where, which way, which colour and where in a picture of metres. */
import type { MeshData } from '../../render/mesh.ts';
import { GrowableF32, GrowableU32 } from '../growable.ts';

export class LevelSurface {
  private readonly positions = new GrowableF32();
  private readonly normals = new GrowableF32();
  private readonly colors = new GrowableF32();
  private readonly uvs = new GrowableF32();
  private readonly indices = new GrowableU32();
  count = 0;

  corner(
    x: number,
    y: number,
    z: number,
    nx: number,
    ny: number,
    nz: number,
    r: number,
    g: number,
    b: number,
    u: number,
    v: number,
  ): number {
    this.positions.push(x, y, z);
    this.normals.push(nx, ny, nz);
    this.colors.push(r, g, b);
    this.uvs.push(u, v);
    return this.count++;
  }
  triangle(a: number, b: number, c: number): void {
    this.indices.push(a, b, c);
  }
  finish(): MeshData {
    return {
      positions: this.positions.toTyped(),
      normals: this.normals.toTyped(),
      colors: this.colors.toTyped(),
      emissive: new Float32Array(this.count),
      uvs: this.uvs.toTyped(),
      indices: this.indices.toTyped(),
    };
  }
}
