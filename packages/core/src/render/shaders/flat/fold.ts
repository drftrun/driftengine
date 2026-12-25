/**
 * A surface that is seen from both sides, or has a sheen: which side of it is seen, and which way it faces there.
 *
 * A smooth normal is the mean of what is round a point. Round the edge of a bend it leans away from the eye on the side that is seen, and in a fold it is the
 * mean of both sides and lies along the cloth: it says neither which side the eye is on nor how the light meets it. The triangle does. How its
 * place goes across the screen gives its flat side, and the normal says whether that is its front.
 *
 * **Of a surface whose normal does not turn, nothing is asked of the triangle.** A leaf card may have all of its normals pointing up, and by
 * its triangle one that leans a little forward would be lit from below. What it gives up is cloth that has turned over inside itself, where the normals round a
 * point are of both sides at once and there is no saying which is seen.
 */

/** From how fast a normal turns the triangle is asked, in radians a metre: more than round a barrel of a metre across. */
const FOLDS = 2;
/** How far up from the side that is seen a normal stands at the least, as a cosine. */
const UP = 0.25;

export const FOLD_GLSL = `
/** The flat side of the triangle that the eye is on, where the surface bends, and nothing where it does not. Asked where control flow is uniform. */
vec3 seenSide(vec3 eyeward) {
  vec3 flatSide = cross(dFdx(vWorldPos), dFdy(vWorldPos));
  float turns = length(fwidth(vNormal));
  float far = length(fwidth(vWorldPos));
  float size = length(flatSide);
  if (turns < ${FOLDS.toFixed(1)} * far || size < 1e-20) return vec3(0.0);
  return flatSide * (sign(dot(flatSide, eyeward)) / size);
}

/** A normal that stands up from the side that is seen by at least so much. */
vec3 leantUp(vec3 n, vec3 side) {
  if (side == vec3(0.0)) return n;
  return normalize(n + side * max(${UP.toFixed(2)} - dot(n, side), 0.0));
}
`;
