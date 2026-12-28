/**
 * What a frame is lit and fogged by, and one to start from.
 *
 * Apart from the renderers that read it, because a game makes an environment whichever of them draws:
 * in the WebGL2 renderer's own module, making one brought that renderer with it into every download.
 */
import type { AreaLightBuffer } from './areaLights.ts';
import type { Atmosphere } from './atmosphere.ts';
import type { Vec3 } from '../math/color.ts';
import { MAX_POINT_LIGHTS, openCones } from './lightBudget.ts';

import type { ReadonlyMat4 } from 'gl-matrix';

const IDENTITY_MAT4: ReadonlyMat4 = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

/** Lighting and atmosphere for a frame. The game decides what goes in it. */
export interface Environment extends Atmosphere {
  /** Dominant outdoor directional source: sun by day, moon by night. */
  directionalDir: Vec3;
  directionalColor: Vec3;
  ambient: Vec3;
  /**
   * Ambient arriving from below. Omitted, it matches `ambient` and the fill is uniform.
   *
   * A hemispheric fill is the difference between a room whose floor and ceiling are made
   * of different things and one where they are the same colour at different brightness.
   */
  ambientGround?: Vec3;
  /** Strength of self-illuminated geometry, once `nightFactor` lets it through. */
  emissiveGain: number;
  /**
   * **Whether self-illuminated geometry emits at all. Despite the name, this is not a clock.**
   *
   * It reads as a time of day and it is the emissive master switch: `flat.ts` multiplies every
   * emissive term by it, so at 0 nothing in the world glows, whatever `emissiveGain` says and
   * whatever a mesh declared. The name is accurate for the case it was written for, an outdoor
   * world whose lamps come on at dusk, and it is a trap for every other one.
   *
   * **A daylit scene containing a lit thing must set this to 1 and live with the name.** A
   * studio with softboxes, a shop sign, a screen wall, a subway platform, a lava field: each is
   * self-illuminated at noon. Reported from outside after an evening lost to a white cyclorama
   * that shipped with four grey plastic rectangles where its lights should have been, because
   * the field describing the time of day had been set correctly.
   *
   * It is not renamed because it is on the public surface and a second name for one field is
   * worse than an inaccurate one. Read it as "does emissive emit", and use `emissiveGain` for
   * how strongly.
   */
  nightFactor: number;
  /**
   * Seconds on the caller's clock, for the surfaces that animate — a sign's pulse, a ticker's
   * scroll, a flipbook. The caller's rather than a clock read here, so a held clock holds every
   * surface still and a replay replays them. 0 unless stated.
   */
  surfaceTime?: number;
  /**
   * How wet the world is, 0 to 1: upward surfaces darken and polish, except materials that say
   * they stay dry. The scene-wide counterpart of `drawFilm`, which stays for a puddle. 0 unless
   * stated.
   */
  wetness?: number;
  /**
   * How hard rain is falling on the ground, 0 to 1: rings on what is wet and level. `Precipitation` is what falls, and this is what
   * it does where it lands. 0 unless stated.
   */
  rain?: number;
  /**
   * How much of what is level is under water once it is wet, 0 to 1: puddles where the ground happens to be low, which mirror as
   * far as the scene has something to mirror. They come and go with `wetness`. 0 unless stated.
   */
  puddles?: number;
  /**
   * How much snow lies, 0 to 1: on what faces up and under an open sky, in patches at first and over everything at 1. 0 unless
   * stated. It is a colour and not a height: see `SurfaceMaterial.weathered` for what it should leave alone.
   */
  snow?: number;
  /**
   * The share of facade windows lit, 0 to 1, which a scene sets from its time of day. Windows switch
   * on in steps by a per-window hash, so a rising share lights more windows rather than brightening
   * the ones already lit. 0 unless stated.
   */
  litWindows?: number;
  /**
   * The share of windows that stay lit however late it gets, 0 to 1, so the small hours are not a
   * dark city. 0 unless stated.
   */
  lateWindows?: number;
  /**
   * Emission that only shows where the dominant light does not reach, 0 and off by default.
   *
   * **The case it exists for is a lamp field on something that turns.** City lights are a
   * property of the ground, so they are authored into the surface where the ground is. Whether
   * they should be *visible* is a property of where the sun is, which the ground turns past, and
   * nothing could say the second thing: `emissive` is per vertex and the light direction is per
   * frame, and no term multiplied them.
   *
   * Reported from outside with the arithmetic, on a rotating planet whose night lights were
   * built, photographed and then deleted because they could not be made to work. With an ambient
   * of 0.07 and a directional of 1.15, a patch bright enough to read on the night side arrived at
   * sixteen times that on the day side, as an orange blot on a continent. The ratio is fixed by
   * the lighting, so no choice of value separates the two.
   *
   * Added to the ordinary emissive rather than replacing it, and weighted by how far the surface
   * faces away from `directionalDir`, so the same mesh can carry day-side paint and night-side
   * lamps. It is deliberately a hard cut at the terminator: softening it is what puts the lights
   * back on the day side, which is the defect.
   *
   * Independent of `nightFactor`, which is a fact about the world's clock. This is a fact about
   * where a surface is pointing, and a planet has a night side at any hour.
   */
  nightEmissive?: number;
  /** World → light clip space, from `computeLightMatrix`. */
  lightViewProj: ReadonlyMat4;
  /** 0 disables shadow sampling — set to 0 whenever the map is not refreshed. */
  shadowStrength: number;
  /** Linear depth span returned by `computeLightMatrix`, in metres. */
  shadowDepthSpan: number;
  /** World-space box lit independently of the clock; 0 gain disables it. */
  highlightMin: Vec3;
  highlightMax: Vec3;
  highlightGain: number;
  /** Active point lights: 3 floats each for position/colour, 1 for radius. */
  lightCount: number;
  lightPositions: Float32Array;
  lightColors: Float32Array;
  lightRadii: Float32Array;
  /** Each shaded light's emitter radius in metres. See `PointLightBuffer.sourceRadii`. */
  lightSourceRadii: Float32Array;
  /**
   * How present each active light is, 0 to 1, from `selectPointLights`.
   *
   * Shorter than `lightCount` means a consumer that packs lights itself and has
   * nothing to say about presence; those lights are taken as fully present, which is
   * what every consumer got before this existed.
   */
  lightWeights: Float32Array;
  /**
   * Three per active light: where a spot points, normalised. Zeroes make a light a point light.
   *
   * Optional in spirit and required in the type, like every other member of this family: a short
   * or absent array falls back in `resolvePointLights` to a direction of nothing and a cone that
   * admits everything, which is the arithmetic every scene had before spot lights existed.
   */
  lightDirections: Float32Array;
  /** Two per active light: the cosine of the inner cone angle, then of the outer. */
  lightConeCos: Float32Array;
  /**
   * One per active light: its own falloff exponent, or 0 for the frame's. Optional: absent is 0 for
   * every light. See `PointLightSource.falloffExponent`.
   */
  lightFalloffExponents?: Float32Array;
  /**
   * One per active light: how strongly it scatters in the global medium, a share of how strongly it
   * lights a surface, beside `setGlobalMedium`'s `lampScatter`. Optional: absent is 1 for every
   * light. See `PointLightSet.lightMediumScatter`.
   */
  lightMediumScatter?: Float32Array;
  /** One per active light: a row of the photometric atlas, or −1 for none. */
  lightIesProfiles: Float32Array;
  /**
   * Three per active light: where an asymmetric profile's azimuth zero points, in world space.
   *
   * Zeroes leave a profile on its first plane, which is what every axially symmetric fixture does
   * anyway — so a scene that has never heard of this shades exactly as it did. See
   * `PointLightSet.lightIesAxes` for why it cannot be derived from the light's direction.
   */
  lightIesAxes: Float32Array;
  /** One per active light: a tile of the cookie atlas, or −1 for none. */
  lightCookies: Float32Array;
  /**
   * One per active light: the lighting channels it lights, a mask from 1 to 255. Absent, short, or
   * a light at 1 is the default channel every surface is on too. See `PointLightSet.lightChannels`
   * and `SurfaceMaterial.lightChannels`.
   */
  lightChannels?: Float32Array;
  /**
   * The rectangular emitters this frame, or null for none.
   *
   * A buffer rather than loose arrays, unlike the point lights: those grew their arrays one at a
   * time over years and the family is now seven wide, which is exactly the shape `bindPointLights`
   * exists to stop anybody forgetting a member of. One object cannot be half-passed.
   */
  areaLights: AreaLightBuffer | null;
  /**
   * For each active light slot, which world light it holds. The shadow system
   * needs this to translate a world light into the shader slot the fragment
   * loop is iterating.
   */
  activeLightWorldIndices: Int32Array;
}

/**
 * A complete `Environment`, with every field at a value that means "nothing special".
 *
 * The engine had no way to *make* one of these, so every caller assembled the whole
 * interface by hand — and the first caller that wanted a small, self-contained lit scene
 * (a character portrait in a box on a menu) wrote a partial literal, cast it to
 * `Environment` to satisfy the compiler, and put `undefined` into `uniformMatrix4fv`. The
 * type had been describing the contract all along; nothing was helping anyone meet it.
 *
 * So: a factory with a neutral baseline — no shadows, no point lights, an identity light
 * matrix, no fog — and shallow overrides on top. A caller that forgets a field now gets
 * the harmless value rather than a WebGL error, and a caller that needs the day's sky
 * still assembles exactly what it did before.
 *
 * Fresh arrays every call. Sharing one `lightPositions` between two environments is the
 * kind of aliasing that shows up as one scene's lamps appearing in another's.
 */
export function createEnvironment(overrides: Partial<Environment> = {}): Environment {
  return {
    directionalDir: [0, 1, 0],
    directionalColor: [1, 1, 1],
    ambient: [0.25, 0.28, 0.34],
    emissiveGain: 1,
    nightFactor: 0,
    // Identity: with `shadowStrength` at zero nothing samples it, but a matrix uniform
    // still has to be given sixteen real numbers.
    lightViewProj: IDENTITY_MAT4,
    shadowStrength: 0,
    shadowDepthSpan: 1,
    highlightMin: [0, 0, 0],
    highlightMax: [0, 0, 0],
    highlightGain: 0,
    lightCount: 0,
    /*
     * Full length rather than empty, so an environment that never binds a light is merely unlit.
     *
     * These were `new Float32Array(0)`, which reads as "nothing here yet" and is not what a
     * uniform declared as `MAX_POINT_LIGHTS` floats can be given: `uniform1fv` refuses a short
     * array outright. A consumer who set `lightCount` and bound five of the six therefore got
     * `INVALID_VALUE` every frame and a uniform still holding its zeros, which shades every
     * light as a mathematical point. Reported from outside, and it had silently disabled the
     * emitter-size shading in the app that asked for it.
     *
     * `lightWeights` is the exception and is filled with **one**, because its documented meaning
     * inverts with length: a short array means every light is fully present, so a full one of
     * zeros would mean every light is absent. Same array, opposite sense, which is exactly the
     * kind of thing a default gets wrong quietly.
     */
    lightPositions: new Float32Array(MAX_POINT_LIGHTS * 3),
    lightColors: new Float32Array(MAX_POINT_LIGHTS * 3),
    lightRadii: new Float32Array(MAX_POINT_LIGHTS),
    lightSourceRadii: new Float32Array(MAX_POINT_LIGHTS),
    lightWeights: new Float32Array(MAX_POINT_LIGHTS).fill(1),
    /* Zero direction and the open cone, which together are exactly a point light. */
    lightDirections: new Float32Array(MAX_POINT_LIGHTS * 3),
    lightConeCos: openCones(),
    /* −1, because row 0 is a real fixture and no light here has asked for one. */
    lightIesProfiles: new Float32Array(MAX_POINT_LIGHTS).fill(-1),
    /* Zeroes, which leave any profile on its first plane — what a symmetric fixture does. */
    lightIesAxes: new Float32Array(MAX_POINT_LIGHTS * 3),
    /* −1, because tile 0 is a real cookie and no light here has asked for one. */
    lightCookies: new Float32Array(MAX_POINT_LIGHTS).fill(-1),
    /* Channel 1, the default every surface is on, so every light lights everything. */
    lightChannels: new Float32Array(MAX_POINT_LIGHTS).fill(1),
    /* None, so the shader's loop breaks before it reads anything. */
    areaLights: null,
    activeLightWorldIndices: new Int32Array(MAX_POINT_LIGHTS).fill(-1),
    fogColor: [0.5, 0.6, 0.7],
    fogDensity: 0,
    fogHeightFalloff: 0,
    fogBaseY: 0,
    underwater: null,
    ...overrides,
  };
}
