/** Pictures from the project's files, as textures, each made once and given back when nobody draws with it. */
import { decodeOtherPicture, otherPictureKind } from '@driftengine/assets';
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

  constructor(
    private readonly renderer: RendererApi,
    private readonly source: AssetSource,
    private readonly report: (message: string) => void,
    private readonly during: During = (_, work) => work,
  ) {}

  /** A surface made from numbers, or null until it has been drawn, or where there is none of that name. */
  pattern(name: string): PatternMaps | null {
    if (!Object.hasOwn(PATTERNS, name)) return null;
    const known = this.patterns.get(name as PatternName);
    if (known === undefined) void this.drawn(name as PatternName);
    return known ?? null;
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
      ): SurfaceTextureHandle =>
        this.renderer.createSurfaceTexture(new ImageData(data, size, size), {
          colorSpace,
          wrap: 'repeat',
          mipmap: true,
        });
      this.patterns.set(name, {
        albedo: make(color, 'srgb'),
        normal: make(normal, 'linear'),
        orm: make(orm, 'linear'),
        emissive: light === null ? null : make(light, 'srgb'),
        metres,
      });
    });
    this.drawing.set(name, drawing);
    return drawing;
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
      const bitmap = await createImageBitmap(await decodable(path, blob), {
        imageOrientation: 'flipY',
        premultiplyAlpha: 'none',
      });
      into.width = bitmap.width;
      into.height = bitmap.height;
      const old = into.texture;
      into.texture = this.renderer.createSurfaceTexture(bitmap, {
        colorSpace: numbers ? 'linear' : 'srgb',
        wrap: flat ? 'clamp' : 'repeat',
        mipmap: true,
      });
      bitmap.close();
      if (old !== null) this.renderer.disposeSurfaceTexture(old);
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
      if (one.texture !== null) this.renderer.disposeSurfaceTexture(one.texture);
    this.known.clear();
  }
}
