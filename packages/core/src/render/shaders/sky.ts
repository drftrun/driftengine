import { glslFarDepth } from '../depthConvention.ts';
import { FOG_GLSL } from './fog.ts';
import { OUTPUT_TRANSFORM_GLSL } from './outputTransform.ts';
import { SKY_NIGHT_GLSL, SKY_WATER_GLSL } from './sky/night.ts';
/**
 * Procedural gradient sky drawn as a single attribute-less fullscreen triangle.
 * Ray direction is reconstructed per-fragment from the inverse view-projection,
 * so the sky is correct under any camera. Drawn last at the far plane, so early-z wins —
 * and the far plane is 0 under reversed depth and 1 otherwise, which is why the value is
 * interpolated rather than written. A sky that says 1.0 in a reversed engine is drawn at the
 * *near* plane and covers the world; measured, that was 743,669 changed pixels of 921,600.
 */
/**
 * The source, as a function of which way depth actually runs.
 *
 * **Because on WebGL2 that is a runtime fact and this file is imported once.** Reversed depth there
 * needs `EXT_clip_control`; a context that is not granted it runs conventional depth, and the
 * renderer has a `reversedDepth` field saying so precisely because the two can disagree. This
 * template used to bake `glslFarDepth()` at import, which reads the compile-time `REVERSED_DEPTH` —
 * so on such a context the sky was written at `0.0` while the depth test ran conventionally, where
 * `0.0` is the middle of the range rather than the far plane. The sky then beat everything in the
 * far half of the scene.
 *
 * **Reported from Firefox on Linux, which exposes no `EXT_clip_control`**: the voxel sandbox drew
 * only sky, the gilded chamber a single orange frame, and a consumer's world one flat colour with
 * its interface still on top. Three symptoms, one cause, and the docstring above already named the
 * mechanism in the other direction.
 */
function skySource(farDepth: string): string {
  return `#version 300 es
const vec2 POS[3] = vec2[3](vec2(-1., -1.), vec2(3., -1.), vec2(-1., 3.));

out vec2 vNdc;

void main() {
  vNdc = POS[gl_VertexID];
  /* The far plane, whichever way depth runs: see glslFarDepth. */
  gl_Position = vec4(vNdc, ${farDepth}, 1.0);
}
`;
}

/**
 * The engine's own convention, which is what WebGPU always gets and what the WGSL is generated
 * from. `scripts/wgsl.ts` reads this constant, so it stays a constant.
 */
export const SKY_VERT = skySource(glslFarDepth());

/**
 * The same shader for a context that may not have been granted reversed depth.
 *
 * WebGL2 compiles GLSL directly and is the only backend that can run either way, so it asks for
 * the one matching what it got. WebGPU never calls this: it uses the generated WGSL, where the far
 * plane is reversed by construction.
 */
export function skyVertFor(reversed: boolean): string {
  return reversed ? SKY_VERT : skySource('1.0');
}

export const SKY_FRAG = `#version 300 es
precision highp float;

in vec2 vNdc;

uniform mat4 uInvViewProj;
uniform vec3 uCameraPos;
uniform vec3 uTopColor;
uniform vec3 uHorizonColor;
uniform vec3 uDeepColor;
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform float uSunDiscExponent;
uniform vec3 uMoonDir;
uniform vec3 uMoonColor;
uniform float uMoonAngularRadius;
uniform float uMoonPhase;
uniform float uNightFactor;
/* How many stars, how bright, how wide and how much they twinkle; their clock and the Milky Way; and the turn of the sky. See stars.ts. */
uniform vec4 uStars;
uniform vec4 uStarSky;
uniform vec4 uStarTurn;
uniform vec2 uCloudOffset;
uniform float uCloudAmount;
${FOG_GLSL}
/** 1 where the surface is looked through from below as a window. */
uniform float uUnderwaterWindow;

out vec4 outColor;
${OUTPUT_TRANSFORM_GLSL}

${SKY_NIGHT_GLSL}${SKY_WATER_GLSL}
void main() {
  vec4 world = uInvViewProj * vec4(vNdc, 1.0, 1.0);
  vec3 look = normalize(world.xyz / world.w - uCameraPos);
  /* How much of the sky a pixel is: asked here, where every pixel asks. */
  float skyPixel = max(length(dFdx(look)), length(dFdy(look)));
  /* Through a surface overhead that is a window, the sky is where the water bends a look to. */
  vec3 dir = outOfWater(look);

  float t = dir.y;
  vec3 col = t >= 0.0
    ? mix(uHorizonColor, uTopColor, pow(min(t, 1.0), 0.55))
    : mix(uHorizonColor, uDeepColor, min(-t * 1.8, 1.0));

  // Celestial bodies belong to the sky, not to the void underneath. Seeing the
  // sun below the horizon made the world read as unbounded in every direction;
  // fading them out at the horizon leaves the deep reading as depth instead.
  float aboveHorizon = smoothstep(-0.04, 0.06, dir.y);

  /*
   * Sunset.
   *
   * Low sunlight crosses far more atmosphere than high sunlight, and that path
   * scatters the blue out of it — which is why the sun reddens as it drops and
   * why the glow around it spreads into a band rather than staying a disc. Both
   * effects peak right at the horizon and are gone within a few degrees of it,
   * so they are driven by the sun's own elevation rather than by the clock.
   *
   * TWO EDGES, BECAUSE A SUNSET ENDS. This shipped with only the upper one, so every
   * sun below the horizon read as maximum sunset and stayed there all the way to
   * straight down — and a sun direction of (0, -1, 0) is what a night world writes to
   * mean "there is no sun in this sky". A consumer measured the result on a black
   * sun: 87% more red in the sky than the same frame with the sun pointing up, a warm
   * band over a third of the picture in an arctic snowfield, and the world's own
   * blue-grey horizon arriving with its channel order reversed. Four night worlds were
   * not started over it, and this repository's own storm sea shipped it. The lower
   * edge is where astronomical twilight ends, near -0.31, so the term now fades out
   * over the same range the sky it models does.
   *
   * What it gives up: the glow is a function of the sun's elevation and nothing else,
   * so a caller cannot place one where its own sun is not. That is deliberate — a knob
   * here would let a world disagree with itself — but it is also what makes this wrong
   * for a body that is not our sun in our atmosphere. A world lit by something that
   * scatters differently needs its own term, not a wider edge here.
   *
   * Written ascending-and-inverted rather than as a descending smoothstep, whose
   * result GLSL ES leaves undefined when edge0 >= edge1. Every implementation seen so
   * far computes the ramp anybody would expect, which is why the descending form
   * survived this long, but the spec does not owe us that.
   */
  float sunset = (1.0 - smoothstep(-0.03, 0.30, uSunDir.y)) *
    smoothstep(-0.35, -0.05, uSunDir.y);
  vec3 ember = vec3(1.0, 0.36, 0.13);

  float s = max(dot(dir, uSunDir), 0.0);
  // The disc itself reddens; the last sliver above the horizon is nearly blood
  // orange, which is the moment the whole effect is remembered for.
  vec3 discColor = mix(uSunColor, uSunColor * ember, sunset * 0.85);
  col += discColor * (
    pow(s, uSunDiscExponent) * 1.2 +
    pow(s, max(uSunDiscExponent / 75.0, 1.0)) * 0.12
  ) * aboveHorizon;

  /*
   * The band. Brightest toward the sun's bearing and hugging the horizon,
   * falling off both with angle around the compass and with height — a sunset
   * is a direction, not a uniform warm wash, and washing the whole dome is what
   * makes a fake one look like a colour filter.
   */
  vec2 sunBearing = normalize(uSunDir.xz + vec2(1e-5));
  vec2 viewBearing = normalize(dir.xz + vec2(1e-5));
  float toward = max(dot(viewBearing, sunBearing), 0.0);
  /*
   * Measured from the horizon, and falling three times faster below it than above.
   *
   * This was abs(dir.y), which is symmetric, so the band was mirrored twenty-seven
   * degrees down into the deep — visible in any world whose ground does not cover
   * the lower half of the frame, and captured in the -Y face of every environment
   * probe, where it tinted reflections warm. Nothing in the sky mirrors a sunset
   * below the horizon; what is down there is ground, and the ground is drawn by
   * somebody else.
   *
   * Not gated by aboveHorizon like the sun disc and the moon are: that factor is
   * only 0.4 at a dir.y of zero, which is exactly where this term is brightest, so
   * multiplying by it would cut the band's core to a third and change every sunset
   * to fix a night. Falling faster below instead leaves everything at or above the
   * horizon bit-for-bit as it was, and the horizon line itself unbroken. What it
   * gives up: a camera under the world, or above a planet seen from outside its
   * atmosphere, sees the glow end sooner than the geometry does.
   */
  float fromHorizon = dir.y >= 0.0 ? dir.y : -dir.y * 3.0;
  float band = pow(1.0 - min(fromHorizon * 2.2, 1.0), 2.6);
  col += ember * sunset * band * (0.18 + 0.75 * pow(toward, 2.2));

  /*
   * Belt of Venus: the sky opposite a setting sun takes a cool pink-violet from
   * light already reddened on its way past. Subtle, but its absence is why an
   * artificial sunset feels like it is only happening on one side.
   */
  float away = max(-dot(viewBearing, sunBearing), 0.0);
  col += vec3(0.42, 0.28, 0.45) * sunset * band * away * 0.22;

  col += moonLight(dir, aboveHorizon);

  if (dir.y > 0.0) {
    col += starLight(dir, skyPixel);

    // Clouds: banded value noise on a layer above the camera, carried by the
    // world's wind — the same signal the smoke and the grass answer to, so the
    // largest moving thing in frame agrees with the smallest.
    // The floor on dir.y bounds the perspective stretch near the horizon.
    if (dir.y > 0.02 && uCloudAmount > 0.0) {
      vec3 cloudCol = mix(uHorizonColor, vec3(1.0), 0.45) * mix(1.0, 0.32, uNightFactor);
      col = mix(col, cloudCol, cloudCover(dir));
    }
  }

  col = underwater(col, look);

  /* Graded where nothing after this will grade it, as every pass is: its colours are the same
     light as the fog the world fades into. 0 in a probe's face, whose cube stores radiance. */
  outColor = vec4(applyOutputTransform(col), 1.0);
}
`;
