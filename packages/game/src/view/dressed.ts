/**
 * A surface, as it is said, put on a material of the renderer's: its numbers once, and its pictures at every draw, because
 * one that was asked for is there a moment later.
 */
import { anisotropicModel, finishModel } from '@driftengine/core';
import type {
  GlassOptions,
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

const word = (value: unknown): string | null =>
  typeof value === 'string' && value !== '' ? value : null;

/** What a surface is put on. */
export interface DressedOn {
  readonly doubleSided?: boolean;
  /** Whether the mesh can give off light, by which a surface that does not has to say that it does not. */
  readonly litMesh?: boolean;
  /** Whether a picture lies with its middle where the mesh counts from, and not its corner. */
  readonly middle?: boolean;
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

  constructor(
    private readonly images: Images,
    c: Surface,
    { doubleSided = false, litMesh = false, middle = false }: DressedOn = {},
  ) {
    const [rough, metal] = [Number(c['roughness']), Number(c['metalness'])];
    this.opacity = Number(c['opacity']);
    this.glow = Number(c['glow']);
    this.pattern = String(c['pattern'] ?? 'none');
    this.tiling = Number(c['tiling']);
    this.relief = Number(c['relief']);
    this.texture = word(c['texture']);
    this.bumps = word(c['bumps']);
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

  /** The material as it is now. `night` is how much of one it is, from 0 to 1. */
  now(night: number): SurfaceMaterial<SurfaceTextureHandle> {
    const { material, images } = this;
    /* Windows come on with the night, and what is said to glow does at noon. */
    this.shining.fill(this.glow > 0 ? this.glow : this.pattern === 'windows' ? night : 0);
    const maps = images.pattern(this.pattern);
    if (maps !== null) wear(material, maps, this.tiling);
    const { texture, bumps, surfaceMap, glowMap } = this;
    if (texture !== null || bumps !== null || surfaceMap !== null || glowMap !== null)
      material.uScale = material.vScale = this.tiling;
    if (texture !== null) material.albedo = images.get(texture).texture;
    /* These are numbers and not colours, so they are read as they are. */
    if (bumps !== null) material.normal = images.get(bumps, false, true).texture;
    if (surfaceMap !== null)
      material.orm = images.get(surfaceMap, false, true).texture ?? images.white;
    if (glowMap !== null && this.glow > 0)
      material.emissive = images.get(glowMap).texture ?? images.white;
    material.normalStrength = material.normal == null ? undefined : this.relief;
    return material;
  }
}
