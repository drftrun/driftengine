/**
 * What a finish does with light: a clear coat's reflection, and the sheen of fibres standing up from a
 * cloth. The arithmetic of the `finish` model in `shaders/flat/finish.ts`, where a test can reach it, and
 * the numbers the shader is written with.
 *
 * Both layers **take from what is beneath what they return themselves**: a coat by its Fresnel share, a
 * sheen by how much light comes back off it at this angle. So a white surface under either, in light
 * from every side, is still no brighter than white.
 */

/** What a lacquer reflects head-on: an index of 1.5, as `KHR_materials_clearcoat` has it. */
export const COAT_F0 = 0.04;

/** The smoothest sheen drawn. Below it the lobe is a line at the edge no pixel lands on. */
export const SHEEN_MIN_ROUGHNESS = 0.07;

/**
 * Fitted to `∫ D V N·L dl` over the hemisphere, the share of light from every side a white sheen returns:
 * `exp(a + b·n + c·n²)` at `n = N·V`, each of the three `x + y·r + z/r` at roughness `r`, and no more than 1.
 * Within 0.067 of the integral, held to 1, from roughness 0.1 up, and 0.01 in the mean. The lobe below
 * returns more than arrives at the very edge at low roughness; the ceiling is what it is worth there.
 */
export const SHEEN_FIT = {
  a: [-0.0845, -0.6947, 0.1001],
  b: [0.8042, -1.0342, -1.1043],
  c: [-2.1174, 2.4674, -0.1487],
} as const;

/** Schlick's Fresnel for a coat, at the cosine of the angle light meets it. */
export function coatFresnel(cosine: number): number {
  return COAT_F0 + (1 - COAT_F0) * (1 - cosine) ** 5;
}

/**
 * The sheen of cloth: fibres facing every way but mostly out from the surface, so it is bright where the
 * surface turns away and dark where it faces the eye. The inverted Gaussian of `KHR_materials_sheen`, with
 * the softened visibility for cloth in place of Smith's, **held to 1**: it grows without end where light and
 * eye both skim the surface, and a normal map turns texels that way all along an edge, each a white dot.
 */
export function sheenLobe(ndh: number, ndl: number, ndv: number, roughness: number): number {
  const inverse = 1 / Math.max(roughness, SHEEN_MIN_ROUGHNESS) ** 2;
  const sine = Math.sqrt(Math.max(1 - ndh * ndh, 0));
  const distribution = ((2 + inverse) * sine ** inverse) / (2 * Math.PI);
  return distribution * Math.min(1 / (4 * (ndl + ndv - ndl * ndv)), 1);
}

/** How much of the light from every side a white sheen returns toward the eye. */
export function sheenAlbedo(ndv: number, roughness: number): number {
  const r = Math.max(roughness, SHEEN_MIN_ROUGHNESS);
  const at = ([x, y, z]: readonly [number, number, number]): number => x + y * r + z / r;
  const { a, b, c } = SHEEN_FIT;
  return Math.min(Math.exp(at(a) + at(b) * ndv + at(c) * ndv * ndv), 1);
}

/** What is left for the surface beneath: past the coat, and past the sheen under it. */
export function finishUnder(
  coat: number,
  sheen: readonly [number, number, number],
  sheenRoughness: number,
  ndv: number,
): number {
  const taken = Math.max(...sheen) * sheenAlbedo(ndv, sheenRoughness);
  return (1 - coat * coatFresnel(ndv)) * (1 - taken);
}
