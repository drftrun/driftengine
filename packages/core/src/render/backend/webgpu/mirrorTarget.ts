/**
 * A material's flat mirror on WebGPU: its picture with a chain, what it is drawn through, and the
 * camera and the plane it was last drawn for. See `surfaceMirror.ts` for what one is.
 *
 * **In the format the world's pipelines draw to**, as every target they draw into must be. Where that is
 * bytes the pass writes them on the sRGB curve itself and they are read through a view that takes it
 * off again, and the chain is averaged through the same view: in light, as WebGL2's is.
 */
import { Camera } from '../../camera.ts';
import type { ReflectionSize } from '../../planarReflectionDraw.ts';
import { mirrorLevels, mirrorSize } from '../../surfaceMirror.ts';
import { GpuSceneCaptureTarget } from './sceneCaptureTarget.ts';
import { SnapshotMips } from './snapshotMips.ts';
import type { MipPipelines } from './surfaceTexturePass.ts';

const USAGE = 0x10 | 0x4; // RENDER_ATTACHMENT | TEXTURE_BINDING

export class GpuMirror {
  readonly camera = new Camera();
  /** The plane the picture was taken across, toward the eye; and the half of the world it drew. */
  readonly plane = new Float32Array(4);
  readonly clip = new Float32Array(4);
  /** Whether there is a picture to show at all. */
  drawn = false;
  /** Drawn at no size: `setMirrorResolution` with 0. Nothing is drawn into it and it shows no picture. */
  skipped = false;
  disposed = false;
  /** The whole chain as light, which a material reads, and its sharpest level as the pass writes it. */
  view: GPUTextureView | null = null;
  attachment: GPUTextureView | null = null;
  target: GpuSceneCaptureTarget | null = null;
  mips: SnapshotMips | null = null;
  private texture: GPUTexture | null = null;
  private readonly size: ReflectionSize = { width: 0, height: 0 };

  constructor(
    private readonly device: GPUDevice,
    private pipelines: MipPipelines,
    private format: GPUTextureFormat,
    /** Its share of the frame, which `setMirrorResolution` moves: the target is fitted to it at the next draw. */
    public resolution: number,
  ) {}

  /** Whether its texels are light as it stands, rather than bytes on the sRGB curve. */
  /** Drawn by these pipelines into this format from the next fit, after a quality changed while the game runs. */
  retarget(
    pipelines: MipPipelines,
    format: GPUTextureFormat,
    retire: (texture: GPUTexture) => void,
  ): void {
    this.pipelines = pipelines;
    if (format === this.format) return;
    this.format = format;
    if (this.texture !== null) retire(this.texture);
    this.texture = null;
    this.size.width = 0;
    this.size.height = 0;
  }

  get float(): boolean {
    return this.format === 'rgba16float';
  }

  /** Whether it was made again at the size the frame asks for now; `retire` is given what it was. */
  fit(frameWidth: number, frameHeight: number, retire: (texture: GPUTexture) => void): boolean {
    const { width, height } = this.size;
    mirrorSize(
      frameWidth,
      frameHeight,
      this.resolution,
      this.device.limits.maxTextureDimension2D,
      this.size,
    );
    if (this.texture !== null && this.size.width === width && this.size.height === height) {
      return false;
    }
    if (this.texture !== null) retire(this.texture);
    this.target?.dispose();
    this.drawn = false;
    const asLight = this.float ? this.format : (`${this.format}-srgb` as GPUTextureFormat);
    const texture = this.device.createTexture({
      label: 'mirror.color',
      size: [this.size.width, this.size.height],
      mipLevelCount: mirrorLevels(this.size),
      format: this.format,
      viewFormats: this.float ? [] : [asLight],
      usage: USAGE,
    });
    this.texture = texture;
    this.view = texture.createView({ format: asLight });
    this.attachment = texture.createView({ baseMipLevel: 0, mipLevelCount: 1 });
    this.target = new GpuSceneCaptureTarget(this.device, this.size.width, this.size.height);
    this.mips = new SnapshotMips(
      this.device,
      this.pipelines,
      texture,
      asLight,
      null,
      'mirror.mips',
      /* Held to light before the first average, as the frame's own copy is: one texel that is not a
         number would fill every coarser one above it. The held read fetches, so it needs no sampler. */
      true,
    );
    return true;
  }

  dispose(): void {
    this.texture?.destroy();
    this.target?.dispose();
    this.texture = null;
    this.view = null;
    this.attachment = null;
    this.target = null;
    this.mips = null;
    this.drawn = false;
    this.disposed = true;
  }
}
