/**
 * Light a texel may hold: a number, not below nothing, and not past a ceiling.
 *
 * **A pixel that is not light is one wrong pixel until something averages it.** The bloom pyramid, the
 * copy a frosted pane reads, the exposure meter, a blur and a temporal history all do, and a NaN in an
 * average makes the average a NaN: one bad texel becomes a hard-edged block a tenth of the screen wide,
 * a lens that goes black, or a pixel a history never lets go of. So light is held at both ends: where a
 * forward pass writes it (`applyOutputTransform`, which every one of them ends in), and where a pass
 * that averages reads it, because a consumer's own pass writes into the same frame.
 *
 * **Asked of the bits, because a compiler may assume there is no such value** and fold `x != x` and
 * `isnan` away; a driver that does answers no for every NaN. An infinity is a number here, the largest:
 * it becomes the ceiling and stays a highlight, where a NaN has no brightness to keep and becomes black.
 *
 * What it gives up is a negative colour on purpose, which nothing in this engine writes: a pass that
 * means to darken blends. And what it costs is a handful of integer operations a texel.
 */

/** The largest value a half-float target holds. Past 65,520 a part that rounds to nearest stores an infinity. */
export const LIGHT_MOST = 65504;

/**
 * The most one texel may bring to an average over its neighbours or over frames, in scene units: the
 * ceiling the bloom always had.
 *
 * Every curve here draws 256 and 65,504 as the same white, so this changes only what is averaged: one
 * runaway pixel of a highlight stops counting for a whole coarse texel. **What would make it wrong** is a
 * scene lit in units where 256 is an ordinary surface; such a scene is exposed down, and reads its
 * averages dimmer than it should.
 */
export const LIGHT_SPREAD_MOST = 256;

export const HELD_LIGHT_GLSL = `
/* A fragment stage's integers are sixteen bits unless it says otherwise, and these are thirty-two. */
precision highp int;
/** \`c\` as light: a channel that is not a number is none, and the rest held between 0 and \`most\`. */
vec3 heldLight(vec3 c, float most) {
  uvec3 bits = floatBitsToUint(c) & uvec3(0x7fffffffu);
  return clamp(mix(c, vec3(0.0), greaterThan(bits, uvec3(0x7f800000u))), vec3(0.0), vec3(most));
}
`;

/** The same, for the shaders authored in WGSL. */
export const HELD_LIGHT_WGSL = `
fn heldLight(c: vec3<f32>, most: f32) -> vec3<f32> {
  let bits = bitcast<vec3<u32>>(c) & vec3<u32>(0x7fffffffu);
  return clamp(select(c, vec3<f32>(0.0), bits > vec3<u32>(0x7f800000u)), vec3<f32>(0.0), vec3<f32>(most));
}
`;
