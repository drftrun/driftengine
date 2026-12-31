/**
 * The light that was baked for the scene that is shown: which still things wear it now, and what they are drawn with for that.
 *
 * Whoever draws shapes and models asks here, and draws what is lit out of these meshes and everything else as ever. See `light/sceneLight.ts` for when a thing still wears what was baked for it.
 */

import { lightmapModel, packRgb9e5 } from '@driftengine/core';
import { evenDirection } from '@driftengine/drft';
import type {
  LightmapOptions,
  LightmapPage,
  LightmapModel,
  MeshHandle,
  RendererApi,
  SurfaceTextureHandle,
} from '@driftengine/core';
import { readSceneLight, stillThere } from '../light/sceneLight.ts';
import type { LitPiece, SceneLight } from '../light/sceneLight.ts';
import type { AssetSource } from './images.ts';
import { fileOf } from './doing.ts';
import type { During } from './doing.ts';

export interface Worn {
  readonly piece: LitPiece;
  readonly mesh: MeshHandle;
  readonly page: SurfaceTextureHandle;
  readonly model: LightmapModel;
  /** Drawn without its own colours and pictures, for looking at the light. */
  readonly isBare: boolean;
}
/** How the light is shown: with everything, on white surfaces alone, or as the points it is kept in. */
export type LightShown = 'all' | 'alone' | 'points';

/** One place something was lit at. */
export interface LitCopy {
  readonly worn: number;
  readonly copy: number;
}

const NONE: readonly LitCopy[] = [];

/** A page as a chess board, a field for each of its points. */
function board(width: number, height: number): Uint32Array {
  const [light, dark] = [packRgb9e5(1.4, 1.4, 1.4), packRgb9e5(0.5, 0.55, 0.7)];
  return Uint32Array.from({ length: width * height }, (_, i) =>
    ((i % width) + Math.floor(i / width)) % 2 === 0 ? light : dark,
  );
}

export class Baked {
  /** Goes up whenever there is other light, or none any more. */
  version = 0;
  worn: readonly Worn[] = [];
  /** What it was made of, for whoever shows how old it is. */
  light: SceneLight | null = null;
  /** Everything is drawn as if there were none: for looking at the difference. */
  isOff = false;
  private readonly byThing = new Map<string, LitCopy[]>();
  private asked = '';
  private way: LightShown = 'all';

  /** How it is shown. */
  get shown(): LightShown {
    return this.way;
  }
  private pages: SurfaceTextureHandle[] = [];

  constructor(
    private readonly renderer: RendererApi,
    private readonly source: AssetSource,
    private readonly report: (message: string) => void,
    private readonly during: During = (_, work) => work,
  ) {}

  /** The file of the scene that is shown now, or null for one whose light is all live. */
  want(path: string | null): void {
    const asked = path ?? '';
    if (asked === this.asked) return;
    this.asked = asked;
    this.clear();
    if (asked !== '') void this.during(`Reading ${fileOf(asked)}`, this.load(asked));
  }

  /** Show the light another way. */
  show(as: LightShown): void {
    if (as === this.way) return;
    this.way = as;
    if (this.asked !== '') void this.load(this.asked);
  }

  /** Its file is another now. */
  renew(path: string): void {
    if (path === this.asked) void this.load(path);
  }

  /** Everywhere a thing was lit, whether or not it is what it was. */
  of(thing: string): readonly LitCopy[] {
    return this.isOff ? NONE : (this.byThing.get(thing) ?? NONE);
  }

  /** Whether a copy is what was lit: it stands where it stood and looks as it looked. */
  isAsLit({ worn, copy }: LitCopy, look: string, now: ArrayLike<number>, from = 0): boolean {
    const piece = this.worn[worn]?.piece;
    return (
      piece !== undefined &&
      piece.looks[copy] === look &&
      stillThere(piece.stood, copy * 16, now, from)
    );
  }

  /** Whether what a lamp gives to still things is in the pages already. */
  hasLamp(thing: string, said: string): boolean {
    return !this.isOff && this.light?.lamps[thing] === said;
  }

  /** A page as it goes onto the card: its light, or its texels to look at. */
  private worked(page: SceneLight['pages'][number]): LightmapPage {
    const { width, height } = page;
    return {
      ...page,
      direction: page.direction ?? evenDirection(width * height),
      ...(this.shown === 'points'
        ? { irradiance: board(width, height), direction: evenDirection(width * height) }
        : {}),
    };
  }

  /** How a page is got once more where the card lost it: out of the project's file, of which nothing is kept for it. */
  private comesAgain(path: string, at: number): LightmapOptions {
    return {
      again: async () => {
        const blob = await this.source.read(path);
        const page =
          blob === null ? undefined : readSceneLight(await blob.arrayBuffer())?.pages[at];
        if (page === undefined) throw new Error(`${path} has no such page any more`);
        return this.worked(page);
      },
    };
  }

  private async load(path: string): Promise<void> {
    try {
      const blob = await this.source.read(path);
      if (blob === null) throw new Error('it is not in the project');
      const light = readSceneLight(await blob.arrayBuffer());
      if (path !== this.asked) return;
      this.clear();
      if (light === null) throw new Error('it holds no light of a scene. Bake one');
      this.pages = light.pages.map((page, i) =>
        this.renderer.createLightmap(this.worked(page), this.comesAgain(path, i)),
      );
      const models = light.pages.map(({ holds }) => lightmapModel({ holds }));
      const isBare = this.shown !== 'all';
      this.worn = light.pieces.map((piece) => ({
        piece,
        mesh: this.renderer.createMesh(
          isBare
            ? { ...piece.mesh, colors: new Float32Array(piece.mesh.colors.length).fill(0.8) }
            : piece.mesh,
          { label: `lit ${piece.of}` },
        ),
        isBare,
        page: this.pages[piece.page] as SurfaceTextureHandle,
        model: models[piece.page] as LightmapModel,
      }));
      for (const [worn, { piece }] of this.worn.entries())
        for (const [copy, thing] of piece.things.entries()) {
          const known = this.byThing.get(thing);
          if (known === undefined) this.byThing.set(thing, [{ worn, copy }]);
          else known.push({ worn, copy });
        }
      this.light = light;
    } catch (error) {
      this.report(
        `The baked light ${path} cannot be used: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  private clear(): void {
    this.version += 1;
    for (const { mesh } of this.worn) this.renderer.disposeMesh(mesh);
    for (const page of this.pages) this.renderer.disposeSurfaceTexture(page);
    this.worn = [];
    this.pages = [];
    this.light = null;
    this.byThing.clear();
  }

  dispose(): void {
    this.clear();
    this.asked = '';
  }
}
