/** Pictures from the project's files, as textures, each made once and given back when nobody draws with it. */
import { SurfacePictures, decodeOtherPicture, otherPictureKind } from '@driftengine/assets';
import type { SurfacePicture } from '@driftengine/assets';
import { spawnPictureWorker } from '@driftengine/assets/pictureWorkers';
import { describeDevice, pictureBudgetOf } from '@driftengine/core';
import type { RendererApi, SurfaceTextureHandle } from '@driftengine/core';
import { PATTERNS } from '../project/patternNames.ts';
import type { PatternName } from '../project/patternNames.ts';
import { fileOf } from './doing.ts';
import type { During } from './doing.ts';
import { patternOf } from './patterns.ts';
import type { Pattern } from './patterns.ts';
import { WorkPool } from './workPool.ts';

/** How a game gets at a file's bytes. The editor has them in memory, and a shipped game fetches them. */
export interface AssetSource {
  /** Null where there is no such file. */
  read(path: string): Promise<Blob | null>;
}

export interface LoadedImage {
  texture: SurfaceTextureHandle | null;
  width: number;
  height: number;
  ready: boolean;
  /** Where it is one of `SurfacePictures`, which gives it back. */
  held?: SurfacePicture | null;
}

/** A pattern on the device: what a material takes in place of a picture. */
export interface PatternMaps {
  readonly albedo: SurfaceTextureHandle;
  readonly normal: SurfaceTextureHandle;
  readonly orm: SurfaceTextureHandle;
  readonly emissive: SurfaceTextureHandle | null;
  readonly metres: readonly [number, number];
}

/** A picture as the browser can decode it: as it is, or as pixels where it is a TGA, DDS, EXR or KTX2. */
export async function decodable(path: string, blob: Blob): Promise<Blob | ImageData> {
  const head = new Uint8Array(await blob.slice(0, 80).arrayBuffer());
  if (otherPictureKind(path, head) === null) return blob;
  const { width, height, data } = await decodeOtherPicture(
    path,
    new Uint8Array(await blob.arrayBuffer()),
  );
  return new ImageData(new Uint8ClampedArray(data), width, height);
}

/** The middle of what a screen shows, as light. */
function middleOf(texels: ArrayLike<number>): [number, number, number] {
  const sum: [number, number, number] = [0, 0, 0];
  for (let i = 0; i < texels.length; i += 4)
    for (let c = 0; c < 3; c += 1) {
      const s = (texels[i + c] as number) / 255;
      sum[c] = (sum[c] as number) + (s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4);
    }
  return sum.map((x) => (x * 4) / texels.length) as [number, number, number];
}

export class Images {
  private readonly known = new Map<string, LoadedImage>();
  private readonly patterns = new Map<PatternName, PatternMaps>();
  private readonly drawing = new Map<PatternName, Promise<void>>();
  private disposed = false;
  private plain: SurfaceTextureHandle | null = null;
  private readonly pool = new WorkPool<PatternName, Pattern>(
    // platform: browser default — without one a surface is drawn on the thread that asked
    () => new Worker(new URL('./patternWorker.ts', import.meta.url), { type: 'module' }),
    patternOf,
  );

  /** The project's own pictures: packed for the card, and all of them within what this device has for them. */
  readonly pictures: SurfacePictures;

  constructor(
    private readonly renderer: RendererApi,
    private readonly source: AssetSource,
    private readonly report: (message: string) => void,
    private readonly during: During = (_, work) => work,
  ) {
    this.pictures = new SurfacePictures(renderer, {
      budget: pictureBudgetOf(describeDevice()),
      worker: spawnPictureWorker,
    });
  }

  /** A surface made from numbers, or null until it has been drawn, or where there is none of that name. */
  pattern(name: string): PatternMaps | null {
    if (!Object.hasOwn(PATTERNS, name)) return null;
    const known = this.patterns.get(name as PatternName);
    if (known === undefined) void this.drawn(name as PatternName);
    return known ?? null;
  }

  private readonly averages = new Map<string, Promise<[number, number, number]>>();

  /** The middle of what a surface's picture or pattern looks like, linear: white where it has neither. */
  averageOf(surface: Readonly<Record<string, unknown>>): Promise<[number, number, number]> {
    const [texture, pattern] = [surface['texture'], String(surface['pattern'] ?? 'none')];
    const isPicture = typeof texture === 'string' && texture !== '';
    if (!isPicture && !Object.hasOwn(PATTERNS, pattern)) return Promise.resolve([1, 1, 1]);
    const key = isPicture ? texture : pattern;
    const known = this.averages.get(key);
    if (known !== undefined) return known;
    const made = (
      isPicture
        ? this.texelsOf(texture)
        : this.pool.make(pattern as PatternName).then(({ color }) => color)
    ).then(middleOf, () => [1, 1, 1] as [number, number, number]);
    this.averages.set(key, made);
    return made;
  }

  /** A picture of the project as a small one: a middle needs no more. */
  private async texelsOf(path: string): Promise<Uint8ClampedArray> {
    const blob = await this.source.read(path);
    if (blob === null) throw new Error(`there is no ${path}`);
    const image = await createImageBitmap(blob, {
      resizeWidth: 32,
      resizeHeight: 32,
      resizeQuality: 'medium',
    });
    const pen = new OffscreenCanvas(32, 32).getContext('2d', { willReadFrequently: true });
    if (pen === null) throw new Error('no canvas');
    pen.drawImage(image, 0, 0);
    image.close();
    return pen.getImageData(0, 0, 32, 32).data;
  }

  /** Draw one now, and answer when it is on the device. */
  drawn(name: PatternName): Promise<void> {
    const known = this.drawing.get(name);
    if (known !== undefined) return known;
    const drawing = this.during(
      `Drawing ${PATTERNS[name].toLowerCase()}`,
      this.pool.make(name),
    ).then(({ size, color, normal, orm, light, metres }) => {
      if (this.disposed) return;
      const make = (
        data: Uint8ClampedArray<ArrayBuffer>,
        colorSpace: 'srgb' | 'linear',
        which: 'color' | 'normal' | 'orm' | 'light',
      ): SurfaceTextureHandle =>
        this.renderer.createSurfaceTexture(new ImageData(data, size, size), {
          colorSpace,
          wrap: 'repeat',
          mipmap: true,
          again: this.drawnAgain(name, which),
        });
      this.patterns.set(name, {
        albedo: make(color, 'srgb', 'color'),
        normal: make(normal, 'linear', 'normal'),
        orm: make(orm, 'linear', 'orm'),
        emissive: light === null ? null : make(light, 'srgb', 'light'),
        metres,
      });
    });
    this.drawing.set(name, drawing);
    return drawing;
  }

  /** One of a pattern's pictures drawn once more, for a card that lost it. A method of its own, so that nothing of the first drawing is kept for it. */
  private drawnAgain(
    name: PatternName,
    which: 'color' | 'normal' | 'orm' | 'light',
  ): () => Promise<ImageData> {
    return async () => {
      const made = await this.pool.make(name);
      return new ImageData(made[which] as Uint8ClampedArray<ArrayBuffer>, made.size, made.size);
    };
  }

  /** How closely this renderer looks into a surface with depth. See `RenderQuality.reliefSteps`. */
  get steps(): number {
    return this.renderer.quality.reliefSteps;
  }

  /** Plain white: the map of a surface that gives off light all over. A glow is the map's, and no map is no glow. */
  get white(): SurfaceTextureHandle {
    return (this.plain ??= this.renderer.createSurfaceTexture(
      new ImageData(new Uint8ClampedArray([255, 255, 255, 255]), 1, 1),
      { colorSpace: 'linear', wrap: 'repeat', mipmap: false },
    ));
  }

  /**
   * A picture, loading if it has to be. Until it is there, `texture` is null and the surface is its plain colour.
   * `numbers` says that what is in it are not colours.
   */
  get(path: string, flat = false, numbers = false): LoadedImage {
    const key = `${path}${flat ? '|flat' : ''}${numbers ? '|numbers' : ''}`;
    const known = this.known.get(key);
    if (known !== undefined) return known;
    const made: LoadedImage = { texture: null, width: 1, height: 1, ready: false };
    this.known.set(key, made);
    void this.during(`Reading ${fileOf(path)}`, this.load(path, flat, numbers, made));
    return made;
  }

  /** Read a picture again whose file is another one now. The old one is seen until the new one is there. */
  renew(path: string): void {
    for (const flat of [false, true])
      for (const numbers of [false, true]) {
        const key = `${path}${flat ? '|flat' : ''}${numbers ? '|numbers' : ''}`;
        const known = this.known.get(key);
        if (known !== undefined)
          void this.during(`Reading ${fileOf(path)}`, this.load(path, flat, numbers, known));
      }
  }

  private async load(
    path: string,
    flat: boolean,
    numbers: boolean,
    into: LoadedImage,
  ): Promise<void> {
    try {
      const blob = await this.source.read(path);
      if (blob === null) throw new Error('it is not in the project');
      const old = { texture: into.texture, held: into.held ?? null };
      const how = {
        colorSpace: numbers ? ('linear' as const) : ('srgb' as const),
        wrap: flat ? ('clamp' as const) : ('repeat' as const),
        mipmap: true,
      };
      const file = await decodable(path, blob);
      if (file instanceof Blob) {
        const held = await this.pictures.load(file, { ...how, flipY: true });
        Object.assign(into, {
          held,
          texture: held.texture,
          width: held.width,
          height: held.height,
        });
      } else {
        const drawn = (from: ImageData): Promise<ImageBitmap> =>
          createImageBitmap(from, { imageOrientation: 'flipY', premultiplyAlpha: 'none' });
        const bitmap = await drawn(file);
        const texture = this.renderer.createSurfaceTexture(bitmap, {
          ...how,
          again: async () => {
            const more = await this.source.read(path);
            if (more === null) throw new Error(`${path} is not in the project any more`);
            return drawn((await decodable(path, more)) as ImageData);
          },
        });
        Object.assign(into, { held: null, texture, width: bitmap.width, height: bitmap.height });
        bitmap.close();
      }
      if (old.held !== null) this.pictures.release(old.held);
      else if (old.texture !== null) this.renderer.disposeSurfaceTexture(old.texture);
    } catch (error) {
      this.report(
        `${path} cannot be shown: ${error instanceof Error ? error.message : String(error)}.`,
      );
    } finally {
      into.ready = true;
    }
  }

  /** Whether every picture asked for has arrived or failed to. */
  get settled(): boolean {
    for (const one of this.known.values()) if (!one.ready) return false;
    return true;
  }

  dispose(): void {
    this.disposed = true;
    this.pool.dispose();
    if (this.plain !== null) this.renderer.disposeSurfaceTexture(this.plain);
    this.plain = null;
    for (const { albedo, normal, orm, emissive } of this.patterns.values())
      for (const one of [albedo, normal, orm, emissive])
        if (one !== null) this.renderer.disposeSurfaceTexture(one);
    this.patterns.clear();
    for (const one of this.known.values())
      if (one.texture !== null && (one.held ?? null) === null)
        this.renderer.disposeSurfaceTexture(one.texture);
    this.known.clear();
    this.pictures.dispose();
  }
}
