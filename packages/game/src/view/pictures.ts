/** Pictures standing in the world: signs, plants, and characters drawn as a strip of frames. */
import { MeshBuilder } from '@driftengine/core';
import type {
  Camera,
  MeshHandle,
  RendererApi,
  SurfaceMaterial,
  SurfaceTextureHandle,
} from '@driftengine/core';
import type { Play } from '../runtime/play.ts';
import type { Images } from './images.ts';
import { between } from './placing.ts';
import { moverOf } from './movers.ts';

const model = new Float32Array(16);

export class Pictures {
  private quad: MeshHandle | null = null;
  private shining: MeshHandle | null = null;
  private readonly material: SurfaceMaterial<SurfaceTextureHandle> = {
    cutout: 0.4,
    doubleSided: true,
    roughnessScale: 1,
  };

  constructor(
    private readonly renderer: RendererApi,
    private readonly images: Images,
  ) {}

  /** A metre square standing on its lower edge, facing +z, with the whole picture on it. */
  private plane(glows: boolean): MeshHandle {
    const known = glows ? this.shining : this.quad;
    if (known !== null) return known;
    const mesh = new MeshBuilder()
      .addQuad([-0.5, 0, 0], [0.5, 0, 0], [0.5, 1, 0], [-0.5, 1, 0], [1, 1, 1])
      .build();
    mesh.uvs = new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]);
    /* A mesh built with no light of its own stays dark whatever its material asks for. */
    if (glows) mesh.emissive = new Float32Array(4).fill(1);
    const made = this.renderer.createMesh(mesh, { label: 'picture' });
    if (glows) this.shining = made;
    else this.quad = made;
    return made;
  }

  draw(play: Play, camera: Camera, alpha: number, seconds: number): void {
    for (const thing of play.having('picture')) {
      const file = thing.text('picture', 'file');
      if (!thing.shown || file === '') continue;
      const image = this.images.get(file, true);
      if (image.texture === null) continue;
      const columns = Math.max(1, thing.number('picture', 'columns'));
      const rows = Math.max(1, thing.number('picture', 'rows'));
      const frames = Math.max(1, thing.number('picture', 'frames'));
      const frame =
        thing.number('picture', 'first') +
        (frames === 1 ? 0 : Math.floor(seconds * thing.number('picture', 'rate')) % frames);
      const height = thing.number('picture', 'height');
      const width = height * (image.width / columns / (image.height / rows));
      between(thing, alpha, model, 0);
      if (thing.on('picture', 'faces')) {
        const dx = (camera.position[0] as number) - (model[12] as number);
        const dz = (camera.position[2] as number) - (model[14] as number);
        const length = Math.sqrt(dx * dx + dz * dz) || 1;
        const tall = Math.sqrt(
          (model[4] as number) ** 2 + (model[5] as number) ** 2 + (model[6] as number) ** 2,
        );
        model.set([
          (dz / length) * tall,
          0,
          (-dx / length) * tall,
          0,
          0,
          tall,
          0,
          0,
          dx / length,
          0,
          dz / length,
          0,
        ]);
      }
      for (let i = 0; i < 3; i += 1) {
        model[i] = (model[i] as number) * width;
        model[4 + i] = (model[4 + i] as number) * height;
      }
      const { material } = this;
      material.albedo = image.texture;
      material.uScale = 1 / columns;
      material.vScale = 1 / rows;
      material.uOffset = (frame % columns) / columns;
      /* Rows are counted from the top and a picture's own coordinates from the bottom. */
      material.vOffset = 1 - (Math.floor(frame / columns) + 1) / rows;
      const glow = thing.number('picture', 'glow');
      material.emissiveScale = glow > 0 ? [glow, glow, glow] : undefined;
      material.emissive = glow > 0 ? image.texture : null;
      this.renderer.setMaterial(material);
      this.renderer.drawMesh(this.plane(glow > 0), model, 0, null, moverOf(thing, 'picture'));
    }
    this.renderer.setMaterial(null);
  }

  dispose(): void {
    for (const one of [this.quad, this.shining]) if (one !== null) this.renderer.disposeMesh(one);
  }
}
