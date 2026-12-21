/**
 * A material's flat mirror on WebGL2: its picture with a chain, the framebuffers it is drawn through,
 * and the camera and the plane it was last drawn for. See `surfaceMirror.ts` for what one is.
 *
 * **A 2D texture of its own**, because it is read where the refraction's copy is and that slot is one:
 * a scene capture is a layer of an array. On the sRGB curve where the frame is bytes, which the GPU
 * lays on as it writes and takes off as it reads, averages in light, and so the chain is right too.
 */
import { Camera } from '../../camera.ts';
import type { ReflectionSize } from '../../planarReflectionDraw.ts';
import { mirrorLevels, mirrorSize } from '../../surfaceMirror.ts';
import { GlSceneCaptureTarget } from './sceneCaptureTarget.ts';

export class GlMirror {
  readonly camera = new Camera();
  /** The plane the picture was taken across, toward the eye; and the half of the world it drew. */
  readonly plane = new Float32Array(4);
  readonly clip = new Float32Array(4);
  /** Whether there is a picture to show at all. */
  drawn = false;
  disposed = false;
  texture: WebGLTexture | null = null;
  private target: GlSceneCaptureTarget | null = null;
  private readonly size: ReflectionSize = { width: 0, height: 0 };

  /** Drawn at no size: `setMirrorResolution` with 0. Nothing is drawn into it and it shows no picture. */
  skipped = false;

  constructor(
    /** Its share of the frame, which `setMirrorResolution` moves: the target is fitted to it at the next draw. */
    public resolution: number,
    private float: boolean,
    private samples: number,
    private readonly maxTextureSize: number,
  ) {}

  /** Draw into a target of another format or sample count from the next `fit`, as the frame's quality now says. */
  retarget(float: boolean, samples: number): void {
    if (float === this.float && samples === this.samples) return;
    this.float = float;
    this.samples = samples;
    this.size.width = 0;
  }

  /** The target at the size the frame asks for now, made again where that has changed. */
  fit(gl: WebGL2RenderingContext, frameWidth: number, frameHeight: number): GlSceneCaptureTarget {
    const { width, height } = this.size;
    mirrorSize(frameWidth, frameHeight, this.resolution, this.maxTextureSize, this.size);
    if (this.target !== null && this.size.width === width && this.size.height === height) {
      return this.target;
    }
    this.release(gl);
    const texture = gl.createTexture();
    if (texture === null) throw new Error('createMirror: a GL texture could not be created');
    const format = this.float ? gl.RGBA16F : gl.SRGB8_ALPHA8;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texStorage2D(
      gl.TEXTURE_2D,
      mirrorLevels(this.size),
      format,
      this.size.width,
      this.size.height,
    );
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindTexture(gl.TEXTURE_2D, null);
    this.texture = texture;
    this.target = new GlSceneCaptureTarget(
      gl,
      () => {
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
      },
      this.size.width,
      this.size.height,
      this.samples,
      format,
    );
    return this.target;
  }

  /** Fill the chain from what was just drawn. */
  finish(gl: WebGL2RenderingContext): void {
    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.bindTexture(gl.TEXTURE_2D, null);
    this.drawn = true;
  }

  dispose(gl: WebGL2RenderingContext): void {
    this.release(gl);
    this.disposed = true;
  }

  private release(gl: WebGL2RenderingContext): void {
    this.target?.dispose(gl);
    if (this.texture !== null) gl.deleteTexture(this.texture);
    this.target = null;
    this.texture = null;
    this.drawn = false;
  }
}
