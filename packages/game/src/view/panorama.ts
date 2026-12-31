/**
 * A photograph of a whole sky, wrapped round the world: what is seen where nothing stands, and what a scene is lit by.
 *
 * It is an equirectangular picture, twice as wide as it is high. An `.hdr` file holds how bright things really were, so
 * the sun in it lights; any other picture holds what a screen can show, and is taken for a bright day's worth of that.
 */
import { readExr, readRadianceHdr } from '@driftengine/assets';
import { decodable } from './images.ts';
import type {
  Camera,
  MeshData,
  MeshHandle,
  RendererApi,
  SurfaceMaterial,
  SurfaceTextureHandle,
  Vec3,
} from '@driftengine/core';
import { fileOf } from './doing.ts';
import type { During } from './doing.ts';
import type { AssetSource } from './images.ts';

export interface SkyPicture {
  readonly width: number;
  readonly height: number;
  /** Linear light, three numbers a pixel, from the top. */
  readonly data: Float32Array;
}

/** How far away it is drawn: past everything a scene holds, and inside what the camera sees. */
const FAR = 1800;
/** The widest that is shown behind a scene. Light needs less, and a texture of 8K is a quarter of a gigabyte. */
const WIDEST = 4096;

const toLinear = (byte: number): number => {
  const s = byte / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};
const toByte = (linear: number): number => {
  const l = Math.min(1, Math.max(0, linear));
  return 255 * (l <= 0.0031308 ? l * 12.92 : 1.055 * l ** (1 / 2.4) - 0.055);
};

/** The inside of a ball whose columns and rows are the picture's, as the engine turns one into light. */
function dome(): MeshData {
  const [around, down] = [64, 32];
  const count = (around + 1) * (down + 1);
  const positions = new Float32Array(count * 3);
  const normals = new Float32Array(count * 3);
  const uvs = new Float32Array(count * 2);
  for (let row = 0, n = 0; row <= down; row += 1) {
    const from = (row / down) * Math.PI;
    for (let column = 0; column <= around; column += 1, n += 1) {
      /* The middle column is -Z, and +X three quarters across. */
      const yaw = (column / around - 0.5) * Math.PI * 2;
      const at: Vec3 = [
        Math.sin(from) * Math.sin(yaw),
        Math.cos(from),
        -Math.sin(from) * Math.cos(yaw),
      ];
      positions.set(at, n * 3);
      normals.set([-at[0], -at[1], -at[2]], n * 3);
      uvs.set([column / around, 1 - row / down], n * 2);
    }
  }
  const indices = new Uint32Array(around * down * 6);
  for (let row = 0, n = 0; row < down; row += 1)
    for (let column = 0; column < around; column += 1, n += 6) {
      const a = row * (around + 1) + column;
      const b = a + around + 1;
      indices.set([a, a + 1, b, b, a + 1, b + 1], n);
    }
  return {
    positions,
    normals,
    uvs,
    /* Black, so that no lamp lights the sky: what it shows is all its own. */
    colors: new Float32Array(count * 3),
    emissiveColor: new Float32Array(count * 3).fill(1),
    emissive: new Float32Array(count).fill(1),
    indices,
  };
}

async function readSky(path: string, blob: Blob): Promise<SkyPicture> {
  if (/\.hdr$/i.test(path)) return readRadianceHdr(new Uint8Array(await blob.arrayBuffer()));
  if (/\.exr$/i.test(path)) {
    /* Light kept as light, as an .hdr's is: red, green and blue of each texel, without its alpha. */
    const { width, height, data } = await readExr(new Uint8Array(await blob.arrayBuffer()));
    const rgb = new Float32Array(width * height * 3);
    for (let i = 0, j = 0; i < data.length; i += 4, j += 3) rgb.set(data.subarray(i, i + 3), j);
    return { width, height, data: rgb };
  }
  const bitmap = await createImageBitmap(await decodable(path, blob));
  const width = Math.min(bitmap.width, WIDEST);
  const height = Math.max(1, Math.round((bitmap.height * width) / bitmap.width));
  const canvas = new OffscreenCanvas(width, height);
  const pen = canvas.getContext('2d');
  if (pen === null) throw new Error('this browser gives no canvas to read it with');
  pen.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  const bytes = pen.getImageData(0, 0, width, height).data;
  const data = new Float32Array(width * height * 3);
  for (let i = 0, n = 0; i < bytes.length; i += 4, n += 3)
    for (let c = 0; c < 3; c += 1) data[n + c] = toLinear(bytes[i + c] as number) * 1.6;
  return { width, height, data };
}

/** What is shown of it: as bright as a screen goes, from the bottom row up, and no wider than it has to be. */
function shown(picture: SkyPicture): { readonly image: ImageData; readonly gain: number } {
  const step = Math.max(1, Math.ceil(picture.width / WIDEST));
  const width = Math.floor(picture.width / step);
  const height = Math.floor(picture.height / step);
  /* All but the brightest hundredth fits under white, and the sun is white in any photograph. */
  const some: number[] = [];
  const stride = Math.max(1, Math.floor(picture.data.length / 60_000)) * 3;
  for (let i = 0; i < picture.data.length; i += stride)
    some.push(Math.max(...picture.data.subarray(i, i + 3)));
  some.sort((a, b) => a - b);
  const gain = Math.max(0.05, some[Math.floor(some.length * 0.985)] ?? 1);
  const bytes = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y += 1)
    for (let x = 0; x < width; x += 1) {
      const from = ((height - 1 - y) * step * picture.width + x * step) * 3;
      const to = (y * width + x) * 4;
      for (let c = 0; c < 3; c += 1)
        bytes[to + c] = toByte((picture.data[from + c] as number) / gain);
      bytes[to + 3] = 255;
    }
  return { image: new ImageData(bytes, width, height), gain };
}

/** The mean light of a band of rows, for the haze and for what a scene shows until it has been photographed. */
function band(picture: SkyPicture, from: number, to: number): Vec3 {
  const out: Vec3 = [0, 0, 0];
  let n = 0;
  const first = Math.floor(picture.height * from);
  const last = Math.max(first + 1, Math.floor(picture.height * to));
  for (let y = first; y < last; y += 2)
    for (let x = 0; x < picture.width; x += 4, n += 1)
      for (let c = 0; c < 3; c += 1)
        /* Held, so one pixel of sun is not the colour of the whole horizon. */
        out[c] += Math.min(4, picture.data[(y * picture.width + x) * 3 + c] as number);
  return out.map((sum) => sum / Math.max(1, n)) as Vec3;
}

export interface ReadSky {
  readonly path: string;
  readonly picture: SkyPicture;
  readonly above: Vec3;
  readonly horizon: Vec3;
  /** Towards where it is brightest. */
  readonly sun: Vec3;
}

/** Towards the brightest part, taken over small squares so that a lamp on a mast is not the sun. */
function brightest({ width, height, data }: SkyPicture): Vec3 {
  const square = Math.max(1, Math.floor(width / 256));
  let [most, column, row] = [-1, width / 2, height / 4];
  for (let y = 0; y + square <= height; y += square)
    for (let x = 0; x + square <= width; x += square) {
      let sum = 0;
      for (let k = 0; k < square; k += 1) {
        const at = ((y + k) * width + x + k) * 3;
        sum += (data[at] as number) + (data[at + 1] as number) + (data[at + 2] as number);
      }
      if (sum > most) [most, column, row] = [sum, x + square / 2, y + square / 2];
    }
  const yaw = (column / width - 0.5) * Math.PI * 2;
  const from = (row / height) * Math.PI;
  return [Math.sin(from) * Math.sin(yaw), Math.cos(from), -Math.sin(from) * Math.cos(yaw)];
}

export class Panorama {
  /** The picture a scene has for its sky, once it has been read. */
  sky: ReadSky | null = null;
  private asked = '';
  private mesh: MeshHandle | null = null;
  private texture: SurfaceTextureHandle | null = null;
  private readonly at = new Float32Array(16);
  private gain = 1;
  private readonly material: SurfaceMaterial<SurfaceTextureHandle> = {
    weathered: 0,
    doubleSided: true,
    roughnessScale: 1,
  };

  constructor(
    private readonly renderer: RendererApi,
    private readonly source: AssetSource,
    private readonly report: (message: string) => void,
    private readonly during: During = (_, work) => work,
  ) {}

  /** Have this picture, or none. It is seen when it has been read. */
  want(path: string | null): void {
    const asked = path ?? '';
    if (asked === this.asked) return;
    this.asked = asked;
    this.sky = null;
    if (asked !== '') void this.during(`Reading ${fileOf(asked)}`, this.load(asked));
  }

  /** The file has other contents now. */
  renew(path: string): void {
    if (path !== this.asked) return;
    void this.during(`Reading ${fileOf(path)}`, this.load(path));
  }

  private async load(path: string): Promise<void> {
    try {
      const blob = await this.source.read(path);
      if (blob === null) throw new Error('it is not in the project');
      const picture = await readSky(path, blob);
      if (path !== this.asked) return;
      const { image, gain } = shown(picture);
      const old = this.texture;
      this.texture = this.renderer.createSurfaceTexture(image, {
        colorSpace: 'srgb',
        wrap: 'clamp',
        mipmap: true,
        /* The sky it was read from is kept for its light. */
        again: () => shown(picture).image,
      });
      if (old !== null) this.renderer.disposeSurfaceTexture(old);
      this.gain = gain;
      this.sky = {
        path,
        picture,
        above: band(picture, 0, 0.3),
        horizon: band(picture, 0.42, 0.5),
        sun: brightest(picture),
      };
    } catch (error) {
      this.report(
        `${path} cannot be the sky: ${error instanceof Error ? error.message : String(error)}.`,
      );
    }
  }

  /** Draw it round the eye. `strength` is how bright, and the mesh pass is bound. */
  draw(eye: Camera, strength: number): void {
    if (this.sky === null || this.texture === null) return;
    const { renderer, at } = this;
    this.mesh ??= renderer.createMesh(dome(), { label: 'sky picture' });
    at.fill(0);
    at[0] = at[5] = at[10] = FAR;
    at[15] = 1;
    for (let i = 0; i < 3; i += 1) at[12 + i] = eye.position[i] as number;
    const light = this.gain * strength;
    this.material.emissive = this.texture;
    this.material.emissiveScale = [light, light, light];
    renderer.setMaterial(this.material);
    renderer.setSurfaceReflectivity(0);
    renderer.setSurfaceFog(false);
    renderer.drawMesh(this.mesh, at);
    renderer.setSurfaceFog(true);
    renderer.setMaterial(null);
  }

  dispose(): void {
    if (this.mesh !== null) this.renderer.disposeMesh(this.mesh);
    if (this.texture !== null) this.renderer.disposeSurfaceTexture(this.texture);
    this.mesh = null;
    this.texture = null;
  }
}
