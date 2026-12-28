import { paletteTextureWidth, validateSkinPalette } from '../../skinPalette.ts';

/**
 * The joint palette as a one-row `RGBA32F` texture, on WebGL2.
 *
 * Its own module rather than more lines in a 5,000-line renderer, and because the decision it
 * implements — width, cap, unit — lives in `skinPalette.ts` where both backends read it, per the
 * 2026-08-13 rule. This is only the binding half.
 *
 * **One storage level and `NEAREST` both filters, so there is no mip to select.** That is what
 * makes `texelFetch` in the vertex stage honest: an integer coordinate, no level inferred, and
 * nothing for the 2026-08-07 derivative rule to govern — the same property `pointShadowMap.ts`
 * records for its own allocation.
 *
 * `RGBA32F` is a sized internal format WebGL2 core accepts for `texStorage2D`. It is not
 * texture-filterable without an extension, which costs nothing here because nothing filters it.
 */

/** How this palette's joints are blended, written beside it: 1 for dual quaternions. Rewritten in place, never allocated. */
const BLEND = new Float32Array(4);
export class SkinPaletteTexture {
  private texture: WebGLTexture | null = null;
  /** What was sent last, as it was then: the array is its caller's, who may have filled it again since. Kept only where asked. */
  private kept = new Float32Array(0);
  private keptWidth = 0;
  private joints = 0;

  /** `keeps` where `again` may be asked. */
  constructor(private readonly keeps = false) {}

  /**
   * Upload a palette, reallocating only when the joint count changes.
   *
   * **The texture grows and never shrinks**, so the steady state is one `texSubImage2D` whatever
   * mix of rigs a frame draws. It was rebuilt whenever the joint count changed, which with one
   * texture for every skinned draw meant a character and a prop drawn in turn reallocated it at
   * every draw: a GPU allocation in the frame loop. The shader reads joints by index, so a texture
   * wider than the rig is read exactly as one that fits.
   */
  update(gl: WebGL2RenderingContext, palette: Float32Array, dual = false): void {
    validateSkinPalette(palette);
    const joints = palette.length / 16;
    const width = paletteTextureWidth(joints);

    if (this.texture === null || joints > this.joints) {
      if (this.texture !== null) gl.deleteTexture(this.texture);
      const created = gl.createTexture();
      if (created === null) throw new Error('skin palette: failed to create the palette texture');
      this.texture = created;
      this.joints = joints;
      gl.bindTexture(gl.TEXTURE_2D, created);
      /* A second row for how the joints are blended: see `SkinBlend`. */
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, width, 2);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    } else {
      gl.bindTexture(gl.TEXTURE_2D, this.texture);
    }

    if (this.keeps) {
      if (this.kept.length < palette.length) this.kept = new Float32Array(palette.length);
      this.kept.set(palette);
      this.keptWidth = width;
    }
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, width, 1, gl.RGBA, gl.FLOAT, palette);
    BLEND[0] = dual ? 1 : 0;
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 1, 1, 1, gl.RGBA, gl.FLOAT, BLEND);
  }

  /**
   * The same joints once more, into the texture as it is bound. It changes nothing a draw reads and makes a driver finish what was
   * drawn by it before what is drawn next: see `spillsShow`.
   */
  again(gl: WebGL2RenderingContext): void {
    if (this.texture === null || this.keptWidth === 0) return;
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, this.keptWidth, 1, gl.RGBA, gl.FLOAT, this.kept);
  }

  /** Bind to a **vertex-stage** unit. See `SKIN_PALETTE_TEXTURE_UNIT` for why that is free. */
  bind(gl: WebGL2RenderingContext, unit: number): void {
    if (this.texture === null) return;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, this.texture);
  }

  /** Whether anything has been uploaded, which is what decides the skinned draw path. */
  get ready(): boolean {
    return this.texture !== null;
  }

  dispose(gl: WebGL2RenderingContext): void {
    if (this.texture !== null) gl.deleteTexture(this.texture);
    this.texture = null;
    this.joints = 0;
  }
}
