/**
 * A flat mirror's picture in a surface: `SurfaceMaterial.mirror`, packed into `uMirror` by
 * `surfaceMirror.ts`, where what it is for and what it gives up is said.
 *
 * **Where a pixel reads the picture is where the pixel is.** The mirror was drawn by the frame's camera
 * standing on the other side of the plane, so a point on that plane is at the same place in both, with
 * left and right changed over. That is two numbers rather than a matrix, which is four of the vectors
 * a phone's WebGL2 has none to spare of.
 *
 * **The surface bends it and blurs it.** A normal turned from the plane moves the read by where the
 * reflected line would land on something a metre off, and roughness spreads the read as wide as its
 * lobe is at that distance: coarser levels of the picture's chain, four of them along the plane's
 * own normal, since a rough floor draws a lamp out towards whoever looks at it and not sideways.
 *
 * **It stands where the environment does**: it replaces the probe's answer by its share, and is
 * weighed by the split sum at the surface's roughness and angle, so a floor shows four hundredths of
 * a room from above and most of it from the side.
 *
 * Read by `textureLod` alone, as everything in the refraction's slot is, so a branch on a pixel's own
 * share needs no uniform control flow: AGENTS.md 2026-08-07.
 *
 * **A lit switch, `SURFACE_MIRROR`**, off until a material first shows one, declared after
 * `SURFACE_RELIEF` so each switch before it keeps its id. Compiled out, its two vectors are not
 * declared and its calls are constants.
 */
import { LIGHT_MOST } from '../heldLight.ts';
import { MIRROR_DISTANCE, MIRROR_LENS } from '../../surfaceMirror.ts';

export function planarMirrorGlsl(on: boolean): string {
  if (!on) {
    return /* glsl */ `
const bool SURFACE_MIRROR = false;  // wgsl:override
bool mirrored() { return false; }
vec4 mirrorSeen(vec3 n, float roughness) { return vec4(0.0); }
float mirrorOver(inout vec3 environment, inout float weight, vec3 n, float ndv, float roughness, float metal) { return 0.0; }
`;
  }
  return /* glsl */ `
/* Whether this program shows mirrors. Off but where a material has one: planarMirror.ts. */
const bool SURFACE_MIRROR = true;  // wgsl:override
/*
 * The plane, its normal on the side it was looked at from (x y z) and its offset (w); then one over
 * the frame's size in pixels, below zero where the picture runs the other way (x y), how much of it
 * is shown, 0 for none (z), and how far off the plane a point may be (w).
 */
uniform vec4 uMirror[2]; // wgsl:material

/* Not where this draw refracts or is glass, which reads the frame's copy in the same slot. */
bool mirrored() {
  if (SURFACE_MIRROR) return uMirror[1].z > 0.0 && uSeeThrough.x <= 0.0 && uSeeThrough.z <= 0.0;
  return false;
}

/* The picture at this pixel for a surface facing \`n\`, and how much of it is to be had. */
vec4 mirrorSeen(vec3 n, float roughness) {
  if (mirrored()) {
    vec3 plane = uMirror[0].xyz;
    float reach = uMirror[1].w;
    float off = abs(dot(plane, vWorldPos) + uMirror[0].w);
    float level = dot(n, plane);
    float share = uMirror[1].z * (1.0 - smoothstep(0.5 * reach, reach, off)) * smoothstep(0.55, 0.9, level);
    if (share <= 0.0) return vec4(0.0);
    vec3 toEye = uCameraPos - vWorldPos;
    float dist = length(toEye);
    toEye /= max(dist, 1e-4);
    /* What a thing this far past the surface is scaled by on the way to the picture. */
    float lens = ${MIRROR_LENS.toFixed(2)} * ${MIRROR_DISTANCE.toFixed(1)} / (dist + ${MIRROR_DISTANCE.toFixed(1)});
    vec2 at = gl_FragCoord.xy * uMirror[1].xy + step(uMirror[1].xy, vec2(0.0));
    vec3 tilt = n - plane * level;
    vec3 moved = mat3(uView) * (tilt * dot(toEye, plane) - plane * dot(toEye, tilt));
    vec2 size = vec2(textureSize(uRefractScene, 0));
    vec2 square = vec2(size.y / size.x, 1.0);
    at -= moved.xy * square * (2.0 * lens);
    /* The lobe's half width there, in texels: a GGX lobe at roughness r is about r squared across. */
    float wide = roughness * roughness * lens * size.y;
    float lod = log2(max(wide * 1.5, 1.0));
    if (lod <= 0.0) {
      return vec4(heldLight(textureLod(uRefractScene, clamp(at, 0.0, 1.0), 0.0).rgb, ${LIGHT_MOST.toFixed(1)}), share);
    }
    /* Drawn out along the plane's normal on screen, as far as the angle draws it, four times at most. */
    vec2 along = (mat3(uView) * plane).xy;
    along = length(along) > 1e-3 ? normalize(along) : vec2(0.0, 1.0);
    vec2 reachOut = along * square * (wide * min(1.0 / max(dot(toEye, plane), 1e-3), 4.0) / size.y);
    vec3 sum = textureLod(uRefractScene, clamp(at - 1.2 * reachOut, 0.0, 1.0), lod).rgb * 0.18;
    sum += textureLod(uRefractScene, clamp(at - 0.4 * reachOut, 0.0, 1.0), lod).rgb * 0.32;
    sum += textureLod(uRefractScene, clamp(at + 0.4 * reachOut, 0.0, 1.0), lod).rgb * 0.32;
    sum += textureLod(uRefractScene, clamp(at + 1.2 * reachOut, 0.0, 1.0), lod).rgb * 0.18;
    return vec4(heldLight(sum, ${LIGHT_MOST.toFixed(1)}), share);
  }
  return vec4(0.0);
}

/*
 * The mirror in place of the environment, by its share, and its weight in place of the blend's: what
 * the split sum returns of a reflection at this angle and roughness, whatever reflectivity the pass
 * asked for, since a material that names a mirror has said it reflects. Answers the share.
 */
float mirrorOver(inout vec3 environment, inout float weight, vec3 n, float ndv, float roughness, float metal) {
  vec4 seen = mirrorSeen(n, roughness);
  float whole = clamp(envSpecularEnergy(mix(0.04, 1.0, metal), envBrdfApprox(ndv, roughness)), 0.0, 1.0);
  environment = mix(environment, seen.rgb, seen.a);
  weight = mix(weight, whole, seen.a);
  return seen.a;
}
`;
}
