/**
 * Hulls floating in a body of water, whose insides its surface is not drawn in.
 *
 * A hull is watertight: the floor of a boat is below the sea outside it, and nothing comes in. A water surface drawn as one
 * sheet does not know that, so it is drawn straight across a boat's inside, over the floor, the seats and whoever sits on
 * them, and a boat could only be made to look dry by floating it a third of its depth too high. So each hull is given to the
 * water as where it is, which way it points and how long and broad it is, and the water leaves out every point inside its
 * outline.
 *
 * The outline is a hull's at its gunwale, which this module defines once for whatever builds a hull and for the shader that
 * leaves it dry: full from a little abaft amidships, narrowing to three quarters at a square stern and to nothing at the bow.
 * What it gives up: a wave over the gunwale does not come in either, and a boat turned over is not dry inside, which its
 * caller says by not giving it.
 */

/** How wide a hull's stern is, as a part of its widest breadth. */
export const HULL_STERN = 0.75;
/** Where along it a hull is widest, from -1 at the stern to 1 at the bow: a little aft of its middle. */
export const HULL_WIDEST = -0.15;
/** How sharply a hull narrows from its widest to its bow: the power its breadth falls away by. */
export const HULL_BOW = 2.4;

/** Half a hull's breadth at a place along it, s from -1 at the stern to 1 at the bow, as a part of half its beam. */
export function hullBreadth(s: number): number {
  if (s <= HULL_WIDEST) return 1 - (1 - HULL_STERN) * ((HULL_WIDEST - s) / (1 + HULL_WIDEST)) ** 2;
  return Math.max(0, 1 - ((s - HULL_WIDEST) / (1 - HULL_WIDEST)) ** HULL_BOW);
}

/** How many hulls a body of water keeps dry at once: those nearest the eye, as a caller chooses them. */
export const MAX_DRY_HULLS = 8;

/** Hulls to keep dry, written in place every frame: two vec4 each, as the shader reads them. */
export interface DryHulls {
  count: number;
  /** x and z of its middle, and its heading as a unit x and z. */
  readonly places: Float32Array;
  /** Half its length and half its beam; the rest unused. */
  readonly sizes: Float32Array;
}

/** No hulls yet, with room for the most a body of water keeps dry. */
export function createDryHulls(): DryHulls {
  return {
    count: 0,
    places: new Float32Array(MAX_DRY_HULLS * 4),
    sizes: new Float32Array(MAX_DRY_HULLS * 4),
  };
}

/** A number as GLSL writes a float, never without its point. */
const float = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(n));

/** The fragment stage's half: the hulls, and whether a point of the surface is inside one. */
export const DRY_HULLS_GLSL = `
#define MAX_DRY_HULLS ${MAX_DRY_HULLS}
uniform int uDryCount;
uniform vec4 uDryPlace[MAX_DRY_HULLS];
uniform vec4 uDrySize[MAX_DRY_HULLS];

float hullBreadth(float s) {
  if (s <= ${float(HULL_WIDEST)}) {
    float t = (${float(HULL_WIDEST)} - s) / ${float(1 + HULL_WIDEST)};
    return 1.0 - ${float(1 - HULL_STERN)} * t * t;
  }
  return max(0.0, 1.0 - pow(max((s - ${float(HULL_WIDEST)}) / ${float(1 - HULL_WIDEST)}, 0.0), ${float(HULL_BOW)}));
}

bool insideDryHull(vec2 p) {
  for (int i = 0; i < MAX_DRY_HULLS; i++) {
    if (i >= uDryCount) break;
    vec2 d = p - uDryPlace[i].xy;
    vec2 ahead = uDryPlace[i].zw;
    float s = dot(d, ahead) / uDrySize[i].x;
    float across = abs(d.x * ahead.y - d.y * ahead.x);
    if (abs(s) < 1.0 && across < uDrySize[i].y * hullBreadth(s)) return true;
  }
  return false;
}

/*
 * How a face at p, over the water or near it, has to do with the hulls: 0 with none of them, 1 for the outside of one or
 * something just beside it, which rises and falls as the hull does, and 2 for what is dry: a hull's planks from within, its
 * floor, and whatever is aboard. A hull widens as it rises, so its planks over the water are outside its outline at the water,
 * and what tells their two sides apart is that the outside faces away from the hull's middle and is seen from out there:
 * \`towards\` is the way to the eye.
 */
int besideDryHull(vec2 p, vec3 face, vec2 towards) {
  if (insideDryHull(p)) return 2;
  int by = 0;
  for (int i = 0; i < MAX_DRY_HULLS; i++) {
    if (i >= uDryCount) break;
    vec2 d = p - uDryPlace[i].xy;
    vec2 ahead = uDryPlace[i].zw;
    vec2 size = uDrySize[i].xy;
    vec2 over = vec2(dot(d, ahead), d.x * ahead.y - d.y * ahead.x) / size;
    if (dot(over, over) > 2.6) continue;
    vec2 outward = over / size;
    float faces = dot(face.xz, ahead) * outward.x + (face.x * ahead.y - face.z * ahead.x) * outward.y;
    float seen = dot(towards, ahead) * outward.x + (towards.x * ahead.y - towards.y * ahead.x) * outward.y;
    if (face.y > 0.6 || faces < 0.15 * length(outward) || seen < 0.0) return 2;
    by = 1;
  }
  return by;
}
`;
