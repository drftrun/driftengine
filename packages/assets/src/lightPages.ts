/**
 * The baked light of a loading model: which part wears which page, the pages on their way to the device and what each part's
 * material is then given.
 *
 * A page travels ahead of the first mesh that wears it, and a mesh waits for its page here, so nothing is ever drawn dark or
 * in light that is not its own. Where on its page a mesh is, is written into its coordinates as it is uploaded, so that parts
 * of one page wear one material and join into one draw.
 */
import type { DrftLightBind, DrftLightPage, LightKind, MeshData } from '@driftengine/drft';
import { evenDirection, movedSince } from '@driftengine/drft';
import type {
  LightmapModel,
  LightmapOptions,
  LightmapPage,
  RendererApi,
  SurfaceTextureHandle,
} from '@driftengine/core';
import { halfLightPage, lightmapModel } from '@driftengine/core';

/** What a part wears: its page on the device, and the model that reads it. */
export interface PartLight {
  readonly page: SurfaceTextureHandle;
  readonly model: LightmapModel;
}

export interface LightPageOptions {
  /** Take a page instead of the loader, which then draws its parts without: true for one that was taken. */
  readonly onLightmap?: ((page: DrftLightPage, ordinal: number) => boolean) | undefined;
  /** Pages half as wide and as high, a quarter of the memory: for a device that has little. */
  readonly halfLight?: boolean | undefined;
  /** Say where a mesh was moved after its light was baked. For while a game is made: it looks at every triangle. */
  readonly checkLight?: boolean | undefined;
  /** See `DrftLoaderOptions.secondLight`. */
  readonly secondLight?: SecondLight | undefined;
  /** See `DrftLoaderOptions.lightSwitches`. */
  readonly lightSwitches?: LightSwitches | undefined;
}

/** How strong each group of lamps is that the file has switched by themselves, by its name: 1 as it was baked, 0 for out. Set it whenever you like: every wall follows with the next frame. */
export type LightSwitches = Record<string, { strength: number }>;

/** More baked light over a level's own: the pages of another bake of the same level, and how strong all of it is. */
export interface SecondLight {
  readonly pages: readonly DrftLightPage[];
  /** 1 as it was baked, 0 for none of it. Set it whenever you like: every wall follows with the next frame. */
  readonly by: { strength: number };
}

/** Whether two pages are of one layout. */
const isAs = (a: DrftLightPage, b: DrftLightPage): boolean =>
  a.width === b.width && a.height === b.height;

/** How far a place on a mesh may have moved since its light was baked, in the file's own units. */
const MOVED = 0.005;

export class LightPages {
  private readonly binds = new Map<number, DrftLightBind>();
  private readonly waiting: { readonly page: DrftLightPage; readonly ordinal: number }[] = [];
  private readonly worn = new Map<number, SurfaceTextureHandle | null>();
  /** What light is in each page, with that of what lies over it for who wears both. */
  private readonly holds = new Map<number, readonly LightKind[]>();
  /** Which page lies over which, and those that came and wait for theirs. */
  private readonly overs = new Map<number, number>();
  private readonly seconds = new Map<number, DrftLightPage>();
  private readonly models = new Map<string, LightmapModel>();
  /** Pages that went onto the device with another over them. */
  private readonly isLaidOver = new Set<number>();
  /** Every group there is in the file, by its name. */
  readonly switches: LightSwitches;
  /** What the pages take on the device, eight bytes a texel. */
  bytes = 0;

  /** `again` reads a page out of its file once more, where there is a file to read it from. */
  constructor(
    private readonly renderer: RendererApi,
    private readonly options: LightPageOptions,
    private readonly again: () => ((ordinal: number) => Promise<DrftLightPage>) | null = () => null,
  ) {
    this.switches = options.lightSwitches ?? {};
  }

  bound(binds: readonly DrftLightBind[]): void {
    for (const bind of binds) {
      this.binds.set(bind.mesh, bind);
      if (bind.second === undefined) continue;
      this.overs.set(bind.page, bind.second.page);
      this.switches[bind.second.group] ??= { strength: 1 };
    }
  }

  arrived(page: DrftLightPage, ordinal: number): void {
    if (this.options.onLightmap?.(page, ordinal) === true) this.worn.set(ordinal, null);
    /* One that lies over another is ahead of it in the file, and goes onto the device with it. */
    else if ([...this.overs.values()].includes(ordinal)) this.seconds.set(ordinal, page);
    else this.waiting.push({ page, ordinal });
  }

  get isBusy(): boolean {
    return this.waiting.length > 0;
  }

  /** The next page onto the device. */
  uploadNext(): void {
    const next = this.waiting.shift();
    if (next === undefined) return;
    const { width, height, holds } = next.page;
    const { secondLight } = this.options;
    const given = secondLight?.pages[next.ordinal];
    if (given !== undefined && this.own(next.ordinal) === undefined && !isAs(given, next.page))
      console.warn(
        `DrftLoader: page ${next.ordinal} of the second light is ${given.width} by ${given.height} and the level's is ${width} by ${height}, so it is another bake and is left out`,
      );
    const second = this.over(next.page, next.ordinal);
    const page = this.made(next.page, second);
    try {
      this.worn.set(
        next.ordinal,
        this.renderer.createLightmap(page, this.comesAgain(next.ordinal)),
      );
      this.holds.set(
        next.ordinal,
        second === undefined ? holds : [...new Set([...holds, ...second.holds])],
      );
      if (second !== undefined) this.isLaidOver.add(next.ordinal);
      this.bytes += page.width * page.height * (second === undefined ? 8 : 16);
    } catch (error) {
      console.warn(
        `DrftLoader: light page ${next.ordinal} would not upload; its parts are lit live`,
        error,
      );
      this.worn.set(next.ordinal, null);
    }
    this.seconds.delete(this.overs.get(next.ordinal) ?? -1);
  }

  /** What of the file itself lies over a page. */
  private own(ordinal: number): DrftLightPage | undefined {
    return this.seconds.get(this.overs.get(ordinal) ?? -1);
  }

  /** What lies over a page: the file's own switched lamps, or what was handed in, where it is of the same bake. */
  private over(page: DrftLightPage, ordinal: number): DrftLightPage | undefined {
    const over = this.own(ordinal) ?? this.options.secondLight?.pages[ordinal];
    return over !== undefined && isAs(over, page) ? over : undefined;
  }

  /** A page as it goes onto the device: with the second light over it, and half as large where that was asked for. */
  private made(
    { width, height, irradiance, direction = evenDirection(width * height) }: DrftLightPage,
    over: DrftLightPage | undefined,
  ): LightmapPage {
    const whole = {
      width,
      height,
      irradiance,
      direction,
      ...(over === undefined
        ? {}
        : {
            second: {
              irradiance: over.irradiance,
              direction: over.direction ?? evenDirection(width * height),
            },
          }),
    };
    return this.options.halfLight === true ? halfLightPage(whole) : whole;
  }

  /** In a place of its own, so that it holds a number and never the page that is on its way out of memory. */
  private comesAgain(ordinal: number): LightmapOptions {
    const again = this.again();
    if (again === null) return {};
    const over = this.overs.get(ordinal);
    return {
      again: async () => {
        const page = await again(ordinal);
        if (over === undefined || this.worn.get(over) === null)
          return this.made(page, this.over(page, ordinal));
        const second = await again(over);
        return this.made(page, isAs(second, page) ? second : undefined);
      },
    };
  }

  /** Whether a mesh's page is still on its way. */
  isAwaited(mesh: number): boolean {
    const bind = this.binds.get(mesh);
    return bind !== undefined && !this.worn.has(bind.page);
  }

  /** What a mesh wears, or null for one that is lit live. */
  of(mesh: number): PartLight | null {
    const bind = this.binds.get(mesh);
    const page = bind === undefined ? null : (this.worn.get(bind.page) ?? null);
    return bind === undefined || page === null ? null : { page, model: this.modelOf(bind) };
  }

  /** How a part reads its page: with the lamps of its own group over it, and one for all that read it alike. */
  private modelOf({ page, second }: DrftLightBind): LightmapModel {
    const key = `${page} ${second?.group ?? ''}`;
    const known = this.models.get(key);
    if (known !== undefined) return known;
    /* One that no switched lamp reaches reads its own page alone, and so does one whose second page is not there. */
    const by = !this.isLaidOver.has(page)
      ? undefined
      : second !== undefined
        ? this.switches[second.group]
        : this.overs.has(page)
          ? undefined
          : this.options.secondLight?.by;
    const model = lightmapModel({
      holds: this.holds.get(page) ?? [],
      ...(by === undefined ? {} : { second: by }),
    });
    this.models.set(key, model);
    return model;
  }

  /** What parts have to share to be joined: the page, or nothing. */
  keyOf(mesh: number): string {
    const bind = this.binds.get(mesh);
    return this.of(mesh) === null ? '' : `|light:${bind?.page ?? ''} ${bind?.second?.group ?? ''}`;
  }

  /** A region a copy, where the mesh is placed many times: its own, or the mesh's for each. Null for a mesh with no page. */
  copiesOf(mesh: number, count: number): Float32Array | null {
    const bind = this.binds.get(mesh);
    if (bind === undefined || this.of(mesh) === null) return null;
    const { copies } = bind;
    if (copies !== undefined && copies.length === count * 4) return copies;
    return Float32Array.from({ length: count * 4 }, (_, i) => (i % 4 < 2 ? 1 : 0));
  }

  /** The mesh with its coordinates where its region is, or without any where it is lit live. */
  placed(mesh: MeshData, ordinal: number): MeshData {
    const bind = this.binds.get(ordinal);
    const { lightmapUvs: uvs } = mesh;
    if (uvs === undefined) return mesh;
    if (bind === undefined || this.of(ordinal) === null) {
      const { lightmapUvs: _, ...bare } = mesh;
      return bare;
    }
    if (this.options.checkLight === true) this.check(mesh, ordinal, bind);
    const [su, sv, bu, bv] = bind.region;
    if (su === 1 && sv === 1 && bu === 0 && bv === 0) return mesh;
    const moved = new Float32Array(uvs.length);
    for (let i = 0; i < uvs.length; i += 2) {
      moved[i] = (uvs[i] as number) * su + bu;
      moved[i + 1] = (uvs[i + 1] as number) * sv + bv;
    }
    return { ...mesh, lightmapUvs: moved };
  }

  private check(mesh: MeshData, ordinal: number, { places }: DrftLightBind): void {
    const far = movedSince(mesh, places);
    if (far > MOVED)
      console.warn(
        `DrftLoader: mesh ${ordinal} lies ${Number.isFinite(far) ? `${far.toFixed(3)} from` : 'elsewhere than'} where its light was baked; bake it again`,
      );
  }

  dispose(): void {
    for (const page of this.worn.values())
      if (page !== null) this.renderer.disposeSurfaceTexture(page);
    this.worn.clear();
    this.seconds.clear();
    this.waiting.length = 0;
    this.bytes = 0;
  }
}
