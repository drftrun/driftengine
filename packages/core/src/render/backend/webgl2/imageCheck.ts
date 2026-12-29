/**
 * Whether surface pictures come back as themselves in a WebGL2 context on this device, asked before a renderer is made.
 *
 * One flat colour, put into a texture the way a game's own are, by the class that does it, and read as the lit shader reads
 * one: near, from far off at a slant, and by the texel. **Flat, so that every filter and every level of it is the one
 * number**, and whatever comes back otherwise is the device. See `imageWays.ts` for why it is asked and what is done.
 *
 * It costs a context of its own for as long as it takes, one program of a few lines and one read back, and on a host that
 * cannot make a picture or a second context nothing is asked and pictures go as they are given.
 */
import { compileProgram } from '../../shader.ts';
import { FULLSCREEN_VERT } from '../../shaders/fullscreen.ts';
import { AS_GIVEN, chooseImageWay, imagesGo } from '../../imageWays.ts';
import type { ImageAnswer, ImageWay } from '../../imageWays.ts';
import { SurfaceTexture } from '../../surfaceTexture.ts';
import { canvasOf } from '../../tileImage.ts';

const SIDE = 16;
/** Bright enough for a share of it to show, unequal so that a swap would, and opaque as nearly every surface is. */
const COLOUR = [200, 128, 60, 255] as const;
/** The same once the sampler has decoded it from sRGB. */
const DECODED = [147, 55, 12, 255] as const;
/** Near, far off at a slant, and by the texel. */
const READS = 3;
/** The colour with no picture in it at all, drawn beside them: a browser that scrambles what is read back scrambles this too. */
const PLACES = READS + 1;

const FRAGMENT = `#version 300 es
precision highp float;
uniform highp sampler2DArray uPicture;
out vec4 fragColor;
void main() {
  int read = int(gl_FragCoord.x) / 2;
  vec2 at = gl_FragCoord.xy;
  vec4 near = texture(uPicture, vec3(at / 256.0, 0.0));
  vec4 far = texture(uPicture, vec3(at * vec2(0.3, 0.05), 0.0));
  vec4 texel = texelFetch(uPicture, ivec3(3, 3, 0), 0);
  vec4 plain = vec4(${COLOUR.map((value) => `${value}.0 / 255.0`).join(', ')});
  fragColor = read == 0 ? near : read == 1 ? far : read == 2 ? texel : plain;
}
`;

const UNASKED: ImageAnswer = { way: AS_GIVEN, fault: '' };

/** What a WebGL2 context here makes of a picture. Never throws: a device that cannot be asked is taken at its word. */
export async function checkImages(): Promise<ImageAnswer> {
  // platform: browser default — a host with no pictures of this kind hands over none either
  if (typeof createImageBitmap === 'undefined' || typeof ImageData === 'undefined') return UNASKED;
  const gl = canvasOf(PLACES * 2, 2)?.getContext(
    'webgl2' as '2d',
    {
      antialias: false,
      depth: false,
    } as CanvasRenderingContext2DSettings,
  ) as unknown as WebGL2RenderingContext | null;
  if (gl === null || gl === undefined) return UNASKED;
  const pictures: ImageBitmap[] = [];
  try {
    const texels = new Uint8ClampedArray(SIDE * SIDE * 4 * 4);
    for (let i = 0; i < texels.length; i += 1) texels[i] = COLOUR[i % 4] as number;
    const image = new ImageData(texels, SIDE * 2, SIDE * 2);
    const authored = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' } as const;
    pictures.push(
      ...(await Promise.all([
        // platform: browser default — the pictures a game's own surfaces are made of
        createImageBitmap(image, { ...authored, resizeWidth: SIDE, resizeHeight: SIDE }),
        // platform: browser default — the same, at the size it came in
        createImageBitmap(image, authored),
      ])),
    );
    const reads = readerOf(gl, pictures);
    if (!reads.honest()) return UNASKED;
    return chooseImageWay(
      reads.read,
      [DECODED, COLOUR].flatMap((colour) => Array.from({ length: READS }, () => colour)),
    );
  } catch {
    return UNASKED;
  } finally {
    for (const picture of pictures) picture.close();
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
}

/** Draws each picture, the first as a colour and the second as numbers, and answers what came back, read by read. */
function readerOf(gl: WebGL2RenderingContext, pictures: readonly ImageBitmap[]) {
  const program = compileProgram(gl, FULLSCREEN_VERT, FRAGMENT, 'imageCheck');
  gl.useProgram(program);
  gl.uniform1i(gl.getUniformLocation(program, 'uPicture'), 0);
  gl.viewport(0, 0, PLACES * 2, 2);
  const back = new Uint8Array(PLACES * 2 * 2 * 4);
  const at = (place: number): number[] => Array.from(back.subarray(place * 8, place * 8 + 4));
  const read = (way: ImageWay): number[][] => {
    imagesGo(gl, way);
    return pictures.flatMap((picture, i) => {
      const texture = new SurfaceTexture(gl, picture, { colorSpace: i === 0 ? 'srgb' : 'linear' });
      texture.bind(gl, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.readPixels(0, 0, PLACES * 2, 2, gl.RGBA, gl.UNSIGNED_BYTE, back);
      texture.dispose(gl);
      return Array.from({ length: READS }, (_, place) => at(place));
    });
  };
  const honest = (): boolean => {
    read(AS_GIVEN);
    return at(READS).every((value, c) => Math.abs(value - (COLOUR[c] as number)) <= 1);
  };
  return { read, honest };
}
