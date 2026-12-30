/**
 * A surface, as it is said, put on a material of the renderer's: its numbers once, and its pictures at every draw, because
 * one that was asked for is there a moment later.
 */
import { anisotropicModel, coatedPage, finishModel } from '@driftengine/core';
import type {
  GlassOptions,
  LightmapModel,
  SurfaceRelief,
  SurfaceMaterial,
  SurfaceModel,
  SurfaceTextureHandle,
} from '@driftengine/core';
import { linearColor } from '../runtime/math.ts';
import type { ComponentData } from '../project/types.ts';
import type { Images, PatternMaps } from './images.ts';

type Surface = Readonly<ComponentData>;

/** A finish as the engine's own model of it, or null for a surface that is only rough and only coloured. */
function finishOf(c: Surface): SurfaceModel | null {
  const much = Number(c['coat']);
  switch (c['finish']) {
    case 'lacquer':
      return finishModel({ coat: much });
    case 'cloth': {
      const [r, g, b] = linearColor(String(c['sheen']));
      return finishModel({ sheen: [r * much, g * much, b * much], sheenRoughness: 0.45 });
    }
    case 'brushed':
      return anisotropicModel({
        strength: much,
        rotation: (Number(c['brushing']) * Math.PI) / 180,
      });
    default:
      return null;
  }
}

/** Put a pattern on a material at its true size, or so many times smaller. */
export function wear(
  material: SurfaceMaterial<SurfaceTextureHandle>,
  maps: PatternMaps,
  tiling: number,
): void {
  material.albedo = maps.albedo;
  material.normal = maps.normal;
  material.orm = maps.orm;
  material.uScale = tiling / maps.metres[0];
  material.vScale = tiling / maps.metres[1];
  if (maps.emissive !== null) {
    material.emissive = maps.emissive;
    material.emissiveScale = material.emissiveScale ?? [1, 1, 1];
  }
}

/**
 * What casts a shadow in a surface that is looked into, by how closely it is: every lamp at a desk, the sun alone on a
 * phone, and nothing where there is little to spare, since each light that does is a walk of its own through the heights.
 */
export const reliefShadowFor = (steps: number): 'none' | 'sun' | 'all' =>
  steps >= 24 ? 'all' : steps >= 12 ? 'sun' : 'none';

const word = (value: unknown): string | null =>
  typeof value === 'string' && value !== '' ? value : null;

/** What a surface is put on. */
export interface DressedOn {
  readonly doubleSided?: boolean;
  /** Whether the mesh can give off light, by which a surface that does not has to say that it does not. */
  readonly litMesh?: boolean;
  /** Whether a picture lies with its middle where the mesh counts from, and not its corner. */
  readonly middle?: boolean;
  /** At most this many of the frame's lamps light it: `SurfaceMaterial.lampLimit`. All of them where unsaid. */
  readonly lampLimit?: number;
}

/** One surface, ready to draw with. */
export class Dressed {
  readonly opacity: number;
  readonly glow: number;
  /** Null for anything but glass. */
  readonly glass: GlassOptions | null;
  readonly reflectivity: number;
  /** Its colour as the renderer multiplies it in. */
  readonly color: [number, number, number];
  private readonly material: SurfaceMaterial<SurfaceTextureHandle>;
  private readonly shining: [number, number, number];
  private readonly texture: string | null;
  private readonly bumps: string | null;
  private readonly surfaceMap: string | null;
  private readonly glowMap: string | null;
  private readonly pattern: string;
  private readonly tiling: number;
  private readonly relief: number;
  private readonly heights: string | null;
  /** How it is looked into, but for the picture of its heights, which is there a moment later. Null for a flat one. */
  private readonly deep: Omit<SurfaceRelief<SurfaceTextureHandle>, 'heights'> | null;
  private looked: SurfaceRelief<SurfaceTextureHandle> | null = null;
  /** Without its picture, for looking at the light on it. */
  private isBare = false;
  private finish: SurfaceModel | null = null;

  constructor(
    private readonly images: Images,
    c: Surface,
    { doubleSided = false, litMesh = false, middle = false, lampLimit }: DressedOn = {},
  ) {
    const [rough, metal] = [Number(c['roughness']), Number(c['metalness'])];
    this.opacity = Number(c['opacity']);
    this.glow = Number(c['glow']);
    this.pattern = String(c['pattern'] ?? 'none');
    this.tiling = Number(c['tiling']);
    this.relief = Number(c['relief']);
    this.texture = word(c['texture']);
    this.bumps = word(c['bumps']);
    this.heights = word(c['heights']);
    const [depth, water] = [Number(c['depth'] ?? 0), Number(c['puddles'] ?? 0)];
    this.deep =
      depth > 0
        ? {
            depth,
            shadow: reliefShadowFor(images.steps),
            water: water > 0 ? { level: water } : null,
          }
        : null;
    this.surfaceMap = word(c['surfaceMap']);
    this.glowMap = word(c['glowMap']);
    this.shining = [this.glow, this.glow, this.glow];
    this.color = linearColor(String(c['color']));
    this.reflectivity = metal > 0.05 ? 0.4 + 0.6 * metal : (1 - rough) * 0.25;
    this.glass =
      c['finish'] === 'glass'
        ? { transmission: 0.96, frost: Number(c['frost']), tint: this.color }
        : null;
    this.material = {
      /* How rough and how much a metal it is multiply this map, and without one they are not read at all. */
      orm: images.white,
      roughnessScale: rough,
      metallicScale: metal,
      reflectivity: this.reflectivity,
      uScale: this.tiling,
      vScale: this.tiling,
      doubleSided,
      ...(lampLimit === undefined ? {} : { lampLimit }),
      /* Half a picture back, so that its middle is where the mesh begins to count. */
      ...(middle && this.texture !== null ? { uOffset: 0.5, vOffset: 0.5 } : {}),
      model: finishOf(c),
      ...(this.lit || litMesh ? { emissiveScale: this.shining } : {}),
      ...(this.glow > 0 ? { emissive: images.white } : {}),
    };
  }

  /** Whether it gives off light, now or once it is dark: its mesh has to say so as well. */
  get lit(): boolean {
    return this.glow > 0 || this.pattern === 'windows';
  }

  /** Whether what is behind it is seen through it. */
  get clear(): boolean {
    return this.opacity < 1 || this.glass !== null;
  }

  /** Wear light that was baked, under the coat of its finish where it has one. A sheen and a brushing give way to it. */
  wearLight({
    model,
    page,
    isBare,
  }: {
    readonly model: LightmapModel;
    readonly page: SurfaceTextureHandle;
    readonly isBare: boolean;
  }): void {
    if (this.material.model?.kind === 'finish') this.finish = this.material.model;
    this.material.model = coatedPage(model, this.finish);
    this.material.modelMap = page;
    this.isBare = isBare;
  }

  /** The material as it is now. `night` is how much of one it is, from 0 to 1. */
  now(night: number): SurfaceMaterial<SurfaceTextureHandle> {
    const { material, images } = this;
    /* Windows come on with the night, and what is said to glow does at noon. */
    this.shining.fill(this.glow > 0 ? this.glow : this.pattern === 'windows' ? night : 0);
    const maps = images.pattern(this.pattern);
    if (maps !== null) wear(material, maps, this.tiling);
    const { texture, bumps, surfaceMap, glowMap } = this;
    if (
      texture !== null ||
      bumps !== null ||
      surfaceMap !== null ||
      glowMap !== null ||
      this.heights !== null
    )
      material.uScale = material.vScale = this.tiling;
    if (texture !== null) material.albedo = images.get(texture).texture;
    if (this.isBare) material.albedo = null;
    /* These are numbers and not colours, so they are read as they are. */
    if (bumps !== null) material.normal = images.get(bumps, false, true).texture;
    if (surfaceMap !== null)
      material.orm = images.get(surfaceMap, false, true).texture ?? images.white;
    if (glowMap !== null && this.glow > 0)
      material.emissive = images.get(glowMap).texture ?? images.white;
    material.normalStrength = material.normal == null ? undefined : this.relief;
    if (this.deep !== null) material.relief = this.into(maps);
    return material;
  }

  /** Its relief: the heights of a picture, or a pattern's own, which are in the alpha of its bumps. */
  private into(maps: PatternMaps | null): SurfaceRelief<SurfaceTextureHandle> | null {
    const { deep, heights, images } = this;
    const own =
      heights === null ? (maps?.normal ?? null) : images.get(heights, false, true).texture;
    if (deep === null || own === null) return null;
    if (this.looked?.heights !== own)
      this.looked = { ...deep, heights: own, channel: heights === null ? 'a' : 'r' };
    return this.looked;
  }
}
