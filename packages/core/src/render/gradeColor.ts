/**
 * The forward grade on the CPU: what `applyOutputTransform` in `shaders/outputTransform.ts` does to
 * a colour, for a colour no shader draws — a clear colour, written to a target before any pass runs.
 *
 * **Why a clear colour is graded at all.** Every pass grades what it draws when nothing after it
 * will, so a colour handed to the renderer means one thing wherever it lands: linear light. A clear
 * left as it was given is the one colour in the frame read as a display value, so a scene whose fog
 * fades to its background colour fades to a different colour than the background it meets; with
 * `hdrScene` the resolve grades the clear with everything else, and a frame without it has to agree.
 *
 * **A second copy of the curve, and what holds the two together** is the hand-derived values in
 * `gradeColor.test.ts`, the same ones the shader's own constants give: the sRGB encode's two
 * segments, the ACES fit through its two matrices, the highlight shoulder, AgX and neutral. Code 4, the filmic
 * curve, is the composite's alone, so a forward code never carries it (`forwardTransformCode`).
 */
import type { Vec3 } from '../math/color.ts';

/* Columns as the shader's `mat3` reads them, written here as rows of the product. */
const IN_R = [0.59719, 0.35458, 0.04823];
const IN_G = [0.076, 0.90834, 0.01566];
const IN_B = [0.0284, 0.13383, 0.83777];
const OUT_R = [1.60475, -0.53108, -0.07367];
const OUT_G = [-0.10208, 1.10813, -0.00605];
const OUT_B = [-0.00327, -0.07276, 1.07602];

/** AgX's three matrices the same way: `agxCurve` in `shaders/toneCurves.ts`. */
const AGX_IN = [
  [0.5448121, 0.3737974, 0.081381],
  [0.1404193, 0.7541078, 0.1053967],
  [0.0888171, 0.1788598, 0.7323154],
];
const AGX_OUT = [
  [1.1271006, -0.1106066, -0.0164939],
  [-0.1413298, 1.1578237, -0.0164939],
  [-0.1413298, -0.1106066, 1.2519364],
];
const REC2020_TO_SRGB = [
  [1.6605, -0.5876, -0.0728],
  [-0.1246, 1.1329, -0.0083],
  [-0.0182, -0.1006, 1.1187],
];

/**
 * `color` graded by forward code `code` at `exposure` into `out`, which may be `color`: 0 leaves it
 * as it is, 1 encodes it as sRGB, and a curve runs before that: 2 ACES, 3 the highlight shoulder, 5 AgX
 * and 6 neutral. Allocates nothing.
 */
export function gradeColorInto(
  code: number,
  exposure: number,
  color: Readonly<Vec3>,
  out: Vec3,
): Vec3 {
  let r = color[0];
  let g = color[1];
  let b = color[2];
  if (code === 0) {
    out[0] = r;
    out[1] = g;
    out[2] = b;
    return out;
  }
  if (code === 2) {
    const x = r * exposure;
    const y = g * exposure;
    const z = b * exposure;
    const ir = fit(dot(IN_R, x, y, z));
    const ig = fit(dot(IN_G, x, y, z));
    const ib = fit(dot(IN_B, x, y, z));
    r = clamp01(dot(OUT_R, ir, ig, ib));
    g = clamp01(dot(OUT_G, ir, ig, ib));
    b = clamp01(dot(OUT_B, ir, ig, ib));
  } else if (code === 3) {
    r *= exposure;
    g *= exposure;
    b *= exposure;
    const m = Math.max(r, g, b);
    if (m > 0.8) {
      const e = m - 0.8;
      const k = (0.8 + (0.2 * e) / (e + 0.2)) / m;
      r *= k;
      g *= k;
      b *= k;
    }
  } else if (code === 5) {
    const x = r * exposure;
    const y = g * exposure;
    const z = b * exposure;
    const ir = sigmoid(dot(AGX_IN[0] as number[], x, y, z));
    const ig = sigmoid(dot(AGX_IN[1] as number[], x, y, z));
    const ib = sigmoid(dot(AGX_IN[2] as number[], x, y, z));
    const or = opened(dot(AGX_OUT[0] as number[], ir, ig, ib));
    const og = opened(dot(AGX_OUT[1] as number[], ir, ig, ib));
    const ob = opened(dot(AGX_OUT[2] as number[], ir, ig, ib));
    r = clamp01(dot(REC2020_TO_SRGB[0] as number[], or, og, ob));
    g = clamp01(dot(REC2020_TO_SRGB[1] as number[], or, og, ob));
    b = clamp01(dot(REC2020_TO_SRGB[2] as number[], or, og, ob));
  } else if (code === 6) {
    const low = Math.min(r, g, b) * exposure;
    const offset = low < 0.08 ? low - 6.25 * low * low : 0.04;
    r = r * exposure - offset;
    g = g * exposure - offset;
    b = b * exposure - offset;
    const peak = Math.max(r, g, b);
    if (peak >= 0.76) {
      const held = 1 - 0.0576 / (peak - 0.52);
      const kept = 1 / (0.15 * (peak - held) + 1);
      r = held + (r * (held / peak) - held) * kept;
      g = held + (g * (held / peak) - held) * kept;
      b = held + (b * (held / peak) - held) * kept;
    }
  }
  out[0] = encode(r);
  out[1] = encode(g);
  out[2] = encode(b);
  return out;
}

function dot(row: readonly number[], x: number, y: number, z: number): number {
  return (row[0] as number) * x + (row[1] as number) * y + (row[2] as number) * z;
}

/** The RRT and ODT fit, `rrtAndOdtFit` in the shader. */
function fit(v: number): number {
  return (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.432951) + 0.238081);
}

/** AgX's display value as light. */
function opened(v: number): number {
  return Math.max(v, 0) ** 2.2;
}

/** AgX's sigmoid over the stops its curve spans: the sixth-degree fit in `agxCurve`. */
function sigmoid(v: number): number {
  const x = clamp01((Math.log2(Math.max(v, 1e-10)) + 12.47393) / 16.499999);
  const x2 = x * x;
  const x4 = x2 * x2;
  return (
    15.5 * x4 * x2 -
    40.14 * x4 * x +
    31.96 * x4 -
    6.868 * x2 * x +
    0.4298 * x2 +
    0.1191 * x -
    0.00232
  );
}

/** Linear to sRGB, the piecewise form the shader uses. */
function encode(c: number): number {
  return c <= 0.0031308 ? c * 12.92 : 1.055 * Math.max(c, 0) ** (1 / 2.4) - 0.055;
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}
