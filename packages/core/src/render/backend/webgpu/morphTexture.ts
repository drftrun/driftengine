import type { MeshData } from '@driftengine/drft';
import { MORPH_TURN_STEPS, morphTexels } from '../../morphTexels.ts';
import type { MorphTexels } from '../../morphTexels.ts';

/**
 * A mesh's morph deltas as an `rgba32float` texture, on WebGPU.
 *
 * The twin of the WebGL2 module of this name, and **`rgba` where that one may be `rgb`**: WebGPU has no three-channel float
 * format at all. The fourth channel is how far each target turns the surface, and nothing where it turns none.
 */
export class MorphTexture {
  private texture: GPUTexture | null = null;
  private cachedView: GPUTextureView | null = null;
  readonly width: number;
  readonly targetCount: number;
  /** The targets that are a way round, and what each goes round with. See `MeshData.morphArcs`. */
  readonly arcs: readonly number[];
  /** How far one step of a turn is: see `uMorphTurnStep`. */
  readonly turnStep: number;

  constructor(device: GPUDevice, made: MorphTexels) {
    const { width, rows, texels } = made;
    this.targetCount = made.targetCount;
    this.arcs = made.arcs;
    this.width = width;
    this.turnStep = made.normalScale / MORPH_TURN_STEPS;

    this.texture = device.createTexture({
      label: `morph.deltas:${made.targetCount}`,
      size: { width, height: rows },
      format: 'rgba32float',
      usage: TEXTURE_USAGE.TEXTURE_BINDING | TEXTURE_USAGE.COPY_DST,
    });
    device.queue.writeTexture(
      { texture: this.texture },
      texels,
      { bytesPerRow: width * 16, rowsPerImage: rows },
      { width, height: rows },
    );
  }

  /** A mesh's, or null for one that has none. */
  static of(device: GPUDevice, data: MeshData): MorphTexture | null {
    if (data.morphTargets === undefined) return null;
    const made = morphTexels(data, 4, device.limits?.maxTextureDimension2D);
    return made === null ? null : new MorphTexture(device, made);
  }

  view(): GPUTextureView | null {
    if (this.texture === null) return null;
    if (this.cachedView === null) this.cachedView = this.texture.createView();
    return this.cachedView;
  }

  dispose(): void {
    this.texture?.destroy();
    this.texture = null;
    this.cachedView = null;
  }
}

/* Spelled out, because the global is not in the TypeScript lib this package compiles against. */
const TEXTURE_USAGE = { COPY_DST: 0x02, TEXTURE_BINDING: 0x04 } as const;
