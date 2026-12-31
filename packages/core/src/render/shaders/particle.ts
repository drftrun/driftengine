import { SUN_SHADE_GLSL } from './sunShade.ts';
import { FOG_GLSL } from './fog.ts';
import { OUTPUT_TRANSFORM_GLSL } from './outputTransform.ts';
import { glslIsFarDepth, glslSceneDepthToNdc } from '../depthConvention.ts';
import { LAMP_SLOTS_GLSL } from './lampSlots.ts';

/**
 * Particle materials: soft smoke, hot sparks, and unlit motes.
 *
 * One vertex program, three fragment programs, and the split is the same one the
 * plumes already make — `PLUME_VERT` places a volume and the fragment decides
 * whether it is fire or smoke. Here the vertex program places a particle as a
 * **camera-facing quad**, or as a world-fixed cross of two when a caller asks, and
 * the fragment decides whether it is a puff of grit, an ember, or an unlit point.
 *
 * **The cross was the only option and then the default, and is now neither.** The
 * argument for it is the one `plumeRenderer` records at length, and it is a real
 * one: a billboard has no parallax, so orbiting a plume shows the identical
 * silhouette from every angle and the whole effect swivels as a sheet, where two
 * fixed blades genuinely bring one broadside as the other goes edge-on. What that
 * argument leaves out is what the going-edge-on blade *draws*. It does not fade as
 * it turns; it compresses, and a sprite compressed into a one-pixel column spends
 * its entire brightness in that column. On smoke it hides inside the noise. On an
 * additive spark it is a bright straight line through the middle of every particle,
 * which is how it was finally caught. `uCameraFacing` carries the full account and
 * the terms of the trade for anyone who wants the blades back.
 *
 * **These replace drawing particles through the foliage shader**, which is what
 * every effect built on `ParticlePool` used to do. Grass is opaque, lit
 * two-sided, and has no opacity channel — so a grain of smoke was a solid cube
 * lit like a leaf, and its "fade" was its colour being driven to black — which reads
 * as squared-off smoke that never had a shader of its own, against fire that did.
 * This is that missing quality: a soft body eroded by
 * the same value noise, an honest alpha, and real lighting.
 */

/**
 * Shared noise. Value noise, two octaves, exactly the construction `SMOKE_FRAG`
 * uses — a particle and a plume standing in the same scene must not be eroded by
 * different mathematics, or the small effect reads as a different material from
 * the large one it is supposed to be a wisp of.
 */
const PARTICLE_NOISE = `
float hash21(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float valueNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float billow(vec2 p, float t, int octaves) {
  float v = valueNoise(p * 2.4 + vec2(0.0, -t * 0.5)) * 0.62;
  if (octaves == 1) return v / 0.62;
  v += valueNoise(p * 5.1 + vec2(t * 0.15, -t * 0.8)) * 0.38;
  return v / 1.0;
}
`;

/**
 * What keeps a flat card from looking like one, for the materials that ask: a sprite and a puff of smoke.
 *
 * **Two fades, each 0 for off.** A soft edge where the card meets the scene, by how far in front of the opaque depth it is
 * over `uFade.x` metres — the hard line it draws where it cuts a floor or a leg — and a fade over `uFade.y` metres in front
 * of the eye, so a card the camera passes through does not fill the screen and vanish. The first reads a copy of the
 * frame's depth, which is `uFade.z` at 1; where no copy can be had it is 0 and the edge stays hard.
 *
 * **What it gives up:** the fade is measured along the view, so a card a little in front of a wall it never touches is
 * fainter for it as well. That is right for a puff, which has a thickness its card does not, and it is why the distance is
 * the caller's to say.
 */
const PARTICLE_FADES = `
/** The frame's opaque depth, copied, for the soft edge. highp for the reason depth always is. */
uniform highp sampler2D uDepth;
/** The soft edge's distance, the eye fade's, and whether the depth copy is there to read. */
uniform vec4 uFade;
/** A depth sample to view-space metres, as the skin blur takes it. */
uniform vec4 uDepthToViewZ;
/** The target's size in pixels, so a fragment finds its own texel of the depth copy. */
uniform vec2 uViewport;

float viewZ(float depth) {
  float ndc = ${glslSceneDepthToNdc('depth')};
  return (uDepthToViewZ.x * ndc + uDepthToViewZ.y) / (uDepthToViewZ.z * ndc + uDepthToViewZ.w);
}

/** Both fades for a fragment this deep, the soft one over \`over\` metres. */
float cardFade(float viewDepth, float over) {
  float fade = 1.0;
  if (uFade.z > 0.5 && over > 0.0) {
    float depth = textureLod(uDepth, gl_FragCoord.xy / uViewport, 0.0).r;
    if (!(${glslIsFarDepth('depth')})) {
      fade = clamp((abs(viewZ(depth)) - viewDepth) / over, 0.0, 1.0);
    }
  }
  if (uFade.y > 0.0) fade *= clamp(viewDepth / uFade.y, 0.0, 1.0);
  return fade;
}
`;

/**
 * How much of what is behind it a particle hides, beside what it adds: \`particleCover.ts\`.
 *
 * **The blend decides who multiplies by the opacity.** Two blends multiply by the alpha a stage writes, so the colour goes out
 * whole; \`'premultiplied'\` adds what it is handed, so the stage multiplies first and writes what it hides in the alpha's place.
 */
const PARTICLE_COVER = `
/** The share of its opacity it hides by at birth, how far that goes by death, 1 premultiplied, 1 for an image stored so. */
uniform vec4 uCover;

/** The share at this age, or the particle's own. Exactly 1 for the two blends that have none. */
float coverShare(float age) {
  if (uCover.z > 0.5 && vOwnCover > 0.5) return clamp(vOwnCover - 1.0, 0.0, 1.0);
  return uCover.x + uCover.y * clamp(age, 0.0, 1.0);
}

/**
 * \`throughMedium\` for something that hides \`cover\` of what is behind it. The haze between is light, and what is hidden behind
 * a card has its own haze hidden with it, so that much is given back and no more: all of it is a surface in the fog, and none is
 * a light that only fades.
 */
vec3 throughMediumBy(vec3 light, float cover, float dist, float pointY, vec3 toPoint) {
  return mix(light * waterTakes(dist, pointY), mediumColorAt(toPoint.y) * cover, mediumFog(dist, pointY)) +
    mediumGlow(dist, pointY, toPoint) * cover;
}

/** A colour at an opacity, as the batch's blend wants it. */
vec4 laid(vec3 color, float alpha, float cover) {
  if (uCover.z > 0.5) return vec4(color * alpha, alpha * cover);
  return vec4(color, alpha);
}

/**
 * Light that is multiplied already, graded where this pass grades itself. A curve is not a multiply, so the two halves are
 * graded as what they are: what covers as the colour it is where nothing shows through, thinned after, as an alpha blend does;
 * and what shines past that by itself, as an additive one does. With nothing to grade it is the light, to the bit.
 */
vec3 gradedLight(vec3 light, float hidden) {
  if (uOutputTransform == 0) return applyOutputTransform(light);
  vec3 past = max(light - vec3(hidden), 0.0) * (1.0 - hidden);
  vec3 covers = (light - past) / max(hidden, 1e-4);
  return applyOutputTransform(covers) * hidden + applyOutputTransform(past);
}
`;

export const PARTICLE_VERT = `#version 300 es
/** Per-vertex: the quad corner, and which blade of the cross it belongs to. */
layout(location = 0) in vec2 aCorner;
layout(location = 1) in float aBlade;
/** Per-instance. */
layout(location = 2) in vec3 aPos;
layout(location = 3) in float aSize;
layout(location = 4) in float aSpin;
layout(location = 5) in vec3 aColor;
/** Opacity, age as a share of life, and this particle's own seed. */
layout(location = 6) in float aAlpha;
layout(location = 7) in float aAge;
layout(location = 8) in float aSeed;
layout(location = 9) in vec3 aVelocity;
/**
 * A sprite's flipbook frame and its half-height: \`ParticleInstances.frames\` and \`heights\`. The
 * procedural materials read neither, and a height of 0 is a square, its height its width. Then the cover of its own, one
 * above the share, and 0 for the batch's: \`particleCover.ts\`.
 */
layout(location = 10) in vec3 aSprite;

uniform mat4 uViewProj;
uniform vec3 uCameraPos;
/**
 * How far a particle is stretched along its own motion, in seconds of travel.
 *
 * Zero for smoke, which has no direction worth seeing. A spark is the opposite
 * case: an ember crossing a metre in a frame drawn as a round dot reads as a
 * floating pixel, and the same ember drawn as a short streak along its velocity
 * reads as a thrown spark. The eye gets its motion cue from the shape.
 */
uniform float uStretchSec;
/**
 * 1 to turn a single quad to face the camera, 0 to draw the world-fixed cross.
 *
 * **Camera-facing is the default, and the cross is the option.** It was the other way
 * round until a caller drew an additive glow with a camera looking down -Z and got a
 * bright straight line through the middle of every sprite. The cross is two blades at
 * right angles in *world* space: blade 0 spans X, blade 1 spans Z. Look down either
 * axis and that blade is edge-on, and a disc squeezed into a one-pixel column does not
 * lose the energy it was drawn with — it puts all of it in that column. Alpha-blended
 * smoke half hides it behind its own noise. Additive has nothing to hide it with.
 *
 * Fading a blade out as it turns edge-on fixes that one case and not the matching one:
 * both blades contain world Y, so a camera looking straight down sees *both* edge-on
 * and the puff is a plus sign of two lines, or nothing at all once they are faded. A
 * camera-facing quad has no angle at which it thins, which is why it is what particle
 * systems generally draw.
 *
 * The cross is still worth keeping. Two blades give real parallax when a camera moves
 * through a puff, and that is a volume cue a single quad cannot fake — worth having in
 * a ground-level world whose camera never looks far off the horizontal, where the
 * edge-on blade stays a thin sliver inside soft smoke rather than a line across a
 * spark. It also costs a brightness that swings with the view: a cross covers one
 * sprite of area seen down an axis and about 1.4 seen from the diagonal, so a puff
 * quietly pulses as the camera orbits it. A camera-facing quad covers the same area
 * from everywhere.
 */
uniform float uCameraFacing;
/** How far each particle is moved toward the eye, in metres: \`ParticleBatchOptions.cameraOffset\`. */
uniform float uCameraOffset;

out vec2 vUv;
out vec3 vColor;
out float vAlpha;
out float vAge;
out float vSeed;
/** The cover of its own, as it is given. */
out float vOwnCover;
out vec3 vWorldPos;
out vec3 vNormal;
/** The flipbook frame, for the sprite material; and the depth from the eye, for its fades. */
out float vFrame;
out float vViewDepth;
/** Half its width in metres: a puff fades where it meets something over no more than that. */
out float vHalfWidth;
/** How much of the sun gets to this corner, for what is lit by it. */
out float vSun;
${SUN_SHADE_GLSL}

void main() {
  float s = sin(aSpin);
  float c = cos(aSpin);
  // Roll within the blade's own plane, so the two blades never look like one
  // rigid object turning.
  vec2 rolled = vec2(aCorner.x * c - aCorner.y * s, aCorner.x * s + aCorner.y * c);

  /*
   * The plane the corners are laid out in, built from the particle's centre rather than
   * from the corner being transformed, so all four corners of a quad share one basis and
   * the quad stays planar and rectangular.
   */
  vec3 across;
  vec3 up;
  float bladeGain;
  /*
   * **Along its travel**, \`facing: 'velocity'\` (2): the quad's up is the velocity seen across
   * the view, so a streak of light or a stretched spark lies along its motion and still faces the
   * eye. A particle at rest has no such direction and faces the camera as the default does.
   */
  vec3 viewer = normalize(uCameraPos - aPos);
  vec3 alongView = aVelocity - viewer * dot(aVelocity, viewer);
  if (uCameraFacing > 1.5 && dot(alongView, alongView) > 1e-10) {
    up = normalize(alongView);
    across = cross(up, viewer);
    bladeGain = aBlade < 0.5 ? 1.0 : 0.0;
  } else if (uCameraFacing > 0.5) {
    vec3 toCamera = normalize(uCameraPos - aPos);
    /* Any reference not parallel to the view. World up serves everywhere except looking
       straight up or down it, where the two are the same line and the cross product
       vanishes; +Z takes over there. */
    vec3 reference = abs(toCamera.y) > 0.999 ? vec3(0.0, 0.0, 1.0) : vec3(0.0, 1.0, 0.0);
    across = normalize(cross(reference, toCamera));
    up = cross(toCamera, across);
    /*
     * One quad, not two. Both blades face the camera here, so they would land on exactly
     * the same pixels and the second would be nothing but the first drawn again: double
     * the fill for double the brightness no caller asked for. Collapsing it to zero area
     * costs nothing — the rasteriser drops a degenerate triangle before it shades — and
     * leaves the vertex and index buffers the shape both backends already build, so a
     * batch picks its facing without either one rebuilding its geometry.
     */
    bladeGain = aBlade < 0.5 ? 1.0 : 0.0;
  } else {
    across = aBlade < 0.5 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 0.0, 1.0);
    up = vec3(0.0, 1.0, 0.0);
    bladeGain = 1.0;
  }
  vec3 offset = (across * rolled.x + up * rolled.y) * aSize;
  /*
   * **A sprite of two sizes** — a half-width and a half-height — rolls as a rectangle: the corner
   * is scaled first and turned after. Only where a height was given, so a square particle keeps
   * the arithmetic it always had to the bit.
   */
  if (aSprite.y > 0.0) {
    vec2 extent = vec2(aCorner.x * aSize, aCorner.y * aSprite.y);
    vec2 turned = vec2(extent.x * c - extent.y * s, extent.x * s + extent.y * c);
    offset = across * turned.x + up * turned.y;
  }

  /*
   * Stretched along travel. Applied as an extra displacement on the component of
   * the corner that already points along the motion, so a stationary particle is
   * untouched and a fast one lengthens without also getting fatter.
   */
  if (uStretchSec > 0.0) {
    vec3 travel = aVelocity * uStretchSec;
    float along = dot(normalize(offset + vec3(1e-6)), normalize(travel + vec3(1e-6)));
    offset += travel * along * 0.5;
  }

  /* bladeGain applied here, after the stretch rather than before it, so a dropped blade
     is degenerate whatever the stretch added: all four of its corners land on aPos. */
  vec3 world = aPos + offset * bladeGain;
  /* Toward the eye, so a sprite set into a surface is drawn in front of it. 0 moves nothing. */
  world += viewer * uCameraOffset * bladeGain;
  vUv = aCorner;
  vFrame = aSprite.x;
  vHalfWidth = aSize;
  vColor = aColor;
  vAlpha = aAlpha;
  vAge = aAge;
  vOwnCover = aSprite.z;
  vSeed = aSeed;
  vWorldPos = world;
  vSun = sunShade(world);
  /*
   * The blade's own facing, flipped toward the viewer. A cross has no meaningful
   * outward normal, and a puff of smoke is not a surface — but it does have to be
   * *lit*, and a normal facing the camera is the standard, honest cheat for a
   * volume approximated by cards: it makes the puff read as a lump catching light
   * from wherever the light is, rather than as a flat panel that goes black at
   * some angles.
   */
  vec3 face = cross(across, up);
  vec3 toEye = normalize(uCameraPos - world);
  vNormal = dot(face, toEye) < 0.0 ? -face : face;

  gl_Position = uViewProj * vec4(world, 1.0);
  /* A perspective projection's w is the depth from the eye, which is what the fades measure. */
  vViewDepth = gl_Position.w;
}
`;

/**
 * Smoke, grit and dust: a soft body eroded by noise, alpha blended, and lit.
 *
 * Lit by the sun, the ambient *and* the nearby point lights, which is the half
 * the foliage path could never do. A drift at night beside a brazier threw grey
 * grit whatever the brazier was doing, because grass has no point-light term —
 * and unlit smoke in a world lit by fires is the tell that gives an effect away
 * fastest. A puff catching a flame's colour is most of what makes it belong.
 *
 * **And soft where it meets something**, where the batch asks (`PARTICLE_FADES`): a puff let off at somebody's feet had a
 * flat bottom along the floor and a straight line down each leg. Over no more than half its own width, because dust begins
 * small and on the ground, and a distance made for the cloud it grows into would leave nothing of it there.
 */
const SIDES_OF_AMBIENT = `
/** The ambient from x and against it, from y and z alike: see \`sidesOfAmbient\`. */
uniform vec4 uSides[6];
`;
/** What a face that looks this way has of them, each by how far it looks there. All of them alike is that, whichever way it looks. */
const AMBIENT_TOWARD = `
vec3 ambientToward(vec3 n) {
  vec3 share = n * n;
  return share.x * (n.x >= 0.0 ? uSides[0].rgb : uSides[1].rgb)
    + share.y * (n.y >= 0.0 ? uSides[2].rgb : uSides[3].rgb)
    + share.z * (n.z >= 0.0 ? uSides[4].rgb : uSides[5].rgb);
}
`;

/** How the `smoke` material is coloured, for a pass of your own that is to look like it. */
export const PARTICLE_SMOKE_FRAG = `#version 300 es
precision highp float;

/* Every output of the vertex stage, in its order, read or not: see the sprite's. */
in vec2 vUv;
in vec3 vColor;
in float vAlpha;
in float vAge;
in float vSeed;
in float vOwnCover;
in vec3 vWorldPos;
in vec3 vNormal;
in float vFrame;
in float vViewDepth;
in float vHalfWidth;
in float vSun;

uniform float uTime;
uniform vec3 uDirectionalDir;
uniform vec3 uDirectionalColor;
${SIDES_OF_AMBIENT}uniform vec3 uCameraPos;
uniform int uNoiseOctaves;
/** How strongly the noise eats into the puff. 0 is a plain soft ball. */
uniform float uErosion;
${PARTICLE_FADES}
${LAMP_SLOTS_GLSL}

${FOG_GLSL}
${PARTICLE_NOISE}${AMBIENT_TOWARD}

out vec4 outColor;
${OUTPUT_TRANSFORM_GLSL}${PARTICLE_COVER}

void main() {
  /*
   * A round, soft body first. 'smoothstep' rather than a hard disc: the edge is
   * the entire difference between a puff and a sprite, and a cut-off circle reads
   * as a decal however good the noise inside it is.
   */
  float r = length(vUv);
  float body = 1.0 - smoothstep(0.35, 1.0, r);
  if (body <= 0.0) discard;

  /*
   * Then eaten into by noise that drifts and coarsens as the puff ages, so it
   * dissipates by *breaking up* rather than by uniformly thinning. Uniform
   * thinning is what a fading sprite does, and it is what the old cube did.
   */
  float t = uTime * 0.55 + vSeed * 7.31;
  float n = billow(vUv * (0.9 + vAge * 1.4) + vec2(vSeed * 3.7, 0.0), t, uNoiseOctaves);
  float erode = mix(1.0, n, uErosion * (0.35 + vAge * 0.65));
  float mask = clamp(body * erode, 0.0, 1.0);
  // Feather the last of it out rather than letting a noise threshold flicker.
  mask *= smoothstep(0.0, 0.25, mask);
  mask *= cardFade(vViewDepth, min(uFade.x, vHalfWidth));
  if (mask <= 0.002) discard;

  vec3 n3 = normalize(vNormal);
  /*
   * Wrapped diffuse. Smoke transmits as well as reflects, so the terminator on a
   * puff sits well past 90° — a hard 'max(dot, 0)' gives a lump with a black side,
   * which is exactly the "coloured box" failure the fidelity rules name.
   */
  float ndl = dot(n3, uDirectionalDir) * 0.5 + 0.5;
  vec3 lit = ambientToward(n3) + uDirectionalColor * (ndl * vSun);

  /*
   * Each lamp as it lights the ground beside the puff: its own exponent or the world's falloff, and its cone. A spot lit
   * smoke all the way round until this read it, and a world of inverse-square lamps lit its smoke by another curve.
   */
  for (int i = 0; i < MAX_LIGHTS; i++) {
    if (i >= uLightCount) break;
    vec3 toward;
    float reach = lampReach(i, vWorldPos, true, toward);
    if (reach <= 0.0) continue;
    float wrapped = dot(n3, toward) * 0.5 + 0.5;
    lit += uLightColor[i] * reach * wrapped;
  }

  vec3 shaded = vColor * lit;
  float dist = distance(vWorldPos, uCameraPos);
  float cover = coverShare(vAge);
  vec3 seen = throughMediumBy(shaded, cover, dist, vWorldPos.y, normalize(vWorldPos - uCameraPos));
  outColor = laid(applyOutputTransform(seen), mask * vAlpha, cover);
}
`;

/**
 * Sparks and embers: additive, hot in the middle, and stretched along travel.
 *
 * No lighting at all, deliberately — a spark *is* a light source, and shading it
 * is what turned the first version into a grey cube at night. The core is allowed
 * past white so it reads as incandescent rather than as a pale dot.
 */
export const PARTICLE_SPARK_FRAG = `#version 300 es
precision highp float;

in vec2 vUv;
in vec3 vColor;
in float vAlpha;
in float vAge;
in float vSeed;
in float vOwnCover;
in vec3 vWorldPos;
in vec3 vNormal;

uniform float uTime;
uniform vec3 uCameraPos;
/** How far past white the centre may go. */
uniform float uCoreGain;
${FOG_GLSL}
${PARTICLE_NOISE}

out vec4 outColor;
${OUTPUT_TRANSFORM_GLSL}${PARTICLE_COVER}

void main() {
  float r = length(vUv);
  if (r > 1.0) discard;

  /*
   * Two falloffs again — a tight core and a broad halo — because one gives either
   * a hard dot or a soft smudge. The halo is what makes a shower of embers read
   * as glowing air rather than as a scatter of points.
   */
  float core = pow(1.0 - clamp(r, 0.0, 1.0), 6.0);
  float halo = pow(1.0 - clamp(r, 0.0, 1.0), 1.6);

  /*
   * Embers flicker as they tumble and cool. Per-particle phase from the seed, so
   * a shower crackles instead of pulsing as one body.
   */
  float flick = 0.7 + 0.3 * valueNoise(vec2(uTime * 9.0 + vSeed * 13.0, vSeed));

  // Cooling: the last of a spark's life is dimmer as well as smaller.
  float cool = 1.0 - vAge * vAge;
  float energy = (halo * 0.55 + core * uCoreGain) * flick * cool * vAlpha;

  /*
   * **Premultiplied, the hot core hides and the halo only adds.** As much as the core shines, up to all of it, by what is left
   * of the ember: a cooling one lets the wall behind it back.
   */
  if (uCover.z > 0.5) {
    float hidden = clamp(core * uCoreGain, 0.0, 1.0) * cool * vAlpha * coverShare(vAge);
    vec3 light = throughMediumBy(
      vColor * energy, hidden, distance(vWorldPos, uCameraPos), vWorldPos.y, normalize(vWorldPos - uCameraPos)
    );
    outColor = vec4(gradedLight(light, hidden), hidden);
    return;
  }

  float fog = mediumFog(distance(vWorldPos, uCameraPos), vWorldPos.y);
  energy *= 1.0 - fog;
  /*
   * Alpha 1, energy in the colour — see the note in 'bolt.ts'. Additive blending is
   * 'rgb * a', so carrying the energy in both channels squares it and quietly halves
   * every emissive effect in the game.
   */
  outColor = vec4(applyOutputTransform(vColor * energy), 1.0);
}
`;

/**
 * Dust motes and drifting glints: unlit, alpha blended, and fogged only when the caller asks.
 *
 * **What neither existing material could draw.** `'spark'` is unlit but additive — its
 * fragment stage folds its whole brightness into colour and always writes alpha 1, because
 * additive blending is `rgb * a` and a real alpha there would double the energy (the note at
 * the end of `PARTICLE_SPARK_FRAG` explains why). `'smoke'` has a real, varying alpha, but pays
 * for it with lighting it can never turn off. A point that is unlit *and* genuinely
 * translucent — what three.js's `PointsMaterial` draws, and what drei's `Sparkles` is built on
 * — was not expressible by either.
 *
 * No noise, no core-and-halo split: a mote is not a body being eroded and it is not
 * incandescent, so borrowing either shape would draw the wrong material behind the right blend
 * state. This is the plainest fragment stage in the file on purpose — a soft round point whose
 * colour is nothing but its own vColor and whose opacity is nothing but its own vAlpha.
 *
 * **Fog is the one thing this material still asks the caller about.** A mote is the one
 * particle a scene legitimately wants both ways: dust caught in a shaft of light recedes into
 * haze exactly like anything else out there, but a field of them meant to read as flat, close
 * atmosphere — the look this exists for — must not. `'spark'` and `'smoke'` take no such
 * option and stay unconditionally fogged, matching every particle drawn before this material
 * existed; see `ParticleBatchOptions.fog`.
 */
export const PARTICLE_MOTE_FRAG = `#version 300 es
precision highp float;

in vec2 vUv;
in vec3 vColor;
in float vAlpha;
in float vAge;
in float vSeed;
in float vOwnCover;
in vec3 vWorldPos;
in vec3 vNormal;

uniform vec3 uCameraPos;
/**
 * Whether the fragment stage mixes toward the medium's own colour at all. 0 — what a batch
 * gets by leaving ParticleBatchOptions.fog unset — leaves vColor untouched by distance, which
 * is what a caller reaching for this material over 'spark'/'smoke' is usually asking for: an
 * unlit point drawn exactly as its own colour says. 1 mixes toward mediumColor() by
 * mediumFog(), the same medium every other pass in the frame recedes into.
 */
uniform float uFogShare;
${FOG_GLSL}

out vec4 outColor;
${OUTPUT_TRANSFORM_GLSL}${PARTICLE_COVER}

void main() {
  /*
   * One soft, round falloff — no erosion, no core past white, because this material draws
   * neither a body being eaten by noise nor a light source. Squared rather than linear so the
   * edge feathers instead of ramping, which is what keeps a field of these reading as dust
   * rather than as a scatter of hard-edged discs.
   */
  float r = length(vUv);
  float body = 1.0 - smoothstep(0.4, 1.0, r);
  if (body <= 0.0) discard;
  float alpha = body * body * vAlpha;
  if (alpha <= 0.002) discard;

  vec3 color = vColor;
  float cover = coverShare(vAge);
  if (uFogShare > 0.0) {
    float dist = distance(vWorldPos, uCameraPos) * uFogShare;
    color = throughMediumBy(color, cover, dist, vWorldPos.y, normalize(vWorldPos - uCameraPos));
  }
  /*
   * A real alpha blend (SRC_ALPHA, ONE_MINUS_SRC_ALPHA) rather than spark's energy-in-colour
   * trick: this point genuinely occludes what little is behind it instead of adding light to it.
   */
  outColor = laid(applyOutputTransform(color), alpha, cover);
}
`;

/**
 * A textured sprite: an image a consumer supplies, a cell of it at a time, at the colour and opacity
 * each particle carries — what another engine's sprite renderer draws, and the material the three
 * procedural ones above cannot be. Unlit: the colour is the particle's times the image's.
 *
 * **A flipbook** of `uCells.x` by `uCells.y` cells, numbered across then down from the top-left,
 * a particle's frame naming one; with `uCells.z` at 1 the frame's fraction blends toward the next,
 * so a slow flipbook does not step.
 *
 * **Two fades**, a soft edge and one in front of the eye: `PARTICLE_FADES`.
 */
export const PARTICLE_SPRITE_FRAG = `#version 300 es
precision highp float;

/* Every output of the vertex stage, in its order, read or not: the generated stages number their
   locations in declaration order, so a fragment declaring a subset reads the wrong ones. */
in vec2 vUv;
in vec3 vColor;
in float vAlpha;
in float vAge;
in float vSeed;
in float vOwnCover;
in vec3 vWorldPos;
in vec3 vNormal;
in float vFrame;
in float vViewDepth;

/** The image, a surface texture: its first layer. */
uniform mediump sampler2DArray uSprite;
/** Columns, rows, and 1 to blend between cells. */
uniform vec4 uCells;
${PARTICLE_FADES}uniform vec3 uCameraPos;
/** How much of its way to the eye is through the medium, 0 to 1: \`ParticleBatchOptions.fog\`. */
uniform float uFogShare;
${FOG_GLSL}

out vec4 outColor;
${OUTPUT_TRANSFORM_GLSL}${PARTICLE_COVER}

/** Cell \`cell\` of the flipbook, at \`uv\` inside it. Integer arithmetic: see AGENTS.md. */
vec2 cellUv(int cell, vec2 uv) {
  int columns = max(int(uCells.x + 0.5), 1);
  int rows = max(int(uCells.y + 0.5), 1);
  int wrapped = cell % (columns * rows);
  int column = wrapped % columns;
  int row = wrapped / columns;
  return (vec2(float(column), float(row)) + uv) / vec2(float(columns), float(rows));
}

void main() {
  /* The corner's square to the image's: v runs down an image, and up a quad. */
  vec2 uv = vec2(vUv.x * 0.5 + 0.5, 0.5 - vUv.y * 0.5);
  float frame = max(vFrame, 0.0);
  int first = int(floor(frame));
  vec4 image = texture(uSprite, vec3(cellUv(first, uv), 0.0));
  if (uCells.z > 0.5) {
    vec4 next = texture(uSprite, vec3(cellUv(first + 1, uv), 0.0));
    image = mix(image, next, fract(frame));
  }

  float fade = cardFade(vViewDepth, uFade.x);
  float alpha = vAlpha * image.a * fade;
  vec3 color = vColor * image.rgb;
  float cover = coverShare(vAge);

  /*
   * **An image that is multiplied already is light and a mask**: what it shows is added as it is, and its alpha is only what it
   * hides. A pixel with no alpha is then a glow and not nothing, so it is let go by what it shows and not by its opacity.
   */
  if (uCover.w > 0.5) {
    float shown = vAlpha * fade;
    float most = max(image.a, max(color.r, max(color.g, color.b)));
    if (shown * most <= 0.001) discard;
    float hidden = image.a * cover;
    if (uFogShare > 0.0) {
      float dist = distance(vWorldPos, uCameraPos) * uFogShare;
      color = throughMediumBy(color, hidden, dist, vWorldPos.y, normalize(vWorldPos - uCameraPos));
    }
    outColor = vec4(gradedLight(color, hidden) * shown, hidden * shown);
    return;
  }

  if (alpha <= 0.001) discard;
  if (uFogShare > 0.0) {
    float dist = distance(vWorldPos, uCameraPos) * uFogShare;
    color = throughMediumBy(color, cover, dist, vWorldPos.y, normalize(vWorldPos - uCameraPos));
  }
  outColor = laid(applyOutputTransform(color), alpha, cover);
}
`;

/**
 * A puff that says how it is lit: an image with the light of six sides in it, so one card is lit as the cloud it was made from. A sprite is as bright as its image wherever it is, and dust in a dark hall glowed; smoke that is made here
 * is a soft ball with noise in it, and a real billow has a lit crown and a dark underside of its own, from any side a lamp stands.
 *
 * Three layers of one array, made \`linear\`. The first is its colour, as a screen has it and decoded here, with its opacity. The second is how bright each place is with a light from the right, the left, above and below; the third with
 * one from in front, with one from behind, and how much of its colour it gives off itself, which \`coreGain\` makes strong. Between two sides the light is of both, each by the square of how much it comes from there, which adds up to one.
 *
 * **Turned as the card is turned.** Which way is right is read off the card itself, by how its coordinates run across the screen: both run the other way where a backend counts upward, and what is asked is one over the other.
 */
export const PARTICLE_PUFF_FRAG = `#version 300 es
precision highp float;

/* Every output of the vertex stage, in its order, read or not: see the sprite's. */
in vec2 vUv;
in vec3 vColor;
in float vAlpha;
in float vAge;
in float vSeed;
in float vOwnCover;
in vec3 vWorldPos;
in vec3 vNormal;
in float vFrame;
in float vViewDepth;
in float vHalfWidth;
in float vSun;

/** Three layers: see above. */
uniform mediump sampler2DArray uSprite;
/** Columns, rows, and 1 to blend between cells. */
uniform vec4 uCells;
uniform vec3 uDirectionalDir;
uniform vec3 uDirectionalColor;
uniform vec3 uCameraPos;
uniform float uCoreGain;
${SIDES_OF_AMBIENT}${PARTICLE_FADES}
${LAMP_SLOTS_GLSL}

${FOG_GLSL}

out vec4 outColor;
${OUTPUT_TRANSFORM_GLSL}${PARTICLE_COVER}

vec2 cellUv(int cell, vec2 uv) {
  int columns = max(int(uCells.x + 0.5), 1);
  int rows = max(int(uCells.y + 0.5), 1);
  int wrapped = cell % (columns * rows);
  int column = wrapped % columns;
  int row = wrapped / columns;
  return (vec2(float(column), float(row)) + uv) / vec2(float(columns), float(rows));
}

/** How bright this place is with a light from a way of the card's own: right, up, and toward the eye. */
float fromSix(vec3 way, vec4 sides, vec4 ends) {
  vec3 share = way * way;
  return share.x * (way.x >= 0.0 ? sides.r : sides.g)
    + share.y * (way.y >= 0.0 ? sides.b : sides.a)
    + share.z * (way.z >= 0.0 ? ends.r : ends.g);
}

void main() {
  vec2 uv = vec2(vUv.x * 0.5 + 0.5, 0.5 - vUv.y * 0.5);
  float frame = max(vFrame, 0.0);
  int first = int(floor(frame));
  vec2 here = cellUv(first, uv);
  vec2 after = uCells.z > 0.5 ? cellUv(first + 1, uv) : here;
  float along = uCells.z > 0.5 ? fract(frame) : 0.0;
  vec4 image = mix(texture(uSprite, vec3(here, 0.0)), texture(uSprite, vec3(after, 0.0)), along);
  vec4 sides = mix(texture(uSprite, vec3(here, 1.0)), texture(uSprite, vec3(after, 1.0)), along);
  vec4 ends = mix(texture(uSprite, vec3(here, 2.0)), texture(uSprite, vec3(after, 2.0)), along);

  vec3 px = dFdx(vWorldPos);
  vec3 py = dFdy(vWorldPos);
  vec2 ux = dFdx(vUv);
  vec2 uy = dFdy(vUv);
  float det = ux.x * uy.y - uy.x * ux.y;
  vec3 right = (px * uy.y - py * ux.y) * sign(det);
  vec3 up = (py * ux.x - px * uy.x) * sign(det);
  right = right / max(length(right), 1e-9);
  up = up / max(length(up), 1e-9);
  vec3 toEye = uCameraPos - vWorldPos;
  vec3 front = cross(right, up);
  front *= dot(front, toEye) < 0.0 ? -1.0 : 1.0;
  mat3 card = mat3(right, up, front);

  float alpha = vAlpha * image.a * cardFade(vViewDepth, min(uFade.x, vHalfWidth));
  if (alpha <= 0.001) discard;

  vec3 lit = uDirectionalColor * (fromSix(uDirectionalDir * card, sides, ends) * vSun);
  for (int i = 0; i < 6; i++) {
    float against = i % 2 == 0 ? 1.0 : -1.0;
    vec3 way = vec3(i / 2 == 0 ? against : 0.0, i / 2 == 1 ? against : 0.0, i / 2 == 2 ? against : 0.0);
    lit += uSides[i].rgb * (fromSix(way * card, sides, ends) / 6.0);
  }
  for (int i = 0; i < MAX_LIGHTS; i++) {
    if (i >= uLightCount) break;
    vec3 toward;
    float reach = lampReach(i, vWorldPos, true, toward);
    if (reach <= 0.0) continue;
    lit += uLightColor[i] * (reach * fromSix(toward * card, sides, ends));
  }

  vec3 color = pow(max(image.rgb, vec3(0.0)), vec3(2.2)) * vColor;
  vec3 shaded = color * (lit + vec3(ends.b * uCoreGain));
  float dist = length(toEye);
  float cover = coverShare(vAge);
  vec3 seen = throughMediumBy(shaded, cover, dist, vWorldPos.y, -toEye / max(dist, 1e-4));
  outColor = laid(applyOutputTransform(seen), alpha, cover);
}
`;
