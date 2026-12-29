/**
 * Whether surface pictures come back as themselves on this device, in words that fit a screenshot.
 *
 * It is what every WebGL2 renderer asks before it is made (`imageCheck.ts` in the engine). Open it on a phone that shows a
 * game's surfaces too dark. `?fault=upload`, `?fault=filter`, `?fault=chain` and `?fault=smooth` make each kind of fault here, by standing
 * between the engine and the context, so the check has something to find on a device that has none of them.
 */
import { checkImages } from '../../packages/core/src/render/backend/webgl2/imageCheck.ts';

const fault = new URLSearchParams(location.search).get('fault');
const proto = WebGL2RenderingContext.prototype;

/** Every number of a picture at 0.7 of itself. */
function darkened(picture: ImageBitmap): Uint8Array {
  const pen = new OffscreenCanvas(picture.width, picture.height).getContext('2d');
  if (pen === null) throw new Error('imageCheck: no canvas');
  pen.drawImage(picture, 0, 0);
  const { data } = pen.getImageData(0, 0, picture.width, picture.height);
  return Uint8Array.from(data, (value, i) => (i % 4 === 3 ? value : Math.round(value * 0.7)));
}

if (fault === 'upload') {
  const sub = proto.texSubImage3D as (...sent: unknown[]) => void;
  proto.texSubImage3D = function (this: WebGL2RenderingContext, ...sent: unknown[]) {
    const last = sent.at(-1);
    if (last instanceof ImageBitmap) sent[sent.length - 1] = darkened(last);
    sub.apply(this, sent);
  } as typeof proto.texSubImage3D;
}
if (fault === 'filter' || fault === 'chain' || fault === 'smooth') {
  /* The texture is filled again, dark, where it is filtered so or given a chain, which is what the shader then finds. */
  const again = (gl: WebGL2RenderingContext): void => {
    const dark = new Uint8Array(16 * 16 * 4).map((_, i) => (i % 4 === 3 ? 255 : 90));
    gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, 0, 16, 16, 1, gl.RGBA, gl.UNSIGNED_BYTE, dark);
  };
  const [filtered, chained, set] = [proto.texParameterf, proto.generateMipmap, proto.texParameteri];
  if (fault === 'filter')
    proto.texParameterf = function (this: WebGL2RenderingContext, target, name, value) {
      filtered.call(this, target, name, value);
      again(this);
    };
  else if (fault === 'smooth')
    proto.texParameteri = function (this: WebGL2RenderingContext, target, name, value) {
      set.call(this, target, name, value);
      if (name === this.TEXTURE_MAG_FILTER && value === this.LINEAR) again(this);
    };
  else
    proto.generateMipmap = function (this: WebGL2RenderingContext, target) {
      again(this);
      chained.call(this, target);
    };
}

const took: number[] = [];
let answer = await checkImages();
for (let i = 0; i < 5; i += 1) {
  const from = performance.now();
  answer = await checkImages();
  took.push(performance.now() - from);
}
document.body.textContent = [
  answer.fault === '' ? 'Surface pictures read as they are here.' : answer.fault,
  `The way they go: ${JSON.stringify(answer.way)}`,
  `Asking took ${took.map((ms) => ms.toFixed(1)).join(', ')} ms`,
  navigator.userAgent,
].join('\n');
Object.assign(globalThis, { imageCheck: { ...answer, took } });
