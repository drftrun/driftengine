/**
 * The sea's fine waves and the lace of its foam as water reads them, and as what it has wetted does: one texture of
 * `oceanDetail.ts`, read through its mips.
 *
 * No backticks below, comments included: this is a template literal.
 */
export const WATER_DETAIL_GLSL = `
/* Seconds, for the chop on disturbed water and the lace of foam to move. */
uniform float uRippleClock;

/* The sea's fine waves (oceanDetail.ts): two slopes, the mean of the slope squared and the lace of foam, through a mip chain. */
uniform sampler2D uDetail;
/* The wind's way as a unit x and z, the square of sea the detail covers in metres, and how rough the body asks it to be. */
uniform vec4 uDetailWind;

/*
 * The sea's fine waves at a place, read through their mips with the gradients the place has on screen: the mean slope of all
 * the water a pixel covers in xy, and how much the slope varies inside the pixel in z, for the highlights (LEAN mapping).
 * Turned to the wind, and read at two scales that never line up, drifting their own ways, so the square neither repeats to
 * the eye nor stands still. The pattern it gives back is a slope of each, which the foam of a wake is laced by.
 */
vec3 detailAt(vec2 p, vec2 dx, vec2 dy, float t, out vec2 pattern) {
  vec2 w = uDetailWind.xy;
  mat2 toWind = mat2(w.x, -w.y, w.y, w.x);
  float tile = uDetailWind.z;
  vec2 q = toWind * p;
  vec2 qx = toWind * dx;
  vec2 qy = toWind * dy;
  vec4 a = textureGrad(uDetail, (q + vec2(t * 0.31, t * 0.07)) / tile, qx / tile, qy / tile);
  mat2 turn = mat2(0.8, 0.6, -0.6, 0.8);
  float wide = tile * 2.71;
  vec2 r = turn * q;
  vec4 b = textureGrad(uDetail, (r + vec2(-t * 0.12, t * 0.23)) / wide, (turn * qx) / wide, (turn * qy) / wide);
  vec2 sa = a.rg * 2.0 - 1.0;
  vec2 sb = transpose(turn) * (b.rg * 2.0 - 1.0);
  float va = max(a.b * 2.0 - dot(a.rg * 2.0 - 1.0, a.rg * 2.0 - 1.0), 0.0);
  float vb = max(b.b * 2.0 - dot(b.rg * 2.0 - 1.0, b.rg * 2.0 - 1.0), 0.0);
  pattern = vec2(sa.x, sb.y);
  return vec3(transpose(toWind) * (sa + 0.7 * sb), va + 0.49 * vb);
}

/* How wide the lace of foam is read across, metres: a hole in it is a hand wide. */
const float LACE_TILE = 1.9;

/*
 * The lace foam is cut from at a place, evened so that each share of foam covers that share of water, in x; in y how much of
 * it a pixel takes in, none near and all of it where a thread is thinner than a pixel; and in z how thick the foam is, which
 * is the same lace again at the size of its bubbles, read only from near enough to see them. Read at two scales that drift
 * apart, so a hole closes as another opens and foam dissolves where it lies.
 */
vec3 laceAt(vec2 p, vec2 dx, vec2 dy, float t) {
  mat2 turn = mat2(0.8, 0.6, -0.6, 0.8);
  float wide = LACE_TILE * 2.37;
  float a = textureGrad(uDetail, (p + t * vec2(0.034, -0.021)) / LACE_TILE, dx / LACE_TILE, dy / LACE_TILE).a;
  float b = textureGrad(uDetail, (turn * p - t * vec2(0.027, 0.038)) / wide, (turn * dx) / wide, (turn * dy) / wide).a;
  float taken = max(length(dx), length(dy));
  /* The bubbles by the pixel's area, which the filter is told the shape of: from a low eye a pixel is long and not wide. */
  float seen = sqrt(length(dx) * length(dy));
  float bubbles = 0.5;
  if (seen < 0.03) {
    float small = LACE_TILE * 0.23;
    bubbles = textureGrad(uDetail, (p + t * vec2(0.034, -0.021)) / small, dx / small, dy / small).a;
    bubbles = mix(bubbles, 0.5, smoothstep(0.008, 0.03, seen));
  }
  return vec3(smoothstep(0.0, 1.0, 0.6 * a + 0.4 * b), smoothstep(0.012, 0.09, taken), bubbles);
}
`;
