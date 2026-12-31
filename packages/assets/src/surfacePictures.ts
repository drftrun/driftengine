/**
 * Every picture a game puts on a surface, loaded in one place: made to fit what there is for them, a few at a time, and packed for the card in the background.
 *
 * A picture handed straight to `createSurfaceTexture` is held at four bytes a texel, five and a half million texels with its chain for one of 2048, and a level with sixty of those is a gigabyte and a half: a phone's page is closed
 * for a third of that. Here each is packed as it comes, to one byte or a half, and where all of them together are still too much the largest are made smaller until they are not (`picturePlan.ts`). **What is there already gives way
 * as well**: a handle stays what it was and holds a smaller picture, so the last level's walls are made smaller while the next one's arrive, and larger again when those are let go of.
 *
 * What it gives up is the first second: packing a picture of 2048 takes about one on a desktop's core and a few on a phone's. `quick` shows a small one meanwhile. What would make it wrong is a picture whose every texel is meant,
 * drawn letters or a map read by a shader as numbers, and `pack: false` holds it as it is.
 */
import type {
  CompressedTextureFormat,
  CompressedTextureSource,
  RendererApi,
  SurfaceTextureHandle,
  SurfaceTextureOptions,
} from '@driftengine/core';
import type { SpawnsWorker } from './bcLoad.ts';
import { imageTypeFor } from './drftLoader.ts';
import type { FetchLike } from './drftLoader.ts';
import { describeImage } from './imageInfo.ts';
import { isKtx2 } from './basis/index.ts';
import { readKtx2 } from './ktx2.ts';
import type { PackAs } from './pictureAnswer.ts';
import { pictureBytes, planHalvings } from './picturePlan.ts';
import type { PlannedPicture } from './picturePlan.ts';
import { PictureWorkerPool } from './pictureWorkerPool.ts';
import { isDocumentResponse } from './uploadBudget.ts';

/** What of a renderer this needs. */
export type PictureRenderer = Pick<
  RendererApi,
  'createSurfaceTexture' | 'updateSurfaceTexture' | 'disposeSurfaceTexture'
> & {
  readonly compressedFormats: readonly CompressedTextureFormat[];
  onOutOfMemory?(listener: () => void): void;
  onPictureLost?(
    listener: (lost: { readonly texture: object; readonly isPutBack: boolean }) => void,
  ): void;
};

/** The budget, and what loads, packs and measures for it. */
export interface SurfacePicturesOptions {
  /** Bytes on the card for all of them together: 512 MB where absent. `MemoryCare` answers one that goes by the device. */
  readonly budget?: number;
  /** Starts what packs them: `spawnPictureWorker` of `@driftengine/assets/pictureWorkers`. Without one they are held as they are. */
  readonly worker?: SpawnsWorker;
  /** How many are packed at once: 3 where absent. */
  readonly atOnce?: number;
  readonly fetch?: FetchLike;
}

/** How one picture is loaded, beside what any surface texture is asked for with. */
export interface SurfacePictureOptions extends SurfaceTextureOptions {
  /** No side longer than this: 4096 where absent. */
  readonly mostSide?: number;
  /** `false` holds it as it is, four bytes a texel. */
  readonly pack?: boolean;
  /** The first row at the bottom, for a picture whose coordinates count upward. Not for one packed beforehand, whose rows are what they are. */
  readonly flipY?: boolean;
  /** Be there with a small one first, and with the whole one when it is ready. */
  readonly quick?: boolean;
  /** Take what `driftengine pictures` packed beforehand and put beside it (`wall.desktop.ktx2`, `wall.phone.ktx2`), if this device has a use for it. */
  readonly packed?: boolean;
}

/** One that is there. What it is now, which another budget can change. */
export interface SurfacePicture {
  readonly texture: SurfaceTextureHandle;
  readonly width: number;
  readonly height: number;
  /** What it takes on the card. */
  readonly bytes: number;
}

interface Held extends SurfacePicture {
  readonly from: string;
  readonly options: SurfacePictureOptions;
  readonly key: string;
  texture: SurfaceTextureHandle;
  width: number;
  height: number;
  bytes: number;
  users: number;
  /** Its own file, which it is made from again when its size changes. */
  file: Blob | null;
  /** Or the blocks it came with. */
  blocks: CompressedTextureSource | null;
  plan: PlannedPicture | null;
  wanted: number;
  has: number;
  isBusy: boolean;
  isGone: boolean;
}

const QUICK_SIDE = 128;
const whole = (side: number): number => Math.max(4, Math.round(side / 4) * 4);

/** What a picture has whose numbers on the card are no longer its own: no halving there is, so that it is made again. */
const SPOILED = 98;

/** All the pictures of a game, loaded a few at a time, packed, and kept within one budget. */
export class SurfacePictures {
  private readonly held = new Map<
    string,
    { readonly it: Held; readonly there: Promise<SurfacePicture> }
  >();
  private readonly pool: PictureWorkerPool;
  private readonly packAs: PackAs | null;
  private readonly fetch: FetchLike;
  private room: number;
  private busy = 0;
  private asked = 0;
  private done = 0;
  private hasSaid = false;
  private readonly settling: (() => void)[] = [];

  constructor(
    private readonly renderer: PictureRenderer,
    { budget = 512 * 1024 * 1024, worker, atOnce = 3, fetch: fetcher }: SurfacePicturesOptions = {},
  ) {
    this.room = budget;
    const has = (name: CompressedTextureFormat): boolean =>
      renderer.compressedFormats.includes(name);
    this.packAs =
      has('bc7') && has('bc7-srgb')
        ? 'bc7'
        : has('etc2-rgb8') && has('etc2-rgba8-srgb')
          ? 'etc2'
          : null;
    this.pool = new PictureWorkerPool(this.packAs === null ? undefined : worker, atOnce);
    // platform: browser default — `SurfacePicturesOptions.fetch` is the seam
    this.fetch = fetcher ?? ((url, init) => globalThis.fetch(url, init));
    /* The card had no more to give: half of what there is now is what there is for them from here on. */
    renderer.onOutOfMemory?.(() => this.setBudget(Math.min(this.room, this.bytes) / 2));
    /* The card had something else in one of them than was put there. What it was made of is kept, packed as it came, so it is made once more. */
    renderer.onPictureLost?.(({ texture, isPutBack }) => {
      if (isPutBack) return;
      for (const { it } of this.held.values()) if (it.texture === texture) it.has = SPOILED;
      this.plan();
    });
  }

  /** What they all take on the card. */
  get bytes(): number {
    let sum = 0;
    for (const { it } of this.held.values()) sum += it.bytes;
    return sum;
  }
  get budget(): number {
    return this.room;
  }
  /** How many of those asked for are there, for a line that fills. */
  get progress(): { readonly done: number; readonly asked: number } {
    return { done: this.done, asked: this.asked };
  }

  /** Another amount for all of them, from now: they are made smaller, or larger again. */
  setBudget(bytes: number): void {
    this.room = Math.max(0, bytes);
    this.plan();
  }

  /**
   * One picture, by its address or as a file. Asked for twice it is there once, and is let go of when both have (`release`).
   * Rejects with the address and the reason where there is none.
   */
  load(from: string | Blob, options: SurfacePictureOptions = {}): Promise<SurfacePicture> {
    const name = typeof from === 'string' ? from : `file ${(this.asked + 1).toString()}`;
    const key = `${name} ${JSON.stringify(options)}`;
    const known = this.held.get(key);
    if (known !== undefined) {
      known.it.users += 1;
      return known.there;
    }
    const it: Held = {
      from: name,
      key,
      options,
      texture: null as never,
      width: 0,
      height: 0,
      bytes: 0,
      users: 1,
      file: null,
      blocks: null,
      plan: null,
      wanted: 0,
      has: -1,
      isBusy: false,
      isGone: false,
    };
    this.asked += 1;
    this.busy += 1;
    const there = this.bring(it, from).then(
      () => {
        this.done += 1;
        this.finished();
        return it as SurfacePicture;
      },
      (error: unknown) => {
        this.asked -= 1;
        this.letGo(it);
        this.finished();
        throw new Error(`${name}: ${error instanceof Error ? error.message : String(error)}`);
      },
    );
    this.held.set(key, { it, there });
    return there;
  }

  /** Nobody of this caller's shows it any more. */
  release(picture: SurfacePicture): void {
    const it = picture as Held;
    it.users -= 1;
    if (it.users > 0 || it.isGone) return;
    this.letGo(it);
    this.asked -= 1;
    this.done -= 1;
    this.plan();
  }

  /** When everything asked for is there at the size it is going to have. */
  settled(): Promise<void> {
    if (this.busy === 0) return Promise.resolve();
    return new Promise((resolve) => this.settling.push(resolve));
  }

  dispose(): void {
    for (const { it } of [...this.held.values()]) this.letGo(it);
    this.pool.dispose();
  }

  private letGo(it: Held): void {
    if (it.isGone) return;
    it.isGone = true;
    this.held.delete(it.key);
    if (it.has >= 0) this.renderer.disposeSurfaceTexture(it.texture);
    it.bytes = 0;
    it.file = it.blocks = null;
  }

  private finished(): void {
    this.busy -= 1;
    if (this.busy === 0) for (const tell of this.settling.splice(0)) tell();
  }

  private async bring(it: Held, from: string | Blob): Promise<void> {
    const { options } = it;
    const { mostSide = 4096 } = options;
    const file =
      typeof from === 'string'
        ? ((await this.packedOne(from, options)) ?? (await this.get(from)))
        : from;
    if (it.isGone) return;
    const head = new Uint8Array(await file.arrayBuffer());
    if (isKtx2(head)) {
      const read = readKtx2(head, { target: this.packAs === 'etc2' ? 'etc2' : 'bc' });
      it.blocks = read.source;
      const { width, height, levels } = read.source;
      it.plan = {
        width,
        height,
        mostSide,
        bytesPerTexel: (levels[0]?.length ?? 0) / (width * height),
      };
    } else {
      const info = describeImage(head);
      const type = imageTypeFor(info.codec) ?? file.type;
      it.file = new Blob([head], { type });
      const packs = this.packs(it);
      /* A photograph has no holes, and a phone's opaque colour is half a byte. Whether another has is known when it is packed. */
      const each = !packs ? 4 : this.packAs === 'etc2' && type === 'image/jpeg' ? 0.5 : 1;
      it.plan = { width: info.width, height: info.height, mostSide, bytesPerTexel: each };
      if (options.quick === true && packs && Math.max(info.width, info.height) > QUICK_SIDE * 2) {
        const down = QUICK_SIDE / Math.max(info.width, info.height);
        await this.asItIs(it, whole(info.width * down), whole(info.height * down));
        it.has = 99;
      }
    }
    if (it.isGone) return;
    if (it.has === 99) {
      this.plan();
      return;
    }
    it.isBusy = true;
    this.plan();
    await this.make(it);
  }

  private packs(it: Held): boolean {
    if (it.options.pack === false) return false;
    if (this.packAs === null) return this.sayWhy('this device samples neither BC7 nor ETC2');
    return this.pool.reason === '' || this.sayWhy(this.pool.reason);
  }
  /** Once: held as they are is what a game may have to know, and never sixty times. */
  private sayWhy(reason: string): false {
    if (!this.hasSaid)
      console.warn(`[driftengine] pictures are held unpacked, at four bytes a texel: ${reason}`);
    this.hasSaid = true;
    return false;
  }

  /** Give each the size it should have now, and make those again that have another. */
  private plan(): void {
    const all = [...this.held.values()].map(({ it }) => it).filter(({ plan }) => plan !== null);
    const halvings = planHalvings(
      all.map(({ plan }) => plan as PlannedPicture),
      this.room,
    );
    all.forEach((it, i) => {
      it.wanted = halvings[i] as number;
      if (it.isBusy || it.has === it.wanted) return;
      it.isBusy = true;
      this.busy += 1;
      void this.make(it)
        .catch((error: unknown) =>
          console.warn(`[driftengine] ${it.from} stays as it is: ${String(error)}`),
        )
        .finally(() => this.finished());
    });
  }

  /** Make it at the size that is wanted, and once more if that changed meanwhile. */
  private async make(it: Held): Promise<void> {
    try {
      while (!it.isGone && it.has !== it.wanted) {
        const halvings = it.wanted;
        const { width, height } = it.plan as PlannedPicture;
        if (it.blocks !== null) {
          this.fromBlocks(it, halvings);
        } else {
          const [w, h] = [Math.max(1, width >> halvings), Math.max(1, height >> halvings)];
          if (!this.packs(it) || !(await this.pack(it, whole(w), whole(h))))
            await this.asItIs(it, w, h);
        }
        it.has = halvings;
      }
    } finally {
      it.isBusy = false;
    }
  }

  private async pack(it: Held, width: number, height: number): Promise<boolean> {
    const file = it.file as Blob;
    const srgb = it.options.colorSpace === 'srgb';
    const reply = await this.pool.pack({
      bytes: await file.arrayBuffer(),
      type: file.type,
      width,
      height,
      packAs: this.packAs as PackAs,
      srgb,
      flipY: it.options.flipY === true,
    });
    if (it.isGone) return true;
    if (reply.format === undefined || reply.levels === undefined) {
      return this.sayWhy(reply.error ?? 'no reason');
    }
    const levels = reply.levels.map((level) => new Uint8Array(level));
    this.put(it, { format: reply.format, width, height, levels });
    it.bytes = levels.reduce((sum, level) => sum + level.length, 0);
    it.plan = {
      ...(it.plan as PlannedPicture),
      bytesPerTexel: reply.format === 'etc2-rgb8' ? 0.5 : 1,
    };
    return true;
  }

  private async asItIs(it: Held, width: number, height: number): Promise<void> {
    const plan = it.plan as PlannedPicture;
    // platform: browser default — a page's own decoder; what is packed beforehand needs none
    const image = await createImageBitmap(it.file as Blob, {
      imageOrientation: it.options.flipY === true ? 'flipY' : 'from-image',
      premultiplyAlpha: 'none',
      colorSpaceConversion: 'none',
      ...(width === plan.width && height === plan.height
        ? {}
        : { resizeWidth: width, resizeHeight: height, resizeQuality: 'high' as const }),
    });
    if (!it.isGone) {
      this.put(it, image);
      it.plan = this.packs(it) ? plan : { ...plan, bytesPerTexel: 4 };
      it.bytes = pictureBytes({ width, height, bytesPerTexel: 4 }, 0);
    }
    image.close();
  }

  private fromBlocks(it: Held, halvings: number): void {
    const { format, width, height, levels } = it.blocks as CompressedTextureSource;
    /* The halves are in the file. The first that is held has to be whole blocks each way, so not every one can be. */
    let from = Math.min(halvings, levels.length - 1);
    while (from > 0 && ((width >> from) % 4 !== 0 || (height >> from) % 4 !== 0)) from -= 1;
    const kept = levels.slice(from);
    this.put(it, { format, width: width >> from, height: height >> from, levels: kept });
    it.bytes = kept.reduce((sum, level) => sum + level.length, 0);
  }

  private put(it: Held, source: CompressedTextureSource | ImageBitmap): void {
    if (it.has < 0) it.texture = this.renderer.createSurfaceTexture(source, it.options);
    else this.renderer.updateSurfaceTexture(it.texture, source);
    it.width = source.width;
    it.height = source.height;
  }

  private async get(url: string): Promise<Blob> {
    const answer = await this.fetch(url);
    if (!answer.ok) throw new Error(`the server answered ${answer.status}`);
    if (isDocumentResponse(answer.headers.get('content-type')))
      throw new Error('the server answered with a page: there is no such file');
    return await answer.blob();
  }

  /** What was packed for this device beforehand, or null where there is nothing of it. */
  private async packedOne(
    url: string,
    { packed = false }: SurfacePictureOptions,
  ): Promise<Blob | null> {
    if (!packed || this.packAs === null) return null;
    const beside = url.replace(
      /\.\w+(\?.*)?$/,
      (_, query: string | undefined) =>
        `.${this.packAs === 'bc7' ? 'desktop' : 'phone'}.ktx2${query ?? ''}`,
    );
    return await this.get(beside).catch(() => null);
  }
}

const OF_RENDERER = new WeakMap<object, SurfacePictures>();

/** The pictures of a renderer: made with `options` the first time it is asked, and the same ones after that. */
export function surfacePicturesOf(
  renderer: PictureRenderer,
  options?: SurfacePicturesOptions,
): SurfacePictures {
  const known = OF_RENDERER.get(renderer);
  if (known !== undefined) return known;
  const made = new SurfacePictures(renderer, options);
  OF_RENDERER.set(renderer, made);
  return made;
}

/** One picture for a surface, among all of that renderer's: see `SurfacePictures`. */
export function loadSurfacePicture(
  renderer: PictureRenderer,
  from: string | Blob,
  options?: SurfacePictureOptions,
): Promise<SurfacePicture> {
  return surfacePicturesOf(renderer).load(from, options);
}
