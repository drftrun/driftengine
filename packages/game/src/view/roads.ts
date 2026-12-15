/** Roads, drawn: each one's surface and what is beside it, one mesh of each. */
import type {
  MeshHandle,
  RendererApi,
  ShadowCasterSink,
  SurfaceMaterial,
  SurfaceTextureHandle,
} from '@driftengine/core';
import { roadOf } from '../road/roads.ts';
import { roadMeshes } from '../road/surface.ts';
import type { Play } from '../runtime/play.ts';
import type { Thing } from '../runtime/thing.ts';
import type { Images } from './images.ts';
import { wear } from './dressed.ts';
import { worldly } from './placing.ts';

interface Laid {
  readonly key: string;
  readonly surface: MeshHandle;
  readonly beside: MeshHandle | null;
}

export class Roads {
  private readonly laid = new Map<string, Laid>();
  private readonly tar: SurfaceMaterial<SurfaceTextureHandle> = { reflectivity: 0.03 };
  private readonly stone: SurfaceMaterial<SurfaceTextureHandle> = { reflectivity: 0.04 };

  constructor(
    private readonly renderer: RendererApi,
    private readonly images: Images,
  ) {}

  private of(thing: Thing): Laid {
    const key = JSON.stringify([
      thing.source.components?.['road'],
      thing.source.position,
      thing.source.rotation,
    ]);
    const known = this.laid.get(thing.id);
    if (known?.key === key) return known;
    if (known !== undefined) this.release(known);
    const { surface, beside } = roadMeshes(roadOf(thing), thing.data('road'));
    const made: Laid = {
      key,
      surface: this.renderer.createMesh(surface, { label: 'road' }),
      beside:
        beside === null ? null : this.renderer.createMesh(beside, { label: 'beside the road' }),
    };
    this.laid.set(thing.id, made);
    return made;
  }

  cast(play: Play, sink: ShadowCasterSink): void {
    for (const thing of play.having('road')) {
      if (!thing.shown) continue;
      const { beside } = this.of(thing);
      if (beside !== null) sink.mesh(beside, worldly(thing));
    }
  }

  draw(play: Play): void {
    for (const thing of play.having('road')) {
      if (!thing.shown) continue;
      const { surface, beside } = this.of(thing);
      const tar = this.images.pattern(thing.text('road', 'pattern'));
      if (tar !== null) wear(this.tar, tar, 1);
      this.renderer.setMaterial(this.tar);
      this.renderer.drawMesh(surface, worldly(thing));
      if (beside === null) continue;
      const stone = this.images.pattern('concrete');
      if (stone !== null) wear(this.stone, stone, 1);
      this.renderer.setMaterial(this.stone);
      this.renderer.drawMesh(beside, worldly(thing));
    }
    this.renderer.setMaterial(null);
  }

  /** Give back the roads of things that are not in this run. */
  sweep(play: Play): void {
    for (const [id, one] of this.laid) {
      if (play.find(id)?.components.has('road') === true) continue;
      this.release(one);
      this.laid.delete(id);
    }
  }

  private release(one: Laid): void {
    this.renderer.disposeMesh(one.surface);
    if (one.beside !== null) this.renderer.disposeMesh(one.beside);
  }

  dispose(): void {
    for (const one of this.laid.values()) this.release(one);
    this.laid.clear();
  }
}
