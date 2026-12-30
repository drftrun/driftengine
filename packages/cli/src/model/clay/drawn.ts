/** A mesh drawn while a hand works on it: its places sent over as they move, and all of it made anew only when it has other triangles. */
import type { MeshHandle, RendererApi, ShadowCasters } from '@driftengine/core';
import type { MeshData } from '@driftengine/drft';
import type { Clay } from './clay.ts';

const IDENTITY = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
/** No oftener than this it is made anew while a hand goes on, in milliseconds: until then what is new waits, and what was there goes along. */
const ANEW = 90;

/** Draws clay while somebody works on it, and sends the card only what moved. */
export class ClayDrawn {
  private mesh: MeshHandle | null = null;
  private count = 0;
  private made = -Infinity;

  constructor(
    private readonly renderer: RendererApi,
    private readonly clay: Clay,
  ) {}

  /** Before the frame it is drawn in. `isResting` is that no hand is on it, and all of it may be shown at once. */
  follow(now: number, isResting: boolean): void {
    const { clay } = this;
    if (this.mesh === null || (clay.isRemade && (isResting || now - this.made > ANEW))) {
      this.dispose();
      const { positions, normals, colors, emissive, roughness, specular, indices } = clay.mesh();
      const plain: MeshData = {
        positions,
        normals,
        colors,
        emissive,
        indices,
        ...(roughness === undefined ? {} : { roughness }),
        ...(specular === undefined ? {} : { specular }),
      };
      this.count = positions.length / 3;
      this.mesh = this.renderer.createMesh(plain, { dynamic: true, label: 'worked on by hand' });
      this.made = now;
      clay.isRemade = false;
      clay.dirty.clear();
      return;
    }
    if (clay.dirty.size === 0) return;
    clay.dirty.clear();
    const places = clay.lanes.of('positions').subarray(0, this.count * 3);
    this.renderer.updateMesh(
      this.mesh,
      places,
      clay.lanes.of('normals').subarray(0, this.count * 3),
    );
  }

  draw(): void {
    if (this.mesh === null) return;
    this.renderer.setMaterial({});
    this.renderer.drawMesh(this.mesh, IDENTITY);
  }
  cast(sink: Parameters<ShadowCasters>[0]): void {
    if (this.mesh !== null) sink.mesh(this.mesh, IDENTITY);
  }
  dispose(): void {
    if (this.mesh !== null) this.renderer.disposeMesh(this.mesh);
    this.mesh = null;
  }
}
