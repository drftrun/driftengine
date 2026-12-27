/**
 * What every interface pass of one renderer reads: the page of letters, and the pictures by their slots.
 *
 * Apart from the pass because a renderer has up to three of them, over the frame, under a shader that covers it and in the
 * world, and the letters of all three are on one page. What each of them draws with and where is its own.
 */
import {
  copyImageToTexture,
  generateMipChain,
  mipLevelCount,
  type MipPipelines,
  type PassDevice,
} from '@driftengine/core';
import type { GlyphAtlas, GlyphPage } from './glyphAtlas.ts';
import type { SpriteImage } from './spriteTexture.ts';

const TEXTURE_USAGE = 4 | 2 | 16; // TEXTURE_BINDING | COPY_DST | RENDER_ATTACHMENT
/** Where both halves read from: the unit the sprites borrow, and the one under it. See `spriteGl.ts`. */
export const LETTERS_UNIT = 30;
export const PICTURE_UNIT = 31;

/** A texture on whichever backend there is. `version` goes up when it is another one, for whoever bound it. */
export interface UiTexture {
  gl: WebGLTexture | null;
  gpu: GPUTexture | null;
  view: GPUTextureView | null;
  side: number;
  version: number;
}

const blank = (): UiTexture => ({ gl: null, gpu: null, view: null, side: 0, version: 0 });

/** The letters and the pictures an interface draws with, as textures on either backend, shared by every pass of it. */
export class UiStore {
  readonly letters = blank();
  readonly colored = blank();
  readonly pictures: (UiTexture | null)[] = [];
  private readonly free: number[] = [];
  private readonly waiting: { readonly slot: number; readonly image: SpriteImage }[] = [];
  private gl: WebGL2RenderingContext | null = null;
  private device: GPUDevice | null = null;
  private readonly mips = new Map<string, GPURenderPipeline>();
  private readonly mipPipelines: MipPipelines = {
    get: (key, describe) => {
      let made = this.mips.get(key);
      if (made === undefined)
        this.mips.set(key, (made = (this.device as GPUDevice).createRenderPipeline(describe())));
      return made;
    },
  };

  constructor(readonly atlas: GlyphAtlas) {}

  /** The device there is, told by the first pass that is registered. */
  use(device: PassDevice): void {
    if (this.gl !== null || this.device !== null) return;
    if (device.backend === 'webgl2') this.gl = device.gl;
    else this.device = device.device;
    for (const { slot, image } of this.waiting.splice(0)) this.fill(slot, image);
  }

  /** Keep a picture. Answers the slot `drawUiPicture` names it by. */
  addPicture(image: SpriteImage): number {
    const slot = this.free.pop() ?? this.pictures.length;
    this.pictures[slot] = blank();
    if (this.gl === null && this.device === null) this.waiting.push({ slot, image });
    else this.fill(slot, image);
    return slot;
  }

  removePicture(slot: number): void {
    const one = this.pictures[slot];
    if (one === null || one === undefined) return;
    this.drop(one);
    this.pictures[slot] = null;
    this.free.push(slot);
  }

  private fill(slot: number, image: SpriteImage): void {
    const one = this.pictures[slot];
    if (one === null || one === undefined) return;
    const { gl, device } = this;
    const { width, height } = image;
    one.version += 1;
    if (gl !== null) {
      one.gl = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + PICTURE_UNIT);
      gl.bindTexture(gl.TEXTURE_2D, one.gl);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, image);
      gl.generateMipmap(gl.TEXTURE_2D);
      smooth(gl, gl.LINEAR_MIPMAP_LINEAR);
      gl.bindTexture(gl.TEXTURE_2D, null);
      gl.activeTexture(gl.TEXTURE0);
    } else if (device !== null) {
      const levels = mipLevelCount(width, height);
      const format: GPUTextureFormat = 'rgba8unorm-srgb';
      const texture = device.createTexture({
        label: `ui2d.picture.${slot}`,
        size: [width, height],
        format,
        mipLevelCount: levels,
        usage: TEXTURE_USAGE,
      });
      copyImageToTexture(
        device,
        { source: image as GPUCopyExternalImageSource, flipY: false },
        { texture },
        { width, height },
      );
      generateMipChain(device, this.mipPipelines, texture, format, levels);
      one.gpu = texture;
      one.view = texture.createView();
    }
  }

  /** Send the letters that were painted since this was last asked. Before a draw that reads them. */
  sync(): void {
    this.send(this.atlas.distances, this.letters);
    this.send(this.atlas.colors, this.colored);
  }

  private send(page: GlyphPage, to: UiTexture): void {
    const { gl, device } = this;
    if (page.x1 === 0 && to.side === page.side) return;
    const fresh = to.side !== page.side;
    const { side, bytes } = page;
    if (gl !== null) {
      const [internal, format] = bytes === 1 ? [gl.R8, gl.RED] : [gl.SRGB8_ALPHA8, gl.RGBA];
      if (fresh) {
        if (to.gl !== null) gl.deleteTexture(to.gl);
        to.gl = gl.createTexture();
      }
      gl.activeTexture(gl.TEXTURE0 + LETTERS_UNIT);
      gl.bindTexture(gl.TEXTURE_2D, to.gl);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      if (fresh) {
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          internal,
          side,
          side,
          0,
          format,
          gl.UNSIGNED_BYTE,
          page.texels,
        );
        smooth(gl, gl.LINEAR);
      } else {
        /* A part of the page is chosen by the unpack state, which every other upload reads too, so it is put back. */
        gl.pixelStorei(gl.UNPACK_ROW_LENGTH, side);
        gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, page.x0);
        gl.pixelStorei(gl.UNPACK_SKIP_ROWS, page.y0);
        gl.texSubImage2D(
          gl.TEXTURE_2D,
          0,
          page.x0,
          page.y0,
          page.x1 - page.x0,
          page.y1 - page.y0,
          format,
          gl.UNSIGNED_BYTE,
          page.texels,
        );
        gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0);
        gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0);
        gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
      }
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
      gl.bindTexture(gl.TEXTURE_2D, null);
      gl.activeTexture(gl.TEXTURE0);
    } else if (device !== null) {
      if (fresh) {
        /*
         * The page it replaces is let go and not destroyed: a draw recorded earlier in this frame reads it still, and a
         * frame handed over with a texture that is gone is refused whole. A page grows two or three times in its
         * life, so what is held until it is collected is a few megabytes at most.
         */
        to.gpu = device.createTexture({
          label: bytes === 1 ? 'ui2d.letters' : 'ui2d.letters.colored',
          size: [side, side],
          format: bytes === 1 ? 'r8unorm' : 'rgba8unorm-srgb',
          usage: TEXTURE_USAGE,
        });
        to.view = to.gpu.createView();
      }
      const [x, y, w, h] = fresh
        ? [0, 0, side, side]
        : [page.x0, page.y0, page.x1 - page.x0, page.y1 - page.y0];
      device.queue.writeTexture(
        { texture: to.gpu as GPUTexture, origin: [x, y] },
        page.texels as Uint8Array<ArrayBuffer>,
        { offset: (y * side + x) * bytes, bytesPerRow: side * bytes, rowsPerImage: side },
        [w, h],
      );
    } else return;
    if (fresh) to.version += 1;
    to.side = side;
    page.sent();
  }

  private drop(one: UiTexture): void {
    if (one.gl !== null) this.gl?.deleteTexture(one.gl);
    one.gpu?.destroy();
    one.gl = one.gpu = one.view = null;
    one.version += 1;
    one.side = 0;
  }

  dispose(): void {
    for (const one of [this.letters, this.colored, ...this.pictures])
      if (one !== null) this.drop(one);
    this.pictures.length = 0;
    this.gl = this.device = null;
  }
}

function smooth(gl: WebGL2RenderingContext, small: number): void {
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, small);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
}
