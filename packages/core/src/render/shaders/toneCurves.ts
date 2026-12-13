/**
 * Two published tone curves, `agx` and `neutral`, for the forward passes and the resolve alike.
 *
 * Both take a scene's light from any brightness to the screen's, and they are opposites about what a
 * bright colour becomes. The engine keeps its own copies of neither's numbers: the constants are the
 * published ones, and `gradeColor.test.ts` holds each curve to values worked out from them by hand.
 *
 * **What either gives up is the display above white.** They end at 1 by construction, so a high range
 * display shows them as a standard one does; `filmic` is the curve that goes further.
 */

/**
 * AgX, as Blender and Filament apply it: light in the Rec. 2020 primaries is drawn in toward grey, put
 * through a sigmoid over sixteen and a half stops, and drawn back out.
 *
 * **Every saturated light goes to white as it brightens**, through a paler version of its own hue, where
 * `aces` sends a blue to purple and a red to orange. That is what it is for. What it costs is
 * contrast and saturation everywhere: a mid grey comes out at 0.21 and a lit white wall near 0.6, so a
 * scene reads flatter until its exposure or its grade is set for it.
 *
 * `AGX_IN` is the published linear sRGB to Rec. 2020 matrix and the inset in one product, rounded to
 * seven places; the sigmoid is the published sixth-degree fit of it.
 */
const AGX_GLSL = `
vec3 agxCurve(vec3 c) {
  const mat3 AGX_IN = mat3(
    0.5448121, 0.1404193, 0.0888171,
    0.3737974, 0.7541078, 0.1788598,
    0.0813810, 0.1053967, 0.7323154
  );
  const mat3 AGX_OUT = mat3(
     1.1271006, -0.1413298, -0.1413298,
    -0.1106066,  1.1578237, -0.1106066,
    -0.0164939, -0.0164939,  1.2519364
  );
  const mat3 REC2020_TO_SRGB = mat3(
     1.6605, -0.1246, -0.0182,
    -0.5876,  1.1329, -0.1006,
    -0.0728, -0.0083,  1.1187
  );
  /* Stops about the published ends, -12.47393 and 4.026069, as 0 to 1. */
  vec3 x = clamp((log2(max(AGX_IN * c, vec3(1e-10))) + 12.47393) / 16.499999, 0.0, 1.0);
  vec3 x2 = x * x;
  vec3 x4 = x2 * x2;
  x = 15.5 * x4 * x2 - 40.14 * x4 * x + 31.96 * x4 - 6.868 * x2 * x + 0.4298 * x2 + 0.1191 * x
    - 0.00232;
  return clamp(REC2020_TO_SRGB * pow(max(AGX_OUT * x, vec3(0.0)), vec3(2.2)), 0.0, 1.0);
}
`;

/**
 * The Khronos PBR Neutral curve: a colour is left as it is until it nears white, and only what is past
 * that is brought in, fading toward white the further past it was.
 *
 * **For a surface that has to come out the colour it was given**, which is what it was published for: a
 * product, a brand's red, a painted part lit at 1. It takes 0.04 off every channel first, the light a
 * plastic or a glaze adds by its reflection at normal incidence, so a base colour shows as itself.
 * What it gives up is a film's look: a straight line has no toe, and highlights arrive at the knee.
 */
const NEUTRAL_GLSL = `
vec3 neutralCurve(vec3 c) {
  float low = min(c.r, min(c.g, c.b));
  c -= low < 0.08 ? low - 6.25 * low * low : 0.04;
  float peak = max(c.r, max(c.g, c.b));
  if (peak < 0.76) return c;
  float held = 1.0 - 0.0576 / (peak - 0.52);
  return mix(vec3(held), c * (held / peak), 1.0 / (0.15 * (peak - held) + 1.0));
}
`;

export const TONE_CURVES_GLSL = `${AGX_GLSL}${NEUTRAL_GLSL}`;
