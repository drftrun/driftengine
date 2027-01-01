/**
 * What light is baked for: meshes as they lie in the world, what they are made of, and the lights as the game draws them.
 */
import type { LightRegion, MeshData } from '@driftengine/drft';
import type { AreaLightSource, PointLightFalloff, PointLightSource } from '@driftengine/core';

/** Light or colour as red, green and blue, linear. */
export type Colour = readonly [number, number, number];

/** A picture of a surface's colour, as a screen shows it, with how solid it is in its alpha. */
export interface BakePicture {
  readonly width: number;
  readonly height: number;
  readonly rgba: Uint8Array | Uint8ClampedArray;
}

/** What a surface gives back of the light, what it lets through, and what it shines with itself. */
export interface BakeMaterial {
  /** Times the vertices' own colour. */
  readonly picture?: BakePicture | null;
  /** Under this alpha of the picture there is nothing: leaves let light through between them. */
  readonly cutout?: number;
  readonly twoSided?: boolean;
  /** Glass: how much light goes through it, and in which colour. */
  readonly through?: number;
  readonly tint?: Colour;
  /** What it shines with by itself, linear, as it is drawn. */
  readonly glow?: Colour;
}

/** A mesh as it lies in the level, and whether it gets light, only shades and gives light back, or is there for the bake alone. */
export interface BakeMesh {
  /** In the world, or where `copies` puts it. `lightmapUvs`, where there are any, are taken as they are: see `layout`. */
  readonly mesh: MeshData;
  readonly material?: BakeMaterial;
  /** Where it stands, once for each time it does: 16 numbers each, column by column. Its light is laid out once and kept for every copy. */
  readonly copies?: readonly Float32Array[];
  /**
   * `'lit'`: light is written for it. `'around'`: it shades and gives light back and gets none, which is how a level is baked
   * apart from the ones beside it. `'only'`: it is there for the bake alone, a door that is shut or a wall not built yet. Both
   * of the latter are the same to the light; the difference is for whoever writes the file.
   */
  readonly role?: 'lit' | 'around' | 'only';
  /** Texels a metre for this one, over the level's: 2 is twice as fine. */
  readonly density?: number;
  /**
   * How it is laid out on a page. `'charts'`: worked out, in as many pieces as it needs. `'metres'`: its `lightmapUvs` are its
   * pieces laid flat, in metres, which whoever builds walls from code knows best. `'shared'`: as `'metres'`, and pieces may lie
   * on each other, as all leaves of one tree may. `'metres'` where it has `lightmapUvs`, else `'charts'`. `'corners'`: on no page,
   * its light is kept at its points: see `cornerLightOf`.
   */
  readonly layout?: 'charts' | 'metres' | 'shared' | 'corners';
  /**
   * What of a sun that is baked `'whole'` its page has. `'bounce'`: what surfaces give back of it and no more, for a floor that is
   * drawn with the live sun because somebody walks on it and throws a shadow. It has a page apart from those that have all of it.
   */
  readonly sun?: Exclude<BakeOf, 'none'>;
}

/** What becomes of a light: all of it baked, only what surfaces give back of it, or nothing. */
export type BakeOf = 'whole' | 'bounce' | 'none';

/** The sun, and whether its own light goes into the pages or only what it gives by way of the walls. */
export interface BakeSun {
  /** Toward it, as `directionalDir` is. */
  readonly toward: Colour;
  readonly color: Colour;
  /** The angle it is seen under, in degrees: 0.53 for the sun over the earth. */
  readonly angle?: number;
  /** `'bounce'` where absent: the sun itself stays with its moving shadow, and the page has what it gives back. */
  readonly bake?: BakeOf;
}

/** Light from everywhere above, as two colours or as a picture. */
export interface BakeSky {
  /** As `ambient` and `ambientGround` of the environment. */
  readonly above: Colour;
  readonly below: Colour;
  /** Or a picture of all of it as the engine takes one: straight up is its top row, and away from us, -z, its middle column. */
  readonly picture?: {
    readonly width: number;
    readonly height: number;
    readonly light: Float32Array;
  };
}

/** A lamp as the frame has it, with which group its light is kept in and what of it is baked. */
export interface BakeLamp extends Omit<PointLightSource, 'flicker' | 'shadowNear'> {
  readonly group?: string;
  readonly bake?: BakeOf;
  /** Its measured fall by angle, 181 numbers from straight ahead to straight back. */
  readonly profile?: Float32Array;
}
/** A lamp that is a surface: a window with light behind it, a strip on a ceiling. */
export interface BakePanel extends AreaLightSource {
  readonly group?: string;
  readonly bake?: BakeOf;
}

/** An opening light comes in by: a window, a door, a hole in a roof. Rays are sent at it, and it does nothing else. */
export interface BakeOpening {
  readonly middle: Colour;
  /** Half of its one side, and half of the other, as ways in the world. */
  readonly across: Colour;
  readonly along: Colour;
}

/** Everything light is traced through, and everything it comes from. */
export interface BakeScene {
  readonly meshes: readonly BakeMesh[];
  readonly sun?: BakeSun | null;
  readonly sky?: BakeSky | null;
  readonly lamps?: readonly BakeLamp[];
  readonly panels?: readonly BakePanel[];
  /** As `pointLightFalloff` of the renderer. */
  readonly falloff?: PointLightFalloff;
  readonly openings?: readonly BakeOpening[];
}

export type { LightRegion };
